import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/adminAuth'
import { prisma } from '@/lib/prisma'
import { productCategories } from '@/lib/productCategories'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const imageDirectory = path.join(process.cwd(), 'public', 'uploads', 'products')
const maxImageCount = 4
const maxImageSize = 5 * 1024 * 1024

function getImageExtension(buffer) {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return 'jpg'
    }
    if (
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ) {
        return 'png'
    }
    if (
        buffer.length >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP'
    ) {
        return 'webp'
    }
    return null
}

function getProductFields(formData) {
    const text = (key) => {
        const value = formData.get(key)
        return typeof value === 'string' ? value.trim() : ''
    }
    const fields = {
        name: text('name'),
        description: text('description'),
        category: text('category'),
        storeId: text('storeId'),
        mrp: Number(text('mrp')),
        price: Number(text('price')),
        inStock: text('inStock') === 'true',
    }

    if (
        fields.name.length < 2 ||
        fields.name.length > 120 ||
        !fields.description ||
        fields.description.length > 5000 ||
        !productCategories.includes(fields.category) ||
        !fields.storeId ||
        !Number.isFinite(fields.mrp) ||
        !Number.isFinite(fields.price) ||
        fields.mrp <= 0 ||
        fields.price <= 0 ||
        fields.price > fields.mrp
    ) {
        return { error: 'Enter valid product details and ensure the sale price is not above the regular price.' }
    }

    return { fields }
}

async function validateImages(formData, required) {
    const files = formData.getAll('images').filter((file) => typeof file !== 'string' && file.size > 0)
    if ((required && files.length < 1) || files.length > maxImageCount) {
        return { error: `Upload ${required ? 'at least 1 and ' : ''}no more than ${maxImageCount} product images.` }
    }

    const images = []
    for (const file of files) {
        if (file.size > maxImageSize) {
            return { error: 'Each image must be 5 MB or smaller.' }
        }
        try {
            const buffer = Buffer.from(await file.arrayBuffer())
            const extension = getImageExtension(buffer)
            if (!extension) return { error: 'Use JPEG, PNG, or WebP product images.' }
            images.push({ buffer, extension })
        } catch (error) {
            console.error('Failed to read uploaded product images.', error)
            return { error: 'Unable to read one of the selected images.' }
        }
    }
    return { images }
}

async function saveImages(images) {
    await mkdir(imageDirectory, { recursive: true })
    const savedImages = []
    try {
        for (const image of images) {
            const fileName = `${randomUUID()}.${image.extension}`
            const filePath = path.join(imageDirectory, fileName)
            await writeFile(filePath, image.buffer, { flag: 'wx' })
            savedImages.push({ filePath, publicPath: `/uploads/products/${fileName}` })
        }
    } catch (error) {
        await removeSavedImages(savedImages)
        throw error
    }
    return savedImages
}

async function removeSavedImages(images) {
    const results = await Promise.allSettled(images.map((image) => unlink(image.filePath)))
    results.forEach((result) => {
        if (result.status === 'rejected') {
            console.error('Failed to remove an orphaned product image.', result.reason)
        }
    })
}

async function removeReplacedImages(images) {
    if (!Array.isArray(images)) return
    const paths = [...new Set(images)]
        .filter((image) => typeof image === 'string' && image.startsWith('/uploads/products/'))
        .map((image) => {
            const fileName = image.slice('/uploads/products/'.length)
            if (!fileName || path.basename(fileName) !== fileName) return null
            return path.join(imageDirectory, fileName)
        })
        .filter(Boolean)

    const results = await Promise.allSettled(paths.map((filePath) => unlink(filePath)))
    results.forEach((result) => {
        if (result.status === 'rejected' && result.reason?.code !== 'ENOENT') {
            console.error('Failed to remove a replaced product image.', result.reason)
        }
    })
}

export async function GET() {
    if (!await getAdminSession()) {
        return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
    }

    try {
        const products = await prisma.product.findMany({
            include: { store: { select: { id: true, name: true, username: true } } },
            orderBy: { createdAt: 'desc' },
        })
        return NextResponse.json(products.map((product) => ({
            ...product,
            images: Array.isArray(product.images) && product.images.length
                ? product.images
                : ['/product-placeholder.svg'],
        })))
    } catch (error) {
        console.error('Failed to load admin products.', error)
        return NextResponse.json({ error: 'Unable to load products.' }, { status: 500 })
    }
}

export async function POST(request) {
    if (!await getAdminSession()) {
        return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
    }

    let formData
    try {
        formData = await request.formData()
    } catch {
        return NextResponse.json({ error: 'Invalid product form data.' }, { status: 400 })
    }

    const parsedProduct = getProductFields(formData)
    if (parsedProduct.error) {
        return NextResponse.json({ error: parsedProduct.error }, { status: 400 })
    }
    const { fields } = parsedProduct

    const imageResult = await validateImages(formData, true)
    if (imageResult.error) return NextResponse.json({ error: imageResult.error }, { status: 400 })

    let store
    try {
        store = await prisma.store.findFirst({
            where: { id: fields.storeId, status: 'approved', isActive: true },
            select: { id: true },
        })
    } catch (error) {
        console.error('Failed to validate the product store.', error)
        return NextResponse.json({ error: 'Unable to verify the selected store.' }, { status: 500 })
    }
    if (!store) {
        return NextResponse.json({ error: 'Choose an approved and active store before adding a product.' }, { status: 400 })
    }

    let savedImages = []
    try {
        savedImages = await saveImages(imageResult.images)

        const product = await prisma.product.create({
            data: {
                ...fields,
                images: savedImages.map((image) => image.publicPath),
                storeId: store.id,
            },
            include: { store: { select: { id: true, name: true, username: true } } },
        })
        return NextResponse.json(product, { status: 201 })
    } catch (error) {
        await removeSavedImages(savedImages)
        console.error('Failed to create admin product.', error)
        return NextResponse.json({ error: 'Unable to save the product. Check the database and try again.' }, { status: 500 })
    }
}

export async function PATCH(request) {
    if (!await getAdminSession()) {
        return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
    }

    let formData
    try {
        formData = await request.formData()
    } catch {
        return NextResponse.json({ error: 'Invalid product form data.' }, { status: 400 })
    }

    const productId = formData.get('productId')
    if (typeof productId !== 'string' || !productId.trim()) {
        return NextResponse.json({ error: 'A valid product ID is required.' }, { status: 400 })
    }
    const parsedProduct = getProductFields(formData)
    if (parsedProduct.error) {
        return NextResponse.json({ error: parsedProduct.error }, { status: 400 })
    }
    const imageResult = await validateImages(formData, false)
    if (imageResult.error) return NextResponse.json({ error: imageResult.error }, { status: 400 })

    let existingProduct
    let store
    try {
        existingProduct = await prisma.product.findUnique({
            where: { id: productId.trim() },
            select: { id: true, storeId: true, images: true },
        })
        if (!existingProduct) {
            return NextResponse.json({ error: 'Product not found.' }, { status: 404 })
        }
        store = await prisma.store.findUnique({
            where: { id: parsedProduct.fields.storeId },
            select: { id: true, status: true, isActive: true },
        })
    } catch (error) {
        console.error('Failed to validate the product update.', error)
        return NextResponse.json({ error: 'Unable to verify the product and store.' }, { status: 500 })
    }
    if (
        !store ||
        (store.id !== existingProduct.storeId && (store.status !== 'approved' || !store.isActive))
    ) {
        return NextResponse.json({ error: 'Choose an approved and active store.' }, { status: 400 })
    }

    let savedImages = []
    try {
        if (imageResult.images.length) savedImages = await saveImages(imageResult.images)
        const product = await prisma.product.update({
            where: { id: existingProduct.id },
            data: {
                ...parsedProduct.fields,
                ...(savedImages.length ? { images: savedImages.map((image) => image.publicPath) } : {}),
            },
            include: { store: { select: { id: true, name: true, username: true } } },
        })

        if (savedImages.length) await removeReplacedImages(existingProduct.images)
        return NextResponse.json(product)
    } catch (error) {
        await removeSavedImages(savedImages)
        if (error.code === 'P2025') {
            return NextResponse.json({ error: 'Product not found.' }, { status: 404 })
        }
        console.error('Failed to update admin product.', error)
        return NextResponse.json({ error: 'Unable to update the product. Check the database and try again.' }, { status: 500 })
    }
}
