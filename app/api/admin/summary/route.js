import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/adminAuth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
    if (!await getAdminSession()) {
        return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
    }

    try {
        const [products, stores, orders, totals, allOrders] = await Promise.all([
            prisma.product.count(),
            prisma.store.count(),
            prisma.order.count(),
            prisma.order.aggregate({ _sum: { total: true } }),
            prisma.order.findMany({ select: { createdAt: true } }),
        ])

        return NextResponse.json({
            products,
            stores,
            orders,
            revenue: totals._sum.total || 0,
            allOrders,
        })
    } catch (error) {
        console.error('Failed to load admin dashboard data.', error)
        return NextResponse.json({ error: 'Unable to load dashboard data.' }, { status: 500 })
    }
}
