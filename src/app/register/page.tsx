'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'

export default function RegisterPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [childName, setChildName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (childName.trim().length < 2) {
      setError('Tên bé phải có ít nhất 2 ký tự.')
      setLoading(false)
      return
    }

    const supabase = createClient()

    // Đăng ký — truyền child_name vào metadata để trigger tự tạo hồ sơ bé
    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { child_name: childName.trim() },
      },
    })

    if (signUpError || !authData.user) {
      setError(signUpError?.message || 'Đăng ký thất bại. Vui lòng thử lại.')
      setLoading(false)
      return
    }

    // Nếu chưa có session (email confirm bật), tự đăng nhập luôn
    if (!authData.session) {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) {
        setError('Tài khoản đã tạo! Vui lòng đăng nhập.')
        setLoading(false)
        router.push('/login')
        return
      }
    }

    router.push('/home')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-800 to-primary-600 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-6xl mb-3">🌟</div>
          <h1 className="text-3xl font-extrabold text-primary-800">Đăng ký</h1>
          <p className="text-gray-500 mt-1">Tạo tài khoản cho bé luyện Toán</p>
        </div>

        {/* Form */}
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Tên bé
            </label>
            <input
              type="text"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              placeholder="Ví dụ: Minh Anh"
              required
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-800 focus:outline-none focus:border-primary-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Email phụ huynh
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@gmail.com"
              required
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-800 focus:outline-none focus:border-primary-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Mật khẩu
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ít nhất 6 ký tự"
              minLength={6}
              required
              className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-gray-800 focus:outline-none focus:border-primary-500 transition-colors"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent-600 hover:bg-accent-700 text-white font-bold py-4 rounded-xl text-lg transition-colors disabled:opacity-60"
          >
            {loading ? 'Đang tạo tài khoản...' : 'Bắt đầu luyện Toán! 🚀'}
          </button>
        </form>

        <p className="text-center text-gray-500 mt-6 text-sm">
          Đã có tài khoản?{' '}
          <Link href="/login" className="text-primary-600 font-semibold hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  )
}
