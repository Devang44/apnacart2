'use client'
import { useEffect, useRef } from 'react'
import { Provider } from 'react-redux'
import { SessionProvider } from 'next-auth/react'
import { toast } from 'react-hot-toast'
import { makeStore } from '../lib/store'
import { setProduct } from '../lib/features/product/productSlice'

export default function StoreProvider({ children }) {
  const storeRef = useRef(undefined)
  if (!storeRef.current) {
    // Create the store instance the first time this renders
    storeRef.current = makeStore()
  }

  const store = storeRef.current

  useEffect(() => {
    let active = true

    const loadProducts = async () => {
      try {
        const response = await fetch('/api/products', { cache: 'no-store' })
        if (!response.ok) {
          throw new Error(`Product API returned ${response.status}`)
        }

        const products = await response.json()
        if (!Array.isArray(products)) {
          throw new Error('Product API returned an invalid response')
        }

        if (active) {
          store.dispatch(setProduct(products))
        }
      } catch (error) {
        console.error('Could not load products from the database.', error)
        if (active) {
          toast.error('Database se products load nahi huye.')
        }
      }
    }

    loadProducts()

    return () => {
      active = false
    }
  }, [store])

  return (
    <SessionProvider>
      <Provider store={store}>{children}</Provider>
    </SessionProvider>
  )
}