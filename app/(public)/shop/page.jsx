'use client'
import { Suspense } from "react"
import ProductCard from "@/components/ProductCard"
import { MoveLeftIcon } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useSelector } from "react-redux"

 function ShopContent() {

    // get query params ?search=abc
    const searchParams = useSearchParams()
    const search = searchParams.get('search')
    const category = searchParams.get('category')
    const minimumDiscount = Number(searchParams.get('discount')) || 0
    const router = useRouter()

    const products = useSelector(state => state.product.list)

    const filteredProducts = products.filter((product) => {
        const matchesSearch = !search || product.name.toLowerCase().includes(search.toLowerCase())
        const matchesCategory = !category || product.category.toLowerCase() === category.toLowerCase()
        const discount = product.mrp > 0 ? ((product.mrp - product.price) / product.mrp) * 100 : 0
        return matchesSearch && matchesCategory && discount >= minimumDiscount
    })
    const title = category
        ? `${category} Products`
        : minimumDiscount
            ? `${minimumDiscount}%+ Discount Products`
            : search
                ? 'Search Results'
                : 'All Products'

    return (
        <div className="min-h-[70vh] mx-6">
            <div className=" max-w-7xl mx-auto">
                <h1 onClick={() => router.push('/shop')} className="text-2xl text-slate-500 my-6 flex items-center gap-2 cursor-pointer">
                    {(search || category || minimumDiscount > 0) && <MoveLeftIcon size={20} />}
                    <span className="text-slate-700 font-medium">{title}</span>
                </h1>
                {filteredProducts.length ? (
                    <div className="grid grid-cols-2 sm:flex flex-wrap gap-6 xl:gap-12 mx-auto mb-32">
                        {filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}
                    </div>
                ) : (
                    <p className="mb-32 text-slate-500">No products match this selection yet.</p>
                )}
            </div>
        </div>
    )
}


export default function Shop() {
  return (
    <Suspense fallback={<div>Loading shop...</div>}>
      <ShopContent />
    </Suspense>
  );
}