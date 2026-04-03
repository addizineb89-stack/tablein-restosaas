'use client'

import { useCartStore } from '@/store/cart'
import { useState } from 'react'
import { MessageCircle, X, Plus, Minus, ShoppingBag, Loader2, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase'

type Props = {
  restaurantId: string
  whatsapp: string | null
  restaurantName: string
}

type OrderStep = 'cart' | 'form' | 'success'

export default function CartFab({ restaurantId, whatsapp, restaurantName }: Props) {
  const { items, getTotalItems, getTotalPrice, removeItem, addItem, clearCart } = useCartStore()
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState<OrderStep>('cart')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [orderId, setOrderId] = useState<string | null>(null)

  const totalItems = getTotalItems()
  const totalPrice = getTotalPrice()

  async function handleOrder() {
    if (!customerName || !customerPhone) return
    setSubmitting(true)

    const supabase = createClient()
    const { data, error } = await supabase.from('orders').insert({
      restaurant_id: restaurantId,
      customer_name: customerName,
      customer_phone: customerPhone,
      items: items.map(i => ({ id: i.id, name: i.name, price: i.price, quantity: i.quantity })),
      total_price: totalPrice,
      notes: notes || null,
      status: 'pending',
    }).select('id').single()

    setSubmitting(false)
    if (!error && data) {
      setOrderId((data as { id: string }).id)
      setStep('success')
      clearCart()
    }
  }

  function handleWhatsApp() {
    if (items.length === 0) return
    let message = `*Nouvelle Commande — ${restaurantName}* 🍽️\n\n`
    items.forEach(i => { message += `▪️ ${i.quantity}x ${i.name} — ${i.price} MAD\n` })
    message += `\n*Total : ${totalPrice} MAD*`
    if (notes) message += `\n\nNote : ${notes}`
    const phone = (whatsapp ?? '').replace(/[^0-9]/g, '')
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank')
  }

  function reset() {
    setIsOpen(false)
    setStep('cart')
    setCustomerName('')
    setCustomerPhone('')
    setNotes('')
    setOrderId(null)
  }

  if (totalItems === 0 && step !== 'success') return null

  return (
    <>
      {!isOpen && totalItems > 0 && (
        <div className="fixed bottom-6 left-0 right-0 px-4 z-50 animate-in slide-in-from-bottom-5">
          <div className="max-w-md mx-auto">
            <button
              onClick={() => setIsOpen(true)}
              className="w-full bg-primary-500 hover:bg-primary-400 active:scale-[0.98] transition text-white rounded-2xl py-4 px-6 flex items-center justify-between font-bold shadow-2xl shadow-primary-500/30"
            >
              <span className="bg-white/20 px-3 py-1 rounded-full text-sm">{totalItems} article{totalItems > 1 ? 's' : ''}</span>
              <span className="flex items-center gap-2"><ShoppingBag size={18} /> Voir le panier</span>
              <span>{totalPrice} MAD</span>
            </button>
          </div>
        </div>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-md overflow-hidden animate-in slide-in-from-bottom-10">

            {/* Header */}
            <div className="flex justify-between items-center p-5 border-b border-zinc-800">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <ShoppingBag size={18} className="text-primary-500" />
                {step === 'cart' ? 'Votre panier' : step === 'form' ? 'Vos informations' : 'Commande confirmée !'}
              </h2>
              <button onClick={reset} className="w-8 h-8 flex items-center justify-center bg-zinc-800 rounded-full hover:bg-zinc-700 transition">
                <X size={16} className="text-zinc-400" />
              </button>
            </div>

            {/* STEP 1 — Cart */}
            {step === 'cart' && (
              <>
                <div className="p-5 max-h-[45vh] overflow-y-auto space-y-3">
                  {items.map(item => (
                    <div key={item.id} className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-white text-sm">{item.name}</p>
                        <p className="text-xs text-zinc-500">{item.price} MAD / unité</p>
                      </div>
                      <div className="flex items-center gap-3 bg-zinc-950 px-2 py-1.5 rounded-full border border-zinc-800">
                        <button onClick={() => removeItem(item.id)} className="w-6 h-6 flex items-center justify-center bg-zinc-800 rounded-full text-zinc-300 hover:text-white transition">
                          <Minus size={12} />
                        </button>
                        <span className="font-bold text-white w-4 text-center text-sm">{item.quantity}</span>
                        <button onClick={() => addItem({ id: item.id, name: item.name, price: item.price })} className="w-6 h-6 flex items-center justify-center bg-primary-500 rounded-full text-white transition">
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-5 border-t border-zinc-800 space-y-3">
                  <div className="flex justify-between font-bold text-white">
                    <span>Total</span>
                    <span className="text-primary-400">{totalPrice} MAD</span>
                  </div>
                  <button
                    onClick={() => setStep('form')}
                    className="w-full bg-primary-500 hover:bg-primary-400 text-white font-bold py-3.5 rounded-2xl transition"
                  >
                    Commander →
                  </button>
                  {whatsapp && (
                    <button
                      onClick={handleWhatsApp}
                      className="w-full bg-[#25D366]/10 hover:bg-[#25D366]/20 border border-[#25D366]/30 text-[#25D366] font-medium py-3 rounded-2xl flex items-center justify-center gap-2 transition text-sm"
                    >
                      <MessageCircle size={16} />
                      Commander via WhatsApp
                    </button>
                  )}
                </div>
              </>
            )}

            {/* STEP 2 — Customer form */}
            {step === 'form' && (
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">Votre nom *</label>
                  <input
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    placeholder="Ahmed El Mansouri"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">Téléphone *</label>
                  <input
                    value={customerPhone}
                    onChange={e => setCustomerPhone(e.target.value)}
                    placeholder="+212 6XX XXX XXX"
                    type="tel"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">Note (optionnel)</label>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    rows={2}
                    placeholder="Sans oignons, allergie..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary-500 transition resize-none"
                  />
                </div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 flex justify-between text-sm">
                  <span className="text-zinc-400">{getTotalItems()} article{getTotalItems() > 1 ? 's' : ''}</span>
                  <span className="font-bold text-primary-400">{totalPrice} MAD</span>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setStep('cart')}
                    className="flex-1 border border-zinc-700 hover:bg-zinc-800 text-zinc-300 py-3 rounded-xl text-sm font-medium transition"
                  >
                    ← Retour
                  </button>
                  <button
                    onClick={handleOrder}
                    disabled={submitting || !customerName || !customerPhone}
                    className="flex-2 flex-1 bg-primary-500 hover:bg-primary-400 disabled:opacity-50 text-white py-3 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2"
                  >
                    {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
                    {submitting ? 'Envoi...' : 'Confirmer la commande'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3 — Success */}
            {step === 'success' && (
              <div className="p-8 text-center">
                <CheckCircle size={48} className="text-green-400 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">Commande envoyée !</h3>
                <p className="text-zinc-400 text-sm mb-1">Votre commande a été reçue par le restaurant.</p>
                {orderId && <p className="text-xs text-zinc-600 mb-6">Réf: #{orderId.slice(0, 8).toUpperCase()}</p>}
                <button
                  onClick={reset}
                  className="bg-zinc-800 hover:bg-zinc-700 text-white px-8 py-2.5 rounded-xl font-medium transition"
                >
                  Fermer
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
