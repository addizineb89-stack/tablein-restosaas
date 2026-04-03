'use client'

import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Loader2, Lock } from 'lucide-react'

// This page receives ?type=subscription&plan=pro OR ?type=setup
// It calls the initiate API, gets CMI form fields, then auto-submits
export default function CheckoutPage() {
  const params = useSearchParams()
  const formRef = useRef<HTMLFormElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [fields, setFields] = useState<Record<string, string> | null>(null)
  const [gatewayUrl, setGatewayUrl] = useState('')

  const type = params.get('type') ?? 'subscription'
  const plan = params.get('plan') ?? 'pro'

  useEffect(() => {
    async function initiate() {
      const res = await fetch('/api/payment/cmi/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, plan }),
      })
      const data = await res.json()
      if (!res.ok || data.error) {
        setError(data.error ?? 'Erreur lors de l\'initialisation du paiement')
        return
      }
      setFields(data.fields)
      setGatewayUrl(data.gatewayUrl)
    }
    initiate()
  }, [type, plan])

  // Auto-submit form when fields are ready
  useEffect(() => {
    if (fields && formRef.current) {
      setTimeout(() => formRef.current?.submit(), 500)
    }
  }, [fields])

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
        <div className="bg-zinc-900 border border-red-500/30 rounded-2xl p-8 max-w-sm w-full text-center">
          <p className="text-red-400 font-medium mb-2">Erreur de paiement</p>
          <p className="text-zinc-400 text-sm">{error}</p>
          <button onClick={() => window.history.back()} className="mt-4 text-primary-400 text-sm hover:underline">
            ← Retour
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-6">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 max-w-sm w-full text-center">
        <div className="w-14 h-14 bg-primary-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Lock size={24} className="text-primary-400" />
        </div>
        <h2 className="text-white font-bold text-lg mb-2">Redirection vers le paiement</h2>
        <p className="text-zinc-400 text-sm mb-6">
          Vous allez être redirigé vers la page de paiement sécurisée CMI...
        </p>
        <div className="flex items-center justify-center gap-2 text-zinc-500 text-xs">
          <Loader2 size={14} className="animate-spin" />
          Connexion sécurisée en cours
        </div>

        {fields && (
          <form ref={formRef} method="POST" action={gatewayUrl} className="hidden">
            {Object.entries(fields).map(([key, value]) => (
              <input key={key} type="hidden" name={key} value={value} />
            ))}
          </form>
        )}
      </div>
    </div>
  )
}
