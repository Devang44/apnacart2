import { NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/adminAuth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET() {
    if (!await getAdminSession()) {
        return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
    }

    try {
        const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } })
        return NextResponse.json(coupons)
    } catch (error) {
        console.error('Failed to load coupons.', error)
        return NextResponse.json({ error: 'Unable to load coupons.' }, { status: 500 })
    }
}

export async function POST(request) {
    if (!await getAdminSession()) {
        return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
    }

    let body
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({ error: 'Invalid coupon data.' }, { status: 400 })
    }

    const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : ''
    const description = typeof body?.description === 'string' ? body.description.trim() : ''
    const discount = Number(body?.discount)
    const expiresAt = new Date(body?.expiresAt)
    if (
        !/^[A-Z0-9_-]{2,40}$/.test(code) ||
        !description ||
        !Number.isFinite(discount) ||
        discount < 1 ||
        discount > 100 ||
        Number.isNaN(expiresAt.getTime()) ||
        expiresAt <= new Date()
    ) {
        return NextResponse.json({ error: 'Enter valid coupon details and a future expiry date.' }, { status: 400 })
    }

    try {
        const coupon = await prisma.coupon.create({
            data: {
                code,
                description,
                discount,
                expiresAt,
                forNewUser: Boolean(body.forNewUser),
                forMember: Boolean(body.forMember),
                isPublic: body.isPublic !== false,
            },
        })
        return NextResponse.json(coupon, { status: 201 })
    } catch (error) {
        if (error.code === 'P2002') {
            return NextResponse.json({ error: 'A coupon with this code already exists.' }, { status: 409 })
        }
        console.error('Failed to create coupon.', error)
        return NextResponse.json({ error: 'Unable to create coupon.' }, { status: 500 })
    }
}

export async function DELETE(request) {
    if (!await getAdminSession()) {
        return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
    }

    const code = new URL(request.url).searchParams.get('code')
    if (!code) {
        return NextResponse.json({ error: 'Coupon code is required.' }, { status: 400 })
    }

    try {
        await prisma.coupon.delete({ where: { code } })
        return NextResponse.json({ success: true })
    } catch (error) {
        if (error.code === 'P2025') {
            return NextResponse.json({ error: 'Coupon not found.' }, { status: 404 })
        }
        console.error('Failed to delete coupon.', error)
        return NextResponse.json({ error: 'Unable to delete coupon.' }, { status: 500 })
    }
}
