'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_ITEMS = [
  { href: '/home',    label: 'Trang chủ', icon: '🏠', key: 'home'    as const },
  { href: '/topics',  label: 'Bài học',   icon: '📚', key: 'topics'  as const },
  { href: '/profile', label: 'Cá nhân',   icon: '👤', key: 'profile' as const },
]

export default function BottomNav({ active }: { active?: 'home' | 'topics' | 'profile' }) {
  const pathname = usePathname()

  const isActive = (key: 'home' | 'topics' | 'profile', href: string) => {
    if (active) return active === key
    return pathname === href
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50">
      <div className="h-px bg-gray-100" />
      <div
        className="bg-white/95 backdrop-blur-md px-2 pt-2"
        style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-lg mx-auto flex justify-around">
          {NAV_ITEMS.map((item) => {
            const activeItem = isActive(item.key, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center gap-0.5 px-6 py-1 rounded-2xl transition-all"
              >
                <span
                  className="text-2xl leading-none"
                  style={{ filter: activeItem ? 'none' : 'grayscale(1) opacity(0.45)' }}
                >
                  {item.icon}
                </span>
                <span
                  className={`text-xs font-semibold tracking-wide transition-colors ${
                    activeItem ? 'text-blue-700' : 'text-gray-400'
                  }`}
                >
                  {item.label}
                </span>
                {activeItem && (
                  <div className="w-4 h-0.5 rounded-full bg-blue-600 mt-0.5" />
                )}
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
