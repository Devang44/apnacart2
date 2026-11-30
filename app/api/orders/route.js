import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

class OrderRequestError extends Error {
    constructor(message, status) {
        super(message)
        this.status = status
    }
}

export async function GET() {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Please log in to view orders.' }, { status: 401 })
    }

    try {
        const orders = await prisma.order.findMany({
            where: { userId: session.user.id },
            include: {
                address: true,
                orderItems: {
                    include: { product: true },
                },
            },
            orderBy: { createdAt: 'desc' },
        })
        return NextResponse.json(orders)
    } catch (error) {
        console.error('Failed to load customer orders.', error)
        return NextResponse.json({ error: 'Unable to load orders.' }, { status: 500 })
    }
}

export async function POST(request) {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Please log in before placing an order.' }, { status: 401 })
    }

    let body
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({ error: 'Invalid order data.' }, { status: 400 })
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return NextResponse.json({ error: 'Invalid order data.' }, { status: 400 })
    }

    if (typeof body.addressId !== 'string' || !body.addressId) {
        return NextResponse.json({ error: 'Select a saved delivery address.' }, { status: 400 })
    }
    if (body.paymentMethod !== 'COD') {
        return NextResponse.json({ error: 'Only Cash on Delivery is currently available.' }, { status: 400 })
    }
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
        return NextResponse.json({ error: 'Your cart is empty or invalid.' }, { status: 400 })
    }

    const quantities = new Map()
    for (const item of body.items) {
        if (
            typeof item.productId !== 'string' ||
            !Number.isInteger(item.quantity) ||
            item.quantity < 1 ||
            item.quantity > 99
        ) {
            return NextResponse.json({ error: 'Invalid product or quantity in cart.' }, { status: 400 })
        }
        quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity)
    }

    try {
        const createdOrders = await prisma.$transaction(async (transaction) => {
            const address = await transaction.address.findFirst({
                where: {
                    id: body.addressId,
                    userId: session.user.id,
                },
            })
            if (!address) {
                throw new OrderRequestError('The selected address was not found.', 404)
            }

            const products = await transaction.product.findMany({
                where: {
                    id: { in: [...quantities.keys()] },
                    store: {
                        status: 'approved',
                        isActive: true,
                    },
                },
            })
            if (products.length !== quantities.size) {
                throw new OrderRequestError('One or more products are no longer available.', 400)
            }
            if (products.some((product) => !product.inStock)) {
                throw new OrderRequestError('One or more products are out of stock.', 400)
            }

            const ordersByStore = new Map()
            for (const product of products) {
                const storeItems = ordersByStore.get(product.storeId) || []
                storeItems.push({
                    productId: product.id,
                    quantity: quantities.get(product.id),
                    price: product.price,
                })
                ordersByStore.set(product.storeId, storeItems)
            }

            const orders = []
            for (const [storeId, orderItems] of ordersByStore) {
                const total = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
                const order = await transaction.order.create({
                    data: {
                        total,
                        userId: session.user.id,
                        storeId,
                        addressId: address.id,
                        paymentMethod: 'COD',
                        orderItems: {
                            create: orderItems,
                        },
                    },
                    select: { id: true, total: true },
                })
                orders.push(order)
            }
            return orders
        })

        return NextResponse.json({ orders: createdOrders }, { status: 201 })
    } catch (error) {
        if (error instanceof OrderRequestError) {
            return NextResponse.json({ error: error.message }, { status: error.status })
        }
        console.error('Failed to place customer order.', error)
        return NextResponse.json({ error: 'Unable to place order.' }, { status: 500 })
    }
}
