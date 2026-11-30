import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function getAdminSession() {
    const session = await getServerSession(authOptions)
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()

    if (!adminEmail || session?.user?.email?.toLowerCase() !== adminEmail) {
        return null
    }

    return session
}
