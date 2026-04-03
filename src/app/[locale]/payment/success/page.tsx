'use client'

import { useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { CheckCircle } from 'lucide-react'
import Link from 'next/link'

export default function PaymentSuccessPage() {
  const params = useSearchParams()
  const router = useRouter()
  const oid = params.get('oid')

  useEffect(() => {
    // Auto-redirect to dashboard after 4 seconds
    const t = setTimeout(() => router.push('/fr/dashboard'), 4000)
    return () => clearTimeout(t)
  }, [router])

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
      <div className="bg-zinc-900 border border-green-500/30 rounded-2xl p-10 max-w-sm w-full text-center">
        <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-5">
          <CheckCircle size={32} className="text-green-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Paiement réussi !</h1>
        <p className="text-zinc-400 text-sm mb-1">Votre abonnement est maintenant actif.</p>
        {oid && <p className="text-zinc-600 text-xs mb-6">Référence : {oid}</p>}
        <Link
          href="/fr/dashboard"
          className="block w-full bg-primary-500 hover:bg-primary-400 text-white py-3 rounded-xl font-medium transition"
        >
          Accéder au dashboard
        </Link>
        <p className="text-zinc-600 text-xs mt-3">Redirection automatique dans 4 secondes...</p>
      </div>
    </div>
  )
}
