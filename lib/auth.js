import GoogleProvider from 'next-auth/providers/google'
import { prisma } from '@/lib/prisma'

export const authOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        }),
    ],
    session: {
        strategy: 'jwt',
    },
    pages: {
        signIn: '/login',
    },
    callbacks: {
        async signIn({ user, account }) {
            if (account?.provider !== 'google' || !account.providerAccountId || !user.email) {
                return false
            }

            await prisma.user.upsert({
                where: { id: account.providerAccountId },
                update: {
                    name: user.name || 'Google user',
                    email: user.email,
                    image: user.image || '',
                },
                create: {
                    id: account.providerAccountId,
                    name: user.name || 'Google user',
                    email: user.email,
                    image: user.image || '',
                },
            })

            return true
        },
        async session({ session, token }) {
            if (session.user && token.sub) {
                session.user.id = token.sub
            }
            return session
        },
    },
}
