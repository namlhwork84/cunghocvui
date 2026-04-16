'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

export default function LogoutButton() {
  const router = useRouter()

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <button
      onClick={handleLogout}
      className="text-primary-200 hover:text-white text-xs px-2 py-1 rounded-lg transition-colors"
      title="Đăng xuất"
    >
      Thoát
    </button>
  )
}
