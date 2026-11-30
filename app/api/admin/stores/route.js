import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/adminAuth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
const imageFallback = '/product-placeholder.svg'

export async function GET(request) {
    if (!await getAdminSession()) {
        return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
    }

    const searchParams = new URL(request.url).searchParams
    const status = searchParams.get('status')
    const active = searchParams.get('active')
    try {
        const stores = await prisma.store.findMany({
            where: {
                ...(status ? { status } : {}),
                ...(active === 'true' ? { isActive: true } : active === 'false' ? { isActive: false } : {}),
            },
            include: {
                user: { select: { name: true, email: true, image: true } },
            },
            orderBy: { createdAt: 'desc' },
        })
        return NextResponse.json(stores.map((store) => ({
            ...store,
            logo: store.logo || imageFallback,
            user: {
                ...store.user,
                image: store.user.image || imageFallback,
            },
        })))
    } catch (error) {
        console.error('Failed to load admin stores.', error)
        return NextResponse.json({ error: 'Unable to load stores.' }, { status: 500 })
    }
}

export async function PATCH(request) {
    if (!await getAdminSession()) {
        return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
    }

    let body
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({ error: 'Invalid store update.' }, { status: 400 })
    }

    if (!body || typeof body.storeId !== 'string' || !body.storeId) {
        return NextResponse.json({ error: 'A valid store ID is required.' }, { status: 400 })
    }

    const data = {}
    if (['approved', 'rejected', 'pending'].includes(body.status)) {
        data.status = body.status
        data.isActive = body.status === 'approved'
    }
    if (typeof body.isActive === 'boolean') {
        data.isActive = body.isActive
    }
    if (!Object.keys(data).length) {
        return NextResponse.json({ error: 'No valid store changes were provided.' }, { status: 400 })
    }

    try {
        if (data.isActive && data.status !== 'approved') {
            const store = await prisma.store.findUnique({ where: { id: body.storeId } })
            if (!store || store.status !== 'approved') {
                return NextResponse.json({ error: 'Approve the store before activating it.' }, { status: 400 })
            }
        }
        const store = await prisma.store.update({
            where: { id: body.storeId },
            data,
            include: {
                user: { select: { name: true, email: true, image: true } },
            },
        })
        return NextResponse.json({
            ...store,
            logo: store.logo || imageFallback,
            user: {
                ...store.user,
                image: store.user.image || imageFallback,
            },
        })
    } catch (error) {
        if (error.code === 'P2025') {
            return NextResponse.json({ error: 'Store not found.' }, { status: 404 })
        }
        console.error('Failed to update store.', error)
        return NextResponse.json({ error: 'Unable to update store.' }, { status: 500 })
    }
}
