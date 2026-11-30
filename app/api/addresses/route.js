import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Please log in to view addresses.' }, { status: 401 })
    }

    try {
        const addresses = await prisma.address.findMany({
            where: { userId: session.user.id },
            orderBy: { createdAt: 'desc' },
        })
        return NextResponse.json(addresses)
    } catch (error) {
        console.error('Failed to load customer addresses.', error)
        return NextResponse.json({ error: 'Unable to load addresses.' }, { status: 500 })
    }
}

export async function POST(request) {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
        return NextResponse.json({ error: 'Please log in to save an address.' }, { status: 401 })
    }

    let body
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({ error: 'Invalid address data.' }, { status: 400 })
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return NextResponse.json({ error: 'Invalid address data.' }, { status: 400 })
    }

    const fields = ['name', 'email', 'street', 'city', 'state', 'zip', 'country', 'phone']
    const address = {}
    for (const field of fields) {
        if (typeof body[field] !== 'string' || !body[field].trim()) {
            return NextResponse.json({ error: `Enter a valid ${field}.` }, { status: 400 })
        }
        address[field] = body[field].trim()
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) {
        return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
    }

    try {
        const savedAddress = await prisma.address.create({
            data: {
                ...address,
                userId: session.user.id,
            },
        })
        return NextResponse.json(savedAddress, { status: 201 })
    } catch (error) {
        console.error('Failed to save customer address.', error)
        return NextResponse.json({ error: 'Unable to save address.' }, { status: 500 })
    }
}
