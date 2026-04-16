'use client'

import { useEffect, useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { CurriculumTopic, Student, Difficulty } from '@/lib/types'
import { usePracticeStore } from '@/store/practice'
import NumberKeypad from '@/components/NumberKeypad'
import StarAnimation from '@/components/StarAnimation'
import QuestionDisplay from '@/components/QuestionDisplay'

const TOTAL_QUESTIONS = 5

// Lời khen đa dạng theo chuỗi đúng
function getPraiseMessage(streak: number): { emoji: string; text: string; sub: string } {
  if (streak >= 5) return { emoji: '🏆', text: 'Xuất sắc tuyệt vời!', sub: 'Bạn thật sự thông minh!' }
  if (streak === 4) return { emoji: '🔥', text: 'Gần đến bonus rồi!', sub: 'Thêm 1 câu nữa thôi!' }
  if (streak === 3) return { emoji: '⚡', text: 'Tuyệt vời!', sub: 'Đang vào guồng rồi đó!' }
  if (streak === 2) return { emoji: '🎯', text: 'Chính xác!', sub: '2 câu liên tiếp, giỏi lắm!' }
  const pool = [
    { emoji: '🎉', text: 'Đúng rồi!',  sub: 'Tiếp tục phát huy nhé!' },
    { emoji: '✅', text: 'Chính xác!', sub: 'Bạn làm rất tốt!' },
    { emoji: '🌟', text: 'Tuyệt!',     sub: 'Không có gì khó cả!' },
    { emoji: '👍', text: 'Giỏi lắm!', sub: 'Đúng rồi, đúng rồi!' },
  ]
  return pool[Math.floor(Math.random() * pool.length)]
}

// Điền đáp án vào chỗ trống □ để hiển thị câu hoàn chỉnh
function fillAnswer(question: string, answer: string): string {
  return question.replace('□', `【${answer}】`)
}

interface Props {
  topic: CurriculumTopic
  student: Student
  initialDifficulty: Difficulty
}

export default function PracticeClient({ topic, student, initialDifficulty }: Props) {
  const router = useRouter()
  const [feedbackVisible, setFeedbackVisible] = useState(false)
  const [choiceSelected, setChoiceSelected] = useState<string | null>(null)

  const {
    questions, currentIndex, isLoadingQuestions, starsEarned,
    consecutiveCorrect, sessionResult,
    initSession, setQuestions, setLoadingQuestions,
    submitAnswer, setExplanation, setLoadingExplanation,
    showExplanation, toggleExplanation, nextQuestion, finishSession, reset,
  } = usePracticeStore()

  // ── Load questions ──────────────────────────────────────
  const loadQuestions = useCallback(async () => {
    initSession(topic.id, topic.topic_name, student.id, initialDifficulty)
    setLoadingQuestions(true)
    try {
      const res = await fetch('/api/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topicId: topic.id, difficulty: initialDifficulty, count: TOTAL_QUESTIONS }),
      })
      const data = await res.json()
      if (data.questions) setQuestions(data.questions)
      else setLoadingQuestions(false)
    } catch {
      setLoadingQuestions(false)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadQuestions()
    return () => reset()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handle answer submission ────────────────────────────
  const handleAnswer = async (answer: string) => {
    const currentQ = questions[currentIndex]
    if (!currentQ || currentQ.answered) return

    submitAnswer(answer)
    setFeedbackVisible(true)
    setChoiceSelected(null)

    const isCorrect = answer.trim().toLowerCase() === currentQ.answer.trim().toLowerCase()

    // Save to DB (non-blocking)
    fetch('/api/save-answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: student.id, topicId: topic.id,
        questionGenerated: currentQ.question, studentAnswer: answer,
        correctAnswer: currentQ.answer, isCorrect,
        difficultyUsed: initialDifficulty,
      }),
    }).catch(console.error)
  }

  const handleMCChoice = (choice: string) => {
    setChoiceSelected(choice)
    handleAnswer(choice)
  }

  // ── Explanation ─────────────────────────────────────────
  const handleExplanation = async () => {
    const currentQ = questions[currentIndex]
    if (!currentQ) return
    if (currentQ.aiExplanation) { toggleExplanation(); return }

    setLoadingExplanation(true)
    toggleExplanation()
    try {
      const res = await fetch('/api/explain-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: currentQ.question,
          studentAnswer: currentQ.userAnswer ?? '',
          correctAnswer: currentQ.answer,
        }),
      })
      const data = await res.json()
      if (data.explanation) setExplanation(data.explanation)
    } catch {
      setLoadingExplanation(false)
    }
  }

  // ── Next / Finish ───────────────────────────────────────
  const handleNext = () => {
    setFeedbackVisible(false)
    const isLast = currentIndex === questions.length - 1
    if (isLast) finishSession()
    else nextQuestion()
  }

  useEffect(() => {
    if (sessionResult) {
      const p = new URLSearchParams({
        topicId:   sessionResult.topicId,
        topicName: sessionResult.topicName,
        total:     String(sessionResult.totalQuestions),
        correct:   String(sessionResult.correctCount),
        stars:     String(sessionResult.starsEarned),
        mastery:   sessionResult.newMasteryLevel,
        answers:   questions.map((q) => (q.isCorrect ? '1' : '0')).join(''),
      })
      router.push(`/result?${p.toString()}`)
    }
  }, [sessionResult]) // eslint-disable-line react-hooks/exhaustive-deps

  const currentQ   = questions[currentIndex]
  const isAnswered = currentQ?.answered ?? false
  const isCorrect  = currentQ?.isCorrect ?? false
  const isLast     = currentIndex === questions.length - 1
  const progress   = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0

  // ── Loading ─────────────────────────────────────────────
  if (isLoadingQuestions) {
    return (
      <div className="min-h-screen bg-[#FFF8F2] flex flex-col items-center justify-center gap-6">
        <div className="text-7xl animate-bounce">🧮</div>
        <div className="text-center">
          <p className="text-2xl font-black text-gray-800">AI đang soạn bài...</p>
          <p className="text-gray-500 mt-1">Đang sinh {TOTAL_QUESTIONS} câu hỏi đa dạng</p>
        </div>
        <div className="flex gap-1.5 mt-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="w-2.5 h-2.5 bg-orange-400 rounded-full animate-bounce"
                 style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </div>
      </div>
    )
  }

  const praise = currentQ ? getPraiseMessage(consecutiveCorrect) : { emoji: '🎉', text: 'Đúng rồi!', sub: '' }

  return (
    <div className="min-h-screen bg-[#FFF8F2] flex flex-col">

      {/* ── Top bar ────────────────────────────────── */}
      <div className="bg-white shadow-sm px-4 pt-12 pb-3 shrink-0">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          {/* Stop button */}
          <button
            onClick={() => router.push('/home')}
            className="border border-gray-300 rounded-xl px-3 py-1.5 text-sm font-semibold text-gray-600 active:opacity-70 bg-white"
          >
            ← Dừng
          </button>

          {/* Topic name */}
          <span className="font-bold text-sm text-gray-700 max-w-[150px] truncate">
            {topic.topic_name}
          </span>

          {/* Stars earned */}
          <div className="bg-yellow-100 rounded-xl px-3 py-1.5 flex items-center gap-1">
            <span className="text-sm">⭐</span>
            <span className="font-black text-sm text-yellow-800">{starsEarned}</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="max-w-lg mx-auto mt-3">
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-orange-500 rounded-full transition-all duration-500 progress-bar-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Câu {currentIndex + 1}/{questions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>
      </div>

      {/* ── Badges row ─────────────────────────────── */}
      <div className="max-w-lg mx-auto w-full px-4 mt-3 flex items-center gap-2">
        {/* Streak badge */}
        {consecutiveCorrect >= 2 && (
          <div className="bg-orange-100 rounded-2xl px-3 py-1.5 flex items-center gap-1.5 slide-up">
            <span className="text-base animate-flame">🔥</span>
            <span className="text-orange-700 font-black text-xs">
              {consecutiveCorrect} đúng liên tiếp!
            </span>
            {consecutiveCorrect >= 5 && <span className="text-sm">🏆</span>}
          </div>
        )}
        {/* Difficulty badge */}
        <div className={`rounded-2xl px-3 py-1.5 flex items-center gap-1.5 ${
          initialDifficulty === 'hard' ? 'bg-red-100' : 'bg-blue-100'
        }`}>
          <span className="text-xs">{initialDifficulty === 'hard' ? '🔥' : '⚡'}</span>
          <span className={`font-bold text-xs ${
            initialDifficulty === 'hard' ? 'text-red-700' : 'text-blue-700'
          }`}>
            {initialDifficulty === 'hard' ? 'Nâng cao' : 'Cơ bản'}
          </span>
        </div>
      </div>

      {/* ── Question card ───────────────────────────── */}
      <div className="flex-1 px-4 flex flex-col max-w-lg mx-auto w-full">
        {currentQ && (
          <div className={`bg-white rounded-[2rem] shadow-lg mx-0 my-3 p-6 flex flex-col justify-center items-center text-center transition-all ${
            isAnswered
              ? isCorrect
                ? 'ring-4 ring-green-300'
                : 'ring-4 ring-red-300'
              : ''
          }`}>
            {/* Category chip */}
            <div className="bg-orange-50 rounded-full px-3 py-1 mb-4">
              <span className="text-xs font-bold text-orange-600">{topic.topic_name}</span>
            </div>

            <QuestionDisplay
              question={currentQ.question}
              hint={currentQ.hint}
              questionType={currentQ.question_type}
            />
          </div>
        )}

        {/* ── Input area (only when not answered) ──── */}
        {currentQ && !isAnswered && (
          <div className="shrink-0 pb-4">
            {currentQ.question_type === 'fill_blank' ? (
              <NumberKeypad onSubmit={handleAnswer} disabled={isAnswered} />
            ) : (
              <div className="grid grid-cols-2 gap-3 pb-4">
                {(currentQ.choices ?? []).map((choice, i) => {
                  const colors = [
                    'bg-blue-500   hover:bg-blue-400',
                    'bg-purple-500 hover:bg-purple-400',
                    'bg-green-500  hover:bg-green-400',
                    'bg-orange-500 hover:bg-orange-400',
                  ]
                  return (
                    <button
                      key={i}
                      onClick={() => handleMCChoice(choice)}
                      disabled={isAnswered}
                      className={`
                        ${colors[i]} text-white font-black rounded-3xl
                        py-5 text-lg text-center leading-tight
                        transition-all active:scale-90 shadow-md
                        disabled:opacity-50
                      `}
                      style={{ minHeight: '72px' }}
                    >
                      {choice}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Spacer so content doesn't hide behind feedback panel */}
        {isAnswered && feedbackVisible && <div className="h-40 shrink-0" />}
      </div>

      {/* ── Feedback panel — fixed bottom, slides up ── */}
      {currentQ && isAnswered && feedbackVisible && (
        <div className="fixed bottom-0 left-0 right-0 z-50 slide-up-panel">
          <div
            className={`px-4 pt-4 pb-8 ${isCorrect ? 'bg-green-500' : 'bg-red-500'}`}
            style={{ borderRadius: '24px 24px 0 0' }}
          >
            {isCorrect ? (
              <div className="flex items-center justify-between max-w-lg mx-auto">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">✅</span>
                  <div>
                    <p className="text-white font-black text-lg">{praise.text}</p>
                    <p className="text-green-100 text-sm">Sao đã kiếm: ⭐+{starsEarned}</p>
                  </div>
                </div>
                <button
                  onClick={handleNext}
                  className="bg-white text-green-600 font-black px-5 py-3 rounded-2xl text-sm active:opacity-80 transition-all"
                >
                  {isLast ? 'Kết quả 🏁' : 'Tiếp →'}
                </button>
              </div>
            ) : (
              <div className="max-w-lg mx-auto space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">❌</span>
                    <div>
                      <p className="text-white font-black text-lg">Sai rồi!</p>
                      <p className="text-red-100 text-sm">
                        Đáp án đúng:{' '}
                        <span className="text-white font-black">{currentQ.answer}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleNext}
                    className="bg-white text-red-500 font-black px-5 py-3 rounded-2xl text-sm active:opacity-80 transition-all shrink-0"
                  >
                    {isLast ? 'Kết quả 🏁' : 'Tiếp →'}
                  </button>
                </div>

                {currentQ.knowledge && (
                  <div className="bg-white/20 rounded-2xl px-3 py-2 flex items-center gap-2">
                    <span>📚</span>
                    <p className="text-white text-sm font-semibold">{currentQ.knowledge}</p>
                  </div>
                )}

                <button
                  onClick={handleExplanation}
                  className="w-full bg-white/20 border border-white/30 text-white font-bold py-2.5 rounded-2xl text-sm active:bg-white/30 transition-all"
                >
                  🤔 Xem giải thích AI
                </button>

                {showExplanation && (
                  <div className="bg-white/10 rounded-2xl p-3">
                    {usePracticeStore.getState().isLoadingExplanation ? (
                      <p className="text-white/70 text-sm text-center animate-pulse">
                        Đang giải thích...
                      </p>
                    ) : (
                      <p className="text-white text-sm leading-relaxed">
                        {currentQ.aiExplanation}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Star animation on correct */}
      {isCorrect && isAnswered && <StarAnimation />}
    </div>
  )
}
