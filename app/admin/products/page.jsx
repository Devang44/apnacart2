'use client'

import Image from "next/image"
import { PencilIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import toast from "react-hot-toast"
import Loading from "@/components/Loading"
import { productCategories } from "@/lib/productCategories"

const initialProduct = {
    name: '',
    description: '',
    mrp: '',
    price: '',
    category: '',
    storeId: '',
}

const maxImageCount = 4

export default function AdminProducts() {
    const [products, setProducts] = useState([])
    const [stores, setStores] = useState([])
    const [product, setProduct] = useState(initialProduct)
    const [selectedImages, setSelectedImages] = useState([])
    const [editingProductId, setEditingProductId] = useState(null)
    const [inStock, setInStock] = useState(true)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const formRef = useRef(null)
    const imageInputRef = useRef(null)
    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$'
    const editingProduct = products.find((item) => item.id === editingProductId)
    const activeStores = stores.filter((store) => store.isActive)

    const fetchAdminData = async () => {
        try {
            const [productsResponse, storesResponse] = await Promise.all([
                fetch('/api/admin/products', { cache: 'no-store' }),
                fetch('/api/admin/stores?status=approved', { cache: 'no-store' }),
            ])
            const [productsResult, storesResult] = await Promise.all([
                productsResponse.json(),
                storesResponse.json(),
            ])
            if (!productsResponse.ok) throw new Error(productsResult.error || 'Unable to load products.')
            if (!storesResponse.ok) throw new Error(storesResult.error || 'Unable to load active stores.')
            setProducts(productsResult)
            setStores(storesResult)
            setProduct((current) => ({
                ...current,
                storeId: current.storeId || storesResult.find((store) => store.isActive)?.id || '',
            }))
        } catch (error) {
            console.error('Admin product data load failed.', error)
            toast.error(error.message || 'Unable to load product data.')
        } finally {
            setLoading(false)
        }
    }

    const handleImageChange = (event) => {
        const files = Array.from(event.target.files || [])
        if (files.length > maxImageCount) {
            toast.error(`Select up to ${maxImageCount} images.`)
            event.target.value = ''
            return
        }
        setSelectedImages(files)
    }

    const resetEditor = () => {
        setProduct({
            ...initialProduct,
            storeId: activeStores[0]?.id || '',
        })
        setSelectedImages([])
        setEditingProductId(null)
        setInStock(true)
        if (imageInputRef.current) imageInputRef.current.value = ''
    }

    const beginEdit = (item) => {
        setProduct({
            name: item.name,
            description: item.description,
            mrp: String(item.mrp),
            price: String(item.price),
            category: item.category,
            storeId: item.storeId,
        })
        setSelectedImages([])
        setEditingProductId(item.id)
        setInStock(item.inStock)
        if (imageInputRef.current) imageInputRef.current.value = ''
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        setSubmitting(true)
        try {
            const isEditing = Boolean(editingProductId)
            const formData = new FormData()
            Object.entries(product).forEach(([key, value]) => formData.append(key, value))
            formData.append('inStock', String(inStock))
            if (isEditing) formData.append('productId', editingProductId)
            selectedImages.forEach((image) => formData.append('images', image))

            const response = await fetch('/api/admin/products', {
                method: isEditing ? 'PATCH' : 'POST',
                body: formData,
            })
            const result = await response.json()
            if (!response.ok) throw new Error(result.error || `Unable to ${isEditing ? 'update' : 'add'} product.`)

            if (isEditing) {
                setProducts((current) => current.map((item) => item.id === result.id ? result : item))
            } else {
                setProducts((current) => [result, ...current])
            }
            resetEditor()
            return result
        } finally {
            setSubmitting(false)
        }
    }

    useEffect(() => {
        fetchAdminData()
    }, [])

    if (loading) return <Loading />

    return (
        <div className="mb-28 text-slate-600">
            <h1 className="text-2xl text-slate-800 font-medium">Product Management</h1>
            <p className="mt-1 text-sm text-slate-500">Add products to an approved, active store and manage the live catalog.</p>

            <form
                ref={formRef}
                onSubmit={(event) => toast.promise(handleSubmit(event), {
                    loading: editingProductId ? 'Updating product...' : 'Saving product...',
                    success: editingProductId ? 'Product updated.' : 'Product added to the catalog.',
                    error: (error) => error.message || `Unable to ${editingProductId ? 'update' : 'add'} product.`,
                })}
                className="mt-6 grid max-w-4xl gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 sm:p-7"
            >
                <h2 className="text-lg font-medium text-slate-800 sm:col-span-2">
                    {editingProductId ? `Edit product: ${editingProduct?.name || ''}` : 'Add a product'}
                </h2>
                <label className="flex flex-col gap-2 text-sm sm:col-span-2">
                    Product name
                    <input
                        name="name"
                        value={product.name}
                        onChange={(event) => setProduct({ ...product, name: event.target.value })}
                        maxLength={120}
                        required
                        className="rounded-md border border-slate-200 p-2.5 outline-indigo-500"
                        placeholder="e.g. Wireless headphones"
                    />
                </label>

                <label className="flex flex-col gap-2 text-sm sm:col-span-2">
                    Description
                    <textarea
                        name="description"
                        value={product.description}
                        onChange={(event) => setProduct({ ...product, description: event.target.value })}
                        maxLength={5000}
                        required
                        rows={4}
                        className="resize-y rounded-md border border-slate-200 p-2.5 outline-indigo-500"
                        placeholder="Describe the product"
                    />
                </label>

                <label className="flex flex-col gap-2 text-sm">
                    Store
                    <select
                        name="storeId"
                        value={product.storeId}
                        onChange={(event) => setProduct({ ...product, storeId: event.target.value })}
                        required
                        disabled={!stores.length}
                        className="rounded-md border border-slate-200 bg-white p-2.5 outline-indigo-500 disabled:bg-slate-50"
                    >
                        {!stores.length && !editingProductId && <option value="">No approved stores available</option>}
                        {editingProductId && product.storeId && !stores.some((store) => store.id === product.storeId) && (
                            <option value={product.storeId}>{editingProduct?.store?.name || 'Current store'} (current)</option>
                        )}
                        {stores.map((store) => (
                            <option
                                key={store.id}
                                value={store.id}
                                disabled={!store.isActive && !(editingProductId && store.id === product.storeId)}
                            >
                                {store.name} (@{store.username}){store.isActive ? '' : ' - inactive'}
                            </option>
                        ))}
                    </select>
                </label>

                <label className="flex flex-col gap-2 text-sm">
                    Category
                    <select
                        name="category"
                        value={product.category}
                        onChange={(event) => setProduct({ ...product, category: event.target.value })}
                        required
                        className="rounded-md border border-slate-200 bg-white p-2.5 outline-indigo-500"
                    >
                        <option value="">Choose a category</option>
                        {productCategories.map((category) => (
                            <option key={category} value={category}>{category}</option>
                        ))}
                    </select>
                </label>

                <label className="flex flex-col gap-2 text-sm">
                    Regular price ({currency})
                    <input
                        name="mrp"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={product.mrp}
                        onChange={(event) => setProduct({ ...product, mrp: event.target.value })}
                        required
                        className="rounded-md border border-slate-200 p-2.5 outline-indigo-500"
                    />
                </label>

                <label className="flex flex-col gap-2 text-sm">
                    Sale price ({currency})
                    <input
                        name="price"
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={product.price}
                        onChange={(event) => setProduct({ ...product, price: event.target.value })}
                        required
                        className="rounded-md border border-slate-200 p-2.5 outline-indigo-500"
                    />
                </label>

                <label className="flex flex-col gap-2 text-sm sm:col-span-2">
                    {editingProductId
                        ? 'Replace product images (optional; JPEG, PNG, or WebP, up to 4 images)'
                        : 'Product images (JPEG, PNG, or WebP; up to 4 images, 5 MB each)'}
                    <input
                        ref={imageInputRef}
                        name="images"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        required={!editingProductId}
                        onChange={handleImageChange}
                        className="rounded-md border border-slate-200 p-2.5 file:mr-3 file:rounded file:border-0 file:bg-indigo-50 file:px-3 file:py-1 file:text-indigo-700"
                    />
                    <span className="text-xs text-slate-500">
                        {selectedImages.length
                            ? selectedImages.map((image) => image.name).join(', ')
                            : editingProductId
                                ? 'Leave empty to keep the current images.'
                                : 'Choose at least one product photo.'}
                    </span>
                    {editingProductId && !selectedImages.length && editingProduct?.images?.length > 0 && (
                        <span className="flex gap-2">
                            {editingProduct.images.map((image, index) => (
                                <Image
                                    key={`${image}-${index}`}
                                    src={image}
                                    alt={`${editingProduct.name} image ${index + 1}`}
                                    width={48}
                                    height={48}
                                    unoptimized
                                    className="size-12 rounded border border-slate-200 object-cover"
                                />
                            ))}
                        </span>
                    )}
                </label>

                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                    <input
                        type="checkbox"
                        checked={inStock}
                        onChange={(event) => setInStock(event.target.checked)}
                        className="size-4 accent-indigo-600"
                    />
                    Available in stock
                </label>

                {!activeStores.length && !editingProductId && (
                    <p className="text-sm text-amber-700 sm:col-span-2">
                        Pehle “Approve Store” se store approve karein, phir “Stores” mein usse active karein.
                    </p>
                )}

                <button
                    type="submit"
                    disabled={submitting || (!editingProductId && !activeStores.length)}
                    className="rounded-md bg-indigo-600 px-6 py-2.5 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2 sm:w-fit"
                >
                    {submitting ? 'Saving...' : editingProductId ? 'Save changes' : 'Add product'}
                </button>
                {editingProductId && (
                    <button
                        type="button"
                        onClick={resetEditor}
                        disabled={submitting}
                        className="rounded-md border border-slate-300 px-6 py-2.5 text-slate-600 transition hover:bg-slate-50 sm:col-span-2 sm:w-fit"
                    >
                        Cancel edit
                    </button>
                )}
            </form>

            <section className="mt-12">
                <h2 className="text-xl font-medium text-slate-800">Products in database ({products.length})</h2>
                {products.length ? (
                    <div className="mt-4 grid max-w-5xl gap-3">
                        {products.map((item) => (
                            <article key={item.id} className="flex items-center gap-4 rounded-lg border border-slate-200 bg-white p-3">
                                <Image
                                    src={item.images?.[0] || '/product-placeholder.svg'}
                                    alt={item.name}
                                    width={72}
                                    height={72}
                                    unoptimized
                                    className="size-16 rounded-md object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                    <h3 className="truncate font-medium text-slate-800">{item.name}</h3>
                                    <p className="text-sm text-slate-500">{item.category} · {item.store?.name}</p>
                                    <p className="mt-1 text-sm text-slate-700">{currency}{item.price} <span className="text-slate-400 line-through">{currency}{item.mrp}</span></p>
                                </div>
                                <span className={`shrink-0 rounded-full px-3 py-1 text-xs ${item.inStock ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                                    {item.inStock ? 'In stock' : 'Out of stock'}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => beginEdit(item)}
                                    className="flex shrink-0 items-center gap-1 rounded-md border border-slate-200 px-3 py-2 text-sm text-indigo-700 transition hover:bg-indigo-50"
                                >
                                    <PencilIcon size={15} />
                                    Edit
                                </button>
                            </article>
                        ))}
                    </div>
                ) : (
                    <p className="mt-3 text-sm text-slate-500">Abhi database mein koi product nahi hai.</p>
                )}
            </section>
        </div>
    )
}
