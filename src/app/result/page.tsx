'use client'

import { useSearchParams, useRouter } from 'next/navigation'
import { Suspense } from 'react'
import type { MasteryLevel } from '@/lib/types'

const MASTERY_CFG: Record<MasteryLevel, { emoji: string; label: string }> = {
  not_started: { emoji: '💪', label: 'Cần luyện thêm' },
  learning:    { emoji: '📈', label: 'Đang tiến bộ' },
  mastered:    { emoji: '🏆', label: 'Thành thục rồi!' },
}

function ResultContent() {
  const params = useSearchParams()
  const router = useRouter()

  const topicName = params.get('topicName') ?? 'Bài học'
  const total   = Number(params.get('total')   ?? 0)
  const correct = Number(params.get('correct') ?? 0)
  const stars   = Number(params.get('stars')   ?? 0)
  const mastery = (params.get('mastery') ?? 'learning') as MasteryLevel
  const answers = params.get('answers') ?? ''   // e.g. "11011110"

  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0
  const masteryConf = MASTERY_CFG[mastery]

  // Max streak
  let maxStreak = 0, cur = 0
  for (const ch of answers) {
    if (ch === '1') { cur++; maxStreak = Math.max(maxStreak, cur) }
    else cur = 0
  }

  const getMessage = () => {
    if (accuracy === 100) return 'Bé trả lời đúng tất cả! Tuyệt vời! 🎊'
    if (accuracy >= 80)  return 'Làm tốt lắm! Tiếp tục phát huy nhé! 👏'
    if (accuracy >= 60)  return 'Cố lên! Luyện thêm một chút nữa! 💪'
    return 'Không sao, thử lại bé sẽ giỏi hơn! 🌟'
  }

  const getTrophy = () => {
    if (accuracy === 100) return '🏆'
    if (accuracy >= 80)   return '🥇'
    if (accuracy >= 60)   return '🎯'
    return '💪'
  }

  const accuracyColor = accuracy >= 80 ? 'text-green-600' : accuracy >= 60 ? 'text-yellow-600' : 'text-red-500'

  return (
    <div className="min-h-screen bg-result flex flex-col items-center justify-center px-4 py-8">

      {/* Trophy */}
      <div className="text-8xl mb-2 animate-bounce-in">{getTrophy()}</div>
      <h1 className="text-3xl font-black text-white mb-1 text-center">
        {accuracy === 100 ? 'XUẤT SẮC!' : accuracy >= 80 ? 'GIỎI LẮM!' : 'CỐ LÊN!'}
      </h1>
      <p className="text-white/80 text-sm text-center mb-6 max-w-xs">{getMessage()}</p>

      {/* Stats card */}
      <div className="bg-white rounded-4xl shadow-card w-full max-w-sm p-6 space-y-5">

        {/* 3-stat row */}
        <div className="grid grid-cols-3 gap-3">
          <div className="text-center bg-primary-50 rounded-2xl py-3">
            <div className="text-2xl font-black text-primary-700">{correct}/{total}</div>
            <div className="text-xs text-gray-400 mt-0.5">Câu đúng</div>
          </div>
          <div className="text-center bg-gray-50 rounded-2xl py-3">
            <div className={`text-2xl font-black ${accuracyColor}`}>{accuracy}%</div>
            <div className="text-xs text-gray-400 mt-0.5">Chính xác</div>
          </div>
          <div className="text-center bg-amber-50 rounded-2xl py-3">
            <div className="text-2xl font-black text-accent-700">+{stars}</div>
            <div className="text-xs text-gray-400 mt-0.5">⭐ Sao</div>
          </div>
        </div>

        {/* Max streak */}
        {maxStreak >= 2 && (
          <div className="flex items-center gap-2 bg-orange-50 rounded-2xl px-4 py-3">
            <span className="text-xl">🔥</span>
            <span className="font-bold text-orange-700 text-sm">
              Chuỗi dài nhất: {maxStreak} câu liên tiếp!
              {maxStreak >= 5 && ' 🏆🏆🏆'}
            </span>
          </div>
        )}

        {/* Per-question result */}
        {answers.length > 0 && (
          <div>
            <p className="text-xs text-gray-400 mb-2 font-medium">Chi tiết từng câu</p>
            <div className="flex gap-2 justify-center">
              {answers.split('').map((ch, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-base font-black shadow-sm ${
                    ch === '1' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-500'
                  }`}>
                    {ch === '1' ? '✓' : '✗'}
                  </div>
                  <span className="text-xs text-gray-400">C{i + 1}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Lời khuyên theo kết quả */}
        {accuracy < 100 && (
          <div className={`rounded-2xl px-4 py-3 flex items-start gap-2 ${
            accuracy >= 80 ? 'bg-green-50 border border-green-100' : 'bg-orange-50 border border-orange-100'
          }`}>
            <span className="text-lg shrink-0">
              {accuracy >= 80 ? '💡' : '📝'}
            </span>
            <p className={`text-sm font-medium ${accuracy >= 80 ? 'text-green-700' : 'text-orange-700'}`}>
              {accuracy >= 80
                ? 'Xuất sắc! Thử chế độ khó hơn để chinh phục thêm nhé!'
                : accuracy >= 60
                ? 'Luyện lại bài này 1 lần nữa sẽ giúp bạn nhớ lâu hơn!'
                : 'Đọc kỹ "Ghi nhớ" sau mỗi câu, rồi thử lại nhé!'}
            </p>
          </div>
        )}

        {/* Mastery */}
        <div className="flex items-center justify-center gap-3 py-2 border-t border-gray-100">
          <span className="text-2xl">{masteryConf.emoji}</span>
          <p className="font-black text-gray-700">{masteryConf.label}</p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="w-full max-w-sm mt-5 space-y-3">
        <button
          onClick={() => router.back()}
          className="w-full py-4 rounded-3xl font-black text-lg text-orange-600 bg-white shadow-btn active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <span className="text-xl">🎲</span> Luyện tiếp
        </button>
        <button
          onClick={() => router.push('/home')}
          className="w-full py-4 rounded-3xl font-black text-lg text-white bg-white/20 border-2 border-white/40 active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <span className="text-xl">🏠</span> Trang chủ
        </button>
      </div>
    </div>
  )
}

export default function ResultPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-result flex items-center justify-center">
        <div className="text-white text-xl font-bold animate-pulse">Đang tải kết quả...</div>
      </div>
    }>
      <ResultContent />
    </Suspense>
  )
}
