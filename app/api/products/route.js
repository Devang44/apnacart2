import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

const imageFallback = '/product-placeholder.svg'

export async function GET() {
    try {
        const products = await prisma.product.findMany({
            where: {
                store: {
                    status: 'approved',
                    isActive: true,
                },
            },
            include: {
                store: {
                    select: {
                        id: true,
                        name: true,
                        username: true,
                        logo: true,
                    },
                },
                rating: {
                    include: {
                        user: {
                            select: {
                                name: true,
                                image: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        })

        const response = products.map((product) => {
            const images = Array.isArray(product.images)
                ? product.images.filter((image) => typeof image === 'string' && image.length > 0)
                : []

            return {
                ...product,
                images: images.length ? images : [imageFallback],
                store: {
                    ...product.store,
                    logo: product.store.logo || imageFallback,
                },
                rating: product.rating.map((rating) => ({
                    ...rating,
                    user: {
                        ...rating.user,
                        image: rating.user.image || imageFallback,
                    },
                })),
            }
        })

        return NextResponse.json(response)
    } catch (error) {
        console.error('Failed to load products from the database.', error)
        return NextResponse.json(
            { error: 'Unable to load products from the database.' },
            { status: 500 }
        )
    }
}
