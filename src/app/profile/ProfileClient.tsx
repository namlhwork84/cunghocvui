'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Student } from '@/lib/types'
import BottomNav from '@/components/BottomNav'
import { createClient } from '@/lib/supabase'

interface Props {
  student: Student
}

type Gender = 'Nam' | 'Nữ' | 'Khác'

export default function ProfileClient({ student }: Props) {
  const router = useRouter()

  const [name, setName]       = useState(student.name)
  const [nickname, setNickname] = useState('')
  const [gender, setGender]   = useState<Gender>('Nam')
  const [school, setSchool]   = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle')

  const streakDays = Math.max(1, Math.floor(student.total_stars / 5))
  const avatarLetter = student.name.charAt(0).toUpperCase()
  const username = student.name.toLowerCase().replace(/\s+/g, '')

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const handleSave = async () => {
    setIsSaving(true)
    setSaveStatus('idle')
    try {
      const res = await fetch('/api/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, nickname, gender, school }),
      })
      if (res.ok) {
        setSaveStatus('success')
        setTimeout(() => {
          router.refresh()
          setSaveStatus('idle')
        }, 1500)
      } else {
        setSaveStatus('error')
      }
    } catch {
      setSaveStatus('error')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-24">

      {/* ── Header ──────────────────────────────── */}
      <header className="bg-topics px-4 pt-12 pb-20">
        <div className="max-w-lg mx-auto">

          {/* Tab pills */}
          <div className="flex gap-2 mb-6">
            <button
              className="bg-white text-purple-700 font-black text-sm px-5 py-2 rounded-full shadow-sm"
            >
              Cá nhân
            </button>
            <Link
              href="/parent"
              className="glass text-white font-semibold text-sm px-5 py-2 rounded-full"
            >
              Ba/Mẹ
            </Link>
          </div>

          {/* Avatar + name */}
          <div className="flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-full bg-white/30 border-4 border-white/50 flex items-center justify-center mb-3">
              <span className="text-4xl">🐱</span>
            </div>
            <h1 className="text-white font-black text-2xl leading-tight">{student.name}</h1>
            <p className="text-purple-200 text-sm mt-0.5">@{username}</p>
            <p className="text-purple-300 text-xs mt-1">Tiểu học</p>

            {/* Stats pills */}
            <div className="flex gap-2 mt-4">
              <div className="glass rounded-2xl px-4 py-1.5 flex items-center gap-1.5">
                <span className="text-base">⭐</span>
                <span className="text-white font-black text-sm">{student.total_stars}</span>
              </div>
              <div className="glass rounded-2xl px-4 py-1.5 flex items-center gap-1.5">
                <span className="text-base animate-flame">🔥</span>
                <span className="text-white font-black text-sm">{streakDays} ngày</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ── Edit form (float card) ───────────────── */}
      <div className="px-4 -mt-8">
        <div className="max-w-lg mx-auto card-float p-6 space-y-5">
          <h2 className="font-black text-gray-800 text-lg">Sửa hồ sơ</h2>

          {/* Tên bé */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Tên bé</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-300 bg-gray-50"
              placeholder="Nhập tên bé..."
            />
          </div>

          {/* Biệt danh */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Biệt danh</label>
            <div className="flex items-center border border-gray-200 rounded-2xl bg-gray-50 focus-within:ring-2 focus-within:ring-purple-300 overflow-hidden">
              <span className="pl-4 text-sm text-gray-400 font-semibold">@</span>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="flex-1 px-2 py-3 text-sm font-semibold text-gray-800 bg-transparent focus:outline-none"
                placeholder={username}
              />
            </div>
          </div>

          {/* Giới tính */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Giới tính</label>
            <div className="flex gap-2">
              {(['Nam', 'Nữ', 'Khác'] as Gender[]).map((g) => (
                <button
                  key={g}
                  onClick={() => setGender(g)}
                  className={`flex-1 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                    gender === g
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Trường học */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wide">Trường học</label>
            <input
              type="text"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-300 bg-gray-50"
              placeholder="Nhập tên trường..."
            />
          </div>

          {/* Save status message */}
          {saveStatus === 'success' && (
            <p className="text-green-600 text-sm font-semibold text-center">✅ Đã lưu hồ sơ!</p>
          )}
          {saveStatus === 'error' && (
            <p className="text-red-500 text-sm font-semibold text-center">❌ Lưu thất bại, thử lại nhé!</p>
          )}

          {/* Save button */}
          <button
            onClick={handleSave}
            disabled={isSaving || !name.trim()}
            className="w-full py-4 rounded-3xl font-black text-lg text-white transition-all active:scale-95 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #6A1B9A, #8E24AA)' }}
          >
            {isSaving ? '⏳ Đang lưu...' : '💾 Lưu hồ sơ'}
          </button>

          {/* Divider */}
          <div className="h-px bg-gray-100 my-1" />

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="w-full py-3.5 rounded-3xl font-bold text-base text-red-500 border-2 border-red-100 bg-red-50 hover:bg-red-100 transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            <span>🚪</span>
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      <BottomNav active="profile" />
    </div>
  )
}
