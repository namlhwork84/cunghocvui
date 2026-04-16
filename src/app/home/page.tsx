import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import type { CurriculumTopic, StudentTopicProgress, MasteryLevel } from '@/lib/types'
import BottomNav from '@/components/BottomNav'

// ── Config ──────────────────────────────────────────────────────────
const PARTS: Record<string, { label: string; emoji: string; semester: number; gradient: string }> = {
  'phan-1': { label: 'Số tự nhiên',           emoji: '🔢', semester: 1, gradient: 'from-blue-500 to-blue-600'     },
  'phan-2': { label: 'Phép tính số tự nhiên', emoji: '✖️', semester: 1, gradient: 'from-green-500 to-green-600'   },
  'phan-3': { label: 'Phân số',               emoji: '½',  semester: 2, gradient: 'from-purple-500 to-purple-600' },
  'phan-4': { label: 'Phép tính phân số',     emoji: '🧮', semester: 2, gradient: 'from-orange-500 to-orange-600' },
}

const MASTERY: Record<MasteryLevel, { dot: string; badge: string; icon: string; label: string }> = {
  not_started: { dot: 'bg-gray-300',   badge: 'bg-gray-100 text-gray-500',   icon: '⭕', label: 'Bắt đầu'     },
  learning:    { dot: 'bg-yellow-400', badge: 'bg-yellow-50 text-yellow-700', icon: '📖', label: 'Đang học'    },
  mastered:    { dot: 'bg-green-500',  badge: 'bg-green-50 text-green-700',   icon: '✅', label: 'Thành thục'  },
}

// ── Page ─────────────────────────────────────────────────────────────
export default async function HomePage() {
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
  const masteryPct    = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0
  const streakDays    = Math.max(1, Math.floor(student.total_stars / 5))

  const topicsByPart = topics.reduce((acc, t) => {
    if (!acc[t.part_code]) acc[t.part_code] = []
    acc[t.part_code].push(t)
    return acc
  }, {} as Record<string, CurriculumTopic[]>)

  // Chọn topic ngẫu nhiên chưa thành thục
  const notMastered = topics.filter((t) => progressMap.get(t.id)?.mastery_level !== 'mastered')
  const randomTopic = notMastered[Math.floor(Math.random() * notMastered.length)] ?? topics[0]

  // Circumference for SVG ring
  const r = 33
  const circ = 2 * Math.PI * r
  const dash = (masteryPct / 100) * circ

  const avatarLetter = student.name.charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-slate-50 pb-24">

      {/* ── Header ──────────────────────────────── */}
      <header className="bg-home px-4 pt-12 pb-20">
        <div className="max-w-lg mx-auto">
          {/* Top row: app name + pills + avatar */}
          <div className="flex items-center justify-between">
            <span className="text-white font-black text-xl tracking-tight">🎓 Cùng Học Vui</span>
            <div className="flex items-center gap-2">
              {/* Streak pill */}
              <div className="glass rounded-2xl px-3 py-1.5 flex items-center gap-1.5">
                <span className="text-base animate-flame">🔥</span>
                <span className="text-white font-bold text-sm">{streakDays}</span>
              </div>
              {/* Stars pill */}
              <div className="bg-yellow-400 rounded-2xl px-3 py-1.5 flex items-center gap-1.5">
                <span className="text-base">⭐</span>
                <span className="text-yellow-900 font-black text-sm">{student.total_stars}</span>
              </div>
              {/* Avatar */}
              <div className="w-9 h-9 rounded-full bg-white/30 border-2 border-white/50 flex items-center justify-center">
                <span className="text-white font-black text-base">{avatarLetter}</span>
              </div>
            </div>
          </div>

          {/* Greeting */}
          <div className="mt-4">
            <h1 className="text-white font-black text-2xl leading-tight">
              Chào, {student.name}! 👋
            </h1>
            <p className="text-blue-200 text-sm mt-1">Tiếp tục hành trình học toán nào!</p>
          </div>
        </div>
      </header>

      {/* ── Float card ─────────────────────────── */}
      <div className="px-4 -mt-10">
        <div className="max-w-lg mx-auto card-float p-5">
          <div className="flex items-center gap-5">
            {/* Progress ring */}
            <div className="relative w-20 h-20 shrink-0">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r={r} fill="none" stroke="#E3F2FD" strokeWidth="7" />
                <circle
                  cx="40" cy="40" r={r}
                  fill="none" stroke="#1565C0" strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${circ}`}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-black text-blue-800 leading-none">{masteryPct}%</span>
                <span className="text-xs">🎯</span>
              </div>
            </div>

            {/* Stats */}
            <div className="flex-1 min-w-0 space-y-1.5">
              <p className="font-black text-gray-800 text-sm">Hành trình của bé</p>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500 rounded-full progress-bar-fill"
                  style={{ width: `${totalCount > 0 ? (masteredCount / totalCount) * 100 : 0}%` }}
                />
              </div>
              <p className="text-xs text-gray-500">
                {masteredCount}/{totalCount} bài · {masteryPct}%
              </p>
              <p className="text-xs text-yellow-600 font-semibold">🟡 Đang học: {learningCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main ────────────────────────────────── */}
      <main className="px-4 mt-5 max-w-lg mx-auto space-y-5">

        {/* Random practice button */}
        {randomTopic && (
          <Link
            href={`/practice/${randomTopic.id}`}
            className="flex items-center justify-center gap-3 w-full py-5 rounded-3xl font-black text-xl text-white shadow-lg transition-all active:scale-95 animate-pulse-glow"
            style={{ background: 'linear-gradient(135deg, #E65100, #FF8F00)' }}
          >
            <span className="text-3xl">🎲</span>
            Luyện ngẫu nhiên!
          </Link>
        )}

        {/* Chapter sections */}
        {Object.entries(topicsByPart).map(([partCode, partTopics], partIdx) => {
          const cfg = PARTS[partCode]
          if (!cfg) return null

          const partMastered = partTopics.filter((t) => progressMap.get(t.id)?.mastery_level === 'mastered').length

          return (
            <div key={partCode}>
              {/* Semester divider */}
              {partIdx === 0 && (
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex-1 h-px bg-gray-200" />
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">HỌC KỲ 1</span>
                  <div className="flex-1 h-px bg-gray-200" />
                </div>
              )}
              {partIdx === 2 && (
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex-1 h-px bg-gray-200" />
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">HỌC KỲ 2</span>
                  <div className="flex-1 h-px bg-gray-200" />
                </div>
              )}

              {/* Chapter card */}
              <div className="card-float overflow-hidden">
                {/* Chapter header */}
                <div className={`bg-gradient-to-r ${cfg.gradient} px-4 py-3 flex items-center justify-between`}>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{cfg.emoji}</span>
                    <div>
                      <p className="text-white/70 text-xs font-medium uppercase tracking-wide">Chương {partIdx + 1}</p>
                      <p className="text-white font-black text-sm leading-tight">{cfg.label}</p>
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
                        {/* Icon badge */}
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0 text-base">
                          {mc.icon}
                        </div>

                        {/* Name + stats */}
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
            </div>
          )
        })}
      </main>

      <BottomNav active="home" />
    </div>
  )
}
