'use client'

import { Suspense } from 'react'
import { signIn } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'

function LoginContent() {
    const searchParams = useSearchParams()
    const callbackUrl = searchParams.get('callbackUrl') || '/'

    return (
        <main className="min-h-[70vh] mx-6 flex items-center justify-center">
            <div className="w-full max-w-md rounded-xl border border-slate-200 p-8 text-center">
                <h1 className="text-2xl font-semibold text-slate-800">Login to ApnaCart</h1>
                <p className="mt-2 text-sm text-slate-500">Continue securely with your Google account.</p>
                <button
                    onClick={() => signIn('google', { callbackUrl })}
                    className="mt-7 w-full rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white transition hover:bg-indigo-700"
                >
                    Continue with Google
                </button>
            </div>
        </main>
    )
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div className="min-h-[70vh]" />}>
            <LoginContent />
        </Suspense>
    )
}
