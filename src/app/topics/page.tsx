import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import type { CurriculumTopic, StudentTopicProgress, MasteryLevel } from '@/lib/types'
import BottomNav from '@/components/BottomNav'

// ── Config ──────────────────────────────────────────────────────────
const PARTS: Record<string, { label: string; emoji: string; semester: number; gradient: string }> = {
  'phan-1': { label: 'SỐ TỰ NHIÊN',              emoji: '🔢', semester: 1, gradient: 'from-blue-500 to-blue-600'     },
  'phan-2': { label: 'PHÉP TÍNH SỐ TỰ NHIÊN',    emoji: '✖️', semester: 1, gradient: 'from-green-500 to-green-600'   },
  'phan-3': { label: 'PHÂN SỐ',                  emoji: '½',  semester: 2, gradient: 'from-purple-500 to-purple-600' },
  'phan-4': { label: 'PHÉP TÍNH PHÂN SỐ',        emoji: '🧮', semester: 2, gradient: 'from-orange-500 to-orange-600' },
}

const MASTERY: Record<MasteryLevel, { badge: string; icon: string; label: string }> = {
  not_started: { badge: 'bg-gray-100 text-gray-500',   icon: '⭕', label: 'Bắt đầu'    },
  learning:    { badge: 'bg-yellow-50 text-yellow-700', icon: '📖', label: 'Đang học'   },
  mastered:    { badge: 'bg-green-50 text-green-700',   icon: '✅', label: 'Thành thục' },
}

// ── Page ─────────────────────────────────────────────────────────────
export default async function TopicsPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: student } = await supabase.from('students').select('*').eq('id', user.id).single()
  if (!student) redirect('/register')

  const { data: topicsRaw } = await supabase.from('curriculum_topics').select('*').order('sort_order')
  const { data: progressRaw } = await supabase.from('student_topic_progress').select('*').eq('student_id', student.id)

  const topics = topicsRaw ?? []
  const progress = progressRaw ?? []

  const progressMap = new Map<string, StudentTopicProgress>(progress.map((p) => [p.topic_id, p]))

  const masteredCount = progress.filter((p) => p.mastery_level === 'mastered').length
  const learningCount = progress.filter((p) => p.mastery_level === 'learning').length
  const totalCount    = topics.length

  const topicsByPart = topics.reduce((acc, t) => {
    if (!acc[t.part_code]) acc[t.part_code] = []
    acc[t.part_code].push(t)
    return acc
  }, {} as Record<string, CurriculumTopic[]>)

  return (
    <div className="min-h-screen bg-slate-50 pb-24">

      {/* ── Header ──────────────────────────────── */}
      <header className="bg-topics px-4 pt-12 pb-16">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-4">
            <Link
              href="/home"
              className="glass rounded-xl px-3 py-1.5 text-white text-sm font-semibold"
            >
              ← Trang chủ
            </Link>
          </div>
          <h1 className="text-white font-black text-2xl">📚 Tất cả bài học</h1>
          <p className="text-purple-200 text-sm mt-1">Lớp 4 — Cánh Diều</p>
        </div>
      </header>

      {/* ── Stats row (float) ───────────────────── */}
      <div className="px-4 -mt-6">
        <div className="max-w-lg mx-auto card-float p-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center bg-green-50 rounded-2xl py-3">
              <div className="text-xl font-black text-green-700">✅ {masteredCount}</div>
              <div className="text-xs text-gray-500 mt-0.5">Thành thạo</div>
            </div>
            <div className="text-center bg-yellow-50 rounded-2xl py-3">
              <div className="text-xl font-black text-yellow-700">📖 {learningCount}</div>
              <div className="text-xs text-gray-500 mt-0.5">Cần ôn</div>
            </div>
            <div className="text-center bg-gray-50 rounded-2xl py-3">
              <div className="text-xl font-black text-gray-700">📋 {totalCount}</div>
              <div className="text-xs text-gray-500 mt-0.5">Tổng bài</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Chapter sections ────────────────────── */}
      <main className="px-4 mt-5 max-w-lg mx-auto space-y-5">
        {Object.entries(topicsByPart).map(([partCode, partTopics], partIdx) => {
          const cfg = PARTS[partCode]
          if (!cfg) return null

          const partMastered = partTopics.filter((t) => progressMap.get(t.id)?.mastery_level === 'mastered').length

          return (
            <div key={partCode} className="card-float overflow-hidden">
              {/* Colored chapter header bar */}
              <div className={`bg-gradient-to-r ${cfg.gradient} px-4 py-3 flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  <span className="text-xl">{cfg.emoji}</span>
                  <div>
                    <p className="text-white/70 text-xs font-semibold uppercase tracking-widest">
                      Chương {partIdx + 1}
                    </p>
                    <p className="text-white font-black text-sm">{cfg.label}</p>
                  </div>
                </div>
                <div className="bg-white/25 rounded-xl px-2.5 py-1">
                  <span className="text-white text-xs font-bold">{partMastered}/{partTopics.length}</span>
                </div>
              </div>

              {/* Topic list */}
              <div className="divide-y divide-gray-50">
                {partTopics.map((topic) => {
                  const prog = progressMap.get(topic.id)
                  const mastery = (prog?.mastery_level ?? 'not_started') as MasteryLevel
                  const mc = MASTERY[mastery]

                  return (
                    <Link
                      key={topic.id}
                      href={`/practice/${topic.id}`}
                      className="flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 active:bg-gray-100 transition-colors"
                    >
                      {/* Colored icon circle */}
                      <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center shrink-0 text-base">
                        {mc.icon}
                      </div>

                      {/* Topic name + stats */}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-800 text-sm leading-snug truncate">
                          {topic.topic_name}
                        </p>
                        {prog && prog.attempts > 0 && (
                          <p className="text-xs text-gray-400 mt-0.5">
                            {prog.attempts} câu · {Math.round(prog.accuracy_rate * 100)}% đúng
                          </p>
                        )}
                      </div>

                      {/* Mastery badge */}
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${mc.badge}`}>
                        {mc.label}
                      </span>

                      <span className="text-gray-300 text-sm">›</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          )
        })}
      </main>

      <BottomNav active="topics" />
    </div>
  )
}
