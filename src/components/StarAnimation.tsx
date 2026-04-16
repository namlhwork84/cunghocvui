'use client'

import { useEffect, useState } from 'react'

export default function StarAnimation() {
  const [stars, setStars] = useState<{ id: number; x: number; y: number }[]>([])

  useEffect(() => {
    const newStars = Array.from({ length: 6 }, (_, i) => ({
      id: i,
      x: 20 + Math.random() * 60,
      y: 20 + Math.random() * 60,
    }))
    setStars(newStars)

    const timer = setTimeout(() => setStars([]), 1200)
    return () => clearTimeout(timer)
  }, [])

  if (stars.length === 0) return null

  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      {stars.map((star) => (
        <div
          key={star.id}
          className="absolute text-3xl"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            animation: `floatUp ${0.8 + Math.random() * 0.4}s ease-out forwards`,
            animationDelay: `${Math.random() * 0.3}s`,
          }}
        >
          ⭐
        </div>
      ))}
    </div>
  )
}
