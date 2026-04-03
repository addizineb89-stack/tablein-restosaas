'use client'

import { useSearchParams } from 'next/navigation'
import { XCircle } from 'lucide-react'
import Link from 'next/link'

export default function PaymentFailPage() {
  const params = useSearchParams()
  const oid = params.get('oid')

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
      <div className="bg-zinc-900 border border-red-500/30 rounded-2xl p-10 max-w-sm w-full text-center">
        <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-5">
          <XCircle size={32} className="text-red-400" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Paiement échoué</h1>
        <p className="text-zinc-400 text-sm mb-1">Le paiement n'a pas pu être traité.</p>
        <p className="text-zinc-500 text-xs mb-6">Vérifiez vos informations de carte et réessayez.</p>
        {oid && <p className="text-zinc-600 text-xs mb-4">Référence : {oid}</p>}
        <Link
          href="/fr/dashboard/billing"
          className="block w-full bg-primary-500 hover:bg-primary-400 text-white py-3 rounded-xl font-medium transition mb-3"
        >
          Réessayer
        </Link>
        <Link href="/fr/dashboard" className="text-zinc-500 text-sm hover:text-zinc-300 transition">
          Retour au dashboard
        </Link>
      </div>
    </div>
  )
}
