'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { ShoppingBag, Loader2, Search, Clock, ChefHat, CheckCircle, XCircle, PackageCheck, Bell, BellOff } from 'lucide-react'
import { createClient } from '@/lib/supabase'

type Order = {
  id: string
  customer_name: string
  customer_phone: string
  items: { id: string; name: string; price: number; quantity: number }[]
  total_price: number
  status: 'pending' | 'preparing' | 'ready' | 'delivered' | 'cancelled'
  notes: string | null
  created_at: string
}

const STATUS_CONFIG = {
  pending:   { label: 'En attente',  classes: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', icon: Clock },
  preparing: { label: 'En prépa.',   classes: 'bg-blue-500/10 text-blue-400 border-blue-500/20',       icon: ChefHat },
  ready:     { label: 'Prêt',        classes: 'bg-purple-500/10 text-purple-400 border-purple-500/20', icon: PackageCheck },
  delivered: { label: 'Livré',       classes: 'bg-green-500/10 text-green-400 border-green-500/20',    icon: CheckCircle },
  cancelled: { label: 'Annulé',      classes: 'bg-red-500/10 text-red-400 border-red-500/20',          icon: XCircle },
}

const NEXT_STATUS: Record<string, string> = {
  pending: 'preparing',
  preparing: 'ready',
  ready: 'delivered',
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [restaurantId, setRestaurantId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('active')
  const [notifEnabled, setNotifEnabled] = useState(false)
  const [newOrderId, setNewOrderId] = useState<string | null>(null)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const playAlert = useCallback(() => {
    // Create a beep sound using Web Audio API
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.3, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.8)
    } catch {}
  }, [])

  async function enableNotifications() {
    if ('Notification' in window) {
      const perm = await Notification.requestPermission()
      setNotifEnabled(perm === 'granted')
    }
  }

  function sendNotification(order: Order) {
    playAlert()
    if (notifEnabled && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('Nouvelle commande !', {
        body: `${order.customer_name} — ${order.total_price} MAD\n${order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}`,
        icon: '/icon-192.png',
        tag: order.id,
      })
    }
  }

  useEffect(() => {
    if ('Notification' in window) {
      setNotifEnabled(Notification.permission === 'granted')
    }
  }, [])

  useEffect(() => {
    let channel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null

    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: resto } = await supabase.from('restaurants').select('id').eq('owner_id', user.id).single()
      if (!resto) { setLoading(false); return }

      const restoId = (resto as { id: string }).id
      setRestaurantId(restoId)

      const { data } = await supabase
        .from('orders')
        .select('*')
        .eq('restaurant_id', restoId)
        .order('created_at', { ascending: false })

      setOrders((data as Order[] | null) ?? [])
      setLoading(false)

      // Realtime subscription
      channel = supabase
        .channel(`orders-${restoId}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
          filter: `restaurant_id=eq.${restoId}`,
        }, (payload) => {
          const newOrder = payload.new as Order
          setOrders(prev => [newOrder, ...prev])
          setNewOrderId(newOrder.id)
          sendNotification(newOrder)
          setTimeout(() => setNewOrderId(null), 5000)
        })
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `restaurant_id=eq.${restoId}`,
        }, (payload) => {
          const updated = payload.new as Order
          setOrders(prev => prev.map(o => o.id === updated.id ? updated : o))
        })
        .subscribe()
    }

    load()
    return () => { channel?.unsubscribe() }
  }, [notifEnabled])

  async function updateStatus(id: string, status: string) {
    const supabase = createClient()
    await supabase.from('orders').update({ status }).eq('id', id)
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status: status as Order['status'] } : o))
  }

  const filtered = orders.filter(o => {
    const matchSearch = o.customer_name.toLowerCase().includes(search.toLowerCase()) || o.customer_phone.includes(search)
    const matchFilter =
      filter === 'all' ? true :
      filter === 'active' ? ['pending', 'preparing', 'ready'].includes(o.status) :
      o.status === filter
    return matchSearch && matchFilter
  })

  const activeCount = orders.filter(o => ['pending', 'preparing', 'ready'].includes(o.status)).length

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 text-primary-400 animate-spin" /></div>

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Commandes</h1>
          <p className="text-zinc-400 text-sm">
            {activeCount > 0
              ? <span className="text-yellow-400 font-medium">{activeCount} commande{activeCount > 1 ? 's' : ''} en attente</span>
              : 'Aucune commande active'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-green-400 bg-green-500/10 border border-green-500/20 rounded-full px-3 py-1.5">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
            Temps réel actif
          </div>
          <button
            onClick={enableNotifications}
            className={`p-2 rounded-xl border transition ${notifEnabled ? 'bg-primary-500/10 border-primary-500/30 text-primary-400' : 'bg-zinc-800 border-zinc-700 text-zinc-500 hover:text-zinc-300'}`}
            title={notifEnabled ? 'Notifications activées' : 'Activer les notifications'}
          >
            {notifEnabled ? <Bell size={16} /> : <BellOff size={16} />}
          </button>
        </div>
      </div>

      {newOrderId && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3 text-yellow-300 text-sm font-medium animate-in slide-in-from-top-2 flex items-center gap-2">
          Nouvelle commande reçue !
        </div>
      )}

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un client..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-4 py-2 text-sm text-white focus:outline-none focus:border-primary-500 transition"
          />
        </div>
        <div className="flex gap-1 flex-wrap">
          {[
            { id: 'active', label: `Actives (${activeCount})` },
            { id: 'all', label: 'Toutes' },
            { id: 'delivered', label: 'Livrées' },
            { id: 'cancelled', label: 'Annulées' },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap ${
                filter === f.id ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center text-zinc-500">
          <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>Aucune commande.</p>
          <p className="text-xs mt-1">Les nouvelles commandes apparaissent ici en temps réel.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(order => {
            const cfg = STATUS_CONFIG[order.status]
            const StatusIcon = cfg.icon
            const next = NEXT_STATUS[order.status]
            const nextLabel: Record<string, string> = { preparing: 'En préparation', ready: 'Prêt', delivered: 'Livré' }
            const isNew = order.id === newOrderId

            return (
              <div key={order.id} className={`bg-zinc-900 border rounded-2xl p-5 transition ${isNew ? 'border-yellow-500/50 shadow-lg shadow-yellow-500/10 animate-in zoom-in-95' : 'border-zinc-800 hover:border-zinc-700'}`}>
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-semibold text-white">{order.customer_name}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${cfg.classes}`}>
                        <StatusIcon size={10} />
                        {cfg.label}
                      </span>
                      {isNew && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/30">NOUVEAU</span>}
                      <span className="text-xs text-zinc-600">#{order.id.slice(0, 8).toUpperCase()}</span>
                    </div>
                    <p className="text-sm text-zinc-400 mb-2">{order.customer_phone}</p>
                    <div className="space-y-0.5 mb-2">
                      {order.items.map((item, i) => (
                        <p key={i} className="text-xs text-zinc-500">
                          {item.quantity}x {item.name} <span className="text-zinc-600">— {item.price * item.quantity} MAD</span>
                        </p>
                      ))}
                    </div>
                    {order.notes && <p className="text-xs text-amber-400/70 italic">Note : {order.notes}</p>}
                    <p className="text-xs text-zinc-600 mt-1">
                      {new Date(order.created_at).toLocaleString('fr-MA', { dateStyle: 'short', timeStyle: 'short' })}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="font-bold text-primary-400 text-lg">{order.total_price} MAD</span>
                    <div className="flex gap-2">
                      {next && (
                        <button onClick={() => updateStatus(order.id, next)} className="px-3 py-1.5 text-xs bg-primary-500/10 hover:bg-primary-500/20 text-primary-400 rounded-lg transition font-medium">
                          → {nextLabel[next]}
                        </button>
                      )}
                      {order.status !== 'cancelled' && order.status !== 'delivered' && (
                        <button onClick={() => updateStatus(order.id, 'cancelled')} className="px-3 py-1.5 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition font-medium">
                          Annuler
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
