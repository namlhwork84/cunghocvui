import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import type { MasteryLevel } from '@/lib/types'
import BottomNav from '@/components/BottomNav'

const MASTERY_COLOR: Record<MasteryLevel, string> = {
  not_started: 'bg-gray-100 text-gray-500',
  learning:    'bg-yellow-100 text-yellow-700',
  mastered:    'bg-green-100 text-green-700',
}
const MASTERY_LABEL: Record<MasteryLevel, string> = {
  not_started: 'Chưa học',
  learning:    'Đang học',
  mastered:    'Thành thục',
}

export default async function ParentPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: student } = await supabase.from('students').select('*').eq('id', user.id).single()
  if (!student) redirect('/register')

  const { data: progressData } = await supabase
    .from('student_topic_progress')
    .select(`*, curriculum_topics(topic_name, part_name, skill_type)`)
    .eq('student_id', student.id)
    .order('accuracy_rate', { ascending: true })

  const progress = progressData ?? []
  const totalAttempts = progress.reduce((s, p) => s + p.attempts, 0)
  const totalCorrect  = progress.reduce((s, p) => s + p.correct,  0)
  const overallPct    = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0
  const weakTopics    = progress.filter((p) => p.attempts >= 3).slice(0, 3)
  const masteredCount = progress.filter((p) => p.mastery_level === 'mastered').length

  return (
    <div className="min-h-screen bg-slate-50 pb-24">

      {/* Header */}
      <header className="bg-topics px-4 pt-12 pb-14">
        <div className="max-w-lg mx-auto">
          {/* Tab pills (match profile page) */}
          <div className="flex gap-2 mb-5">
            <Link href="/profile"
                  className="glass text-white font-semibold text-sm px-5 py-2 rounded-full">
              Cá nhân
            </Link>
            <button className="bg-white text-purple-700 font-black text-sm px-5 py-2 rounded-full shadow-sm">
              Ba/Mẹ
            </button>
          </div>
          <div>
            <p className="text-purple-200 text-xs font-medium">Báo cáo học tập</p>
            <h1 className="text-white font-black text-xl">Bé {student.name}</h1>
            <p className="text-purple-200 text-sm">Lớp 4 · Cánh Diều</p>
          </div>
        </div>
      </header>

      <main className="px-4 -mt-8 max-w-lg mx-auto space-y-4">

        {/* Overview float card */}
        <div className="card-float p-5">
          <h2 className="font-black text-gray-700 mb-4">Tổng quan</h2>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center bg-primary-50 rounded-2xl py-3">
              <div className="text-2xl font-black text-primary-700">{totalAttempts}</div>
              <div className="text-xs text-gray-400 mt-0.5">Tổng câu</div>
            </div>
            <div className="text-center bg-gray-50 rounded-2xl py-3">
              <div className={`text-2xl font-black ${
                overallPct >= 70 ? 'text-green-600' : overallPct >= 50 ? 'text-yellow-600' : 'text-red-500'
              }`}>{overallPct}%</div>
              <div className="text-xs text-gray-400 mt-0.5">Tỷ lệ đúng</div>
            </div>
            <div className="text-center bg-amber-50 rounded-2xl py-3">
              <div className="text-2xl font-black text-accent-700">⭐{student.total_stars}</div>
              <div className="text-xs text-gray-400 mt-0.5">Tổng sao</div>
            </div>
          </div>

          {/* Mastery progress */}
          <div className="mt-4 flex items-center gap-3">
            <div className="flex-1">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Thành thục</span>
                <span>{masteredCount}/{progress.length} bài</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full"
                     style={{ width: `${progress.length > 0 ? (masteredCount/progress.length)*100 : 0}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Weak topics */}
        {weakTopics.length > 0 && (
          <div className="card-float overflow-hidden">
            <div className="px-5 py-3 bg-orange-50 border-b border-orange-100 flex items-center gap-2">
              <span className="text-lg">⚠️</span>
              <h2 className="font-black text-orange-800 text-sm">Cần luyện thêm</h2>
            </div>
            <div className="divide-y divide-gray-50">
              {weakTopics.map((p) => (
                <div key={p.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm text-gray-800">
                      {(p as any).curriculum_topics?.topic_name ?? 'Topic'}
                    </p>
                    <p className="text-xs text-gray-400">{p.attempts} câu đã làm</p>
                  </div>
                  <span className="text-base font-black text-red-500">
                    {Math.round(p.accuracy_rate * 100)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Topic list */}
        <div className="card-float overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h2 className="font-black text-gray-800 text-sm">Chi tiết {progress.length} bài đã học</h2>
          </div>

          {progress.length === 0 ? (
            <div className="p-10 text-center">
              <div className="text-5xl mb-3">📚</div>
              <p className="text-gray-400 text-sm">Bé chưa luyện bài nào</p>
              <Link href="/home" className="mt-4 inline-block text-primary-600 font-semibold text-sm">
                Bắt đầu luyện tập →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {[...progress].reverse().map((p) => {
                const mastery = (p.mastery_level ?? 'not_started') as MasteryLevel
                return (
                  <div key={p.id} className="px-5 py-3.5 flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${
                      mastery === 'mastered' ? 'bg-green-500' : mastery === 'learning' ? 'bg-yellow-400' : 'bg-gray-300'
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-gray-800 truncate">
                        {(p as any).curriculum_topics?.topic_name ?? 'Topic'}
                      </p>
                      <p className="text-xs text-gray-400">
                        {p.attempts} câu · {Math.round(p.accuracy_rate * 100)}% đúng
                      </p>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${MASTERY_COLOR[mastery]}`}>
                      {MASTERY_LABEL[mastery]}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

      </main>

      <BottomNav active="profile" />
    </div>
  )
}
