'use client'
import { useState, useEffect } from 'react'
import { Heart } from 'lucide-react'

export default function FavoriteButton({ restaurantId, className = '' }: { restaurantId: string; className?: string }) {
  const [isFav, setIsFav] = useState(false)

  useEffect(() => {
    const ids: string[] = JSON.parse(localStorage.getItem('tablein_favorites') || '[]')
    setIsFav(ids.includes(restaurantId))
  }, [restaurantId])

  function toggle(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    const ids: string[] = JSON.parse(localStorage.getItem('tablein_favorites') || '[]')
    let updated: string[]
    if (ids.includes(restaurantId)) {
      updated = ids.filter(i => i !== restaurantId)
      setIsFav(false)
    } else {
      updated = [...ids, restaurantId]
      setIsFav(true)
    }
    localStorage.setItem('tablein_favorites', JSON.stringify(updated))
  }

  return (
    <button
      onClick={toggle}
      className={`flex items-center justify-center w-9 h-9 rounded-xl transition ${isFav ? 'bg-red-500/20 text-red-400' : 'bg-zinc-800/80 text-zinc-500 hover:text-red-400'} ${className}`}
      title={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
    >
      <Heart size={16} className={isFav ? 'fill-red-400' : ''} />
    </button>
  )
}
