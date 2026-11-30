'use client'
import { useEffect, useState } from 'react'
import { toast } from 'react-hot-toast'
import Loading from '@/components/Loading'
import OrderItem from '@/components/OrderItem'
import PageTitle from '@/components/PageTitle'

export default function Orders() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        let active = true

        const loadOrders = async () => {
            try {
                const response = await fetch('/api/orders', { cache: 'no-store' })
                const result = await response.json()
                if (!response.ok) {
                    throw new Error(result.error || 'Unable to load orders.')
                }
                if (active) setOrders(result)
            } catch (error) {
                console.error('Order history loading failed.', error)
                if (active) toast.error(error.message || 'Unable to load orders.')
            } finally {
                if (active) setLoading(false)
            }
        }

        loadOrders()
        return () => {
            active = false
        }
    }, [])

    if (loading) return <Loading />

    return (
        <main className="min-h-[70vh] mx-6">
            {orders.length ? (
                <div className="my-20 max-w-7xl mx-auto">
                    <PageTitle heading="My Orders" text={`Showing total ${orders.length} orders`} linkText="Go to home" />
                    <table className="w-full max-w-5xl text-slate-500 table-auto border-separate border-spacing-y-12 border-spacing-x-4">
                        <thead>
                            <tr className="max-sm:text-sm text-slate-600 max-md:hidden">
                                <th className="text-left">Product</th>
                                <th className="text-center">Total Price</th>
                                <th className="text-left">Address</th>
                                <th className="text-left">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.map((order) => <OrderItem order={order} key={order.id} />)}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="min-h-[80vh] flex items-center justify-center text-slate-400">
                    <h1 className="text-2xl sm:text-4xl font-semibold">You have no orders yet</h1>
                </div>
            )}
        </main>
    )
}