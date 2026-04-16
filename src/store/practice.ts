'use client'

import { create } from 'zustand'
import type { PracticeQuestion, Difficulty, SessionResult } from '@/lib/types'

interface PracticeState {
  // Thông tin session
  topicId: string | null
  topicName: string
  studentId: string | null
  difficulty: Difficulty

  // Câu hỏi
  questions: PracticeQuestion[]
  currentIndex: number
  isLoadingQuestions: boolean

  // Trạng thái UI
  showExplanation: boolean
  isLoadingExplanation: boolean
  consecutiveCorrect: number    // Đếm chuỗi đúng liên tiếp
  starsEarned: number

  // Kết quả session
  sessionResult: SessionResult | null

  // Actions
  initSession: (topicId: string, topicName: string, studentId: string, difficulty: Difficulty) => void
  setQuestions: (questions: PracticeQuestion[]) => void
  setLoadingQuestions: (loading: boolean) => void
  submitAnswer: (answer: string) => void
  setExplanation: (explanation: string) => void
  setLoadingExplanation: (loading: boolean) => void
  toggleExplanation: () => void
  nextQuestion: () => void
  finishSession: () => void
  reset: () => void
}

const initialState = {
  topicId: null,
  topicName: '',
  studentId: null,
  difficulty: 'easy' as Difficulty,
  questions: [],
  currentIndex: 0,
  isLoadingQuestions: true,
  showExplanation: false,
  isLoadingExplanation: false,
  consecutiveCorrect: 0,
  starsEarned: 0,
  sessionResult: null,
}

export const usePracticeStore = create<PracticeState>((set, get) => ({
  ...initialState,

  initSession: (topicId, topicName, studentId, difficulty) => {
    set({ ...initialState, topicId, topicName, studentId, difficulty })
  },

  setQuestions: (questions) => {
    set({
      questions: questions.map((q) => ({ ...q, answered: false })),
      isLoadingQuestions: false,
    })
  },

  setLoadingQuestions: (loading) => set({ isLoadingQuestions: loading }),

  submitAnswer: (answer) => {
    const { questions, currentIndex } = get()
    const current = questions[currentIndex]
    if (!current || current.answered) return

    const isCorrect =
      answer.trim().toLowerCase() === current.answer.trim().toLowerCase()

    const consecutiveCorrect = isCorrect ? get().consecutiveCorrect + 1 : 0

    // Tính sao: 1 câu đúng = 1 sao, 5 liên tiếp = bonus 3
    let starsEarned = get().starsEarned
    if (isCorrect) {
      starsEarned += 1
      if (consecutiveCorrect === 5) {
        starsEarned += 3 // Bonus!
      }
    }

    const updatedQuestions = questions.map((q, i) =>
      i === currentIndex
        ? { ...q, userAnswer: answer, isCorrect, answered: true }
        : q
    )

    set({
      questions: updatedQuestions,
      consecutiveCorrect,
      starsEarned,
      showExplanation: false,
    })
  },

  setExplanation: (explanation) => {
    const { questions, currentIndex } = get()
    const updatedQuestions = questions.map((q, i) =>
      i === currentIndex ? { ...q, aiExplanation: explanation } : q
    )
    set({ questions: updatedQuestions, isLoadingExplanation: false })
  },

  setLoadingExplanation: (loading) => set({ isLoadingExplanation: loading }),

  toggleExplanation: () => set((s) => ({ showExplanation: !s.showExplanation })),

  nextQuestion: () => {
    const { currentIndex, questions } = get()
    if (currentIndex < questions.length - 1) {
      set({ currentIndex: currentIndex + 1, showExplanation: false })
    }
  },

  finishSession: () => {
    const { questions, topicId, topicName, starsEarned } = get()
    const correctCount = questions.filter((q) => q.isCorrect).length
    const totalAnswered = questions.filter((q) => q.answered).length
    const accuracy = totalAnswered > 0 ? correctCount / totalAnswered : 0

    // Đồng bộ với logic save-answer: ≥5 câu + ≥80% → mastered
    let newMasteryLevel: 'not_started' | 'learning' | 'mastered' = 'learning'
    if (accuracy >= 0.8 && totalAnswered >= 5) newMasteryLevel = 'mastered'

    set({
      sessionResult: {
        topicId: topicId!,
        topicName,
        totalQuestions: totalAnswered,
        correctCount,
        starsEarned,
        newMasteryLevel,
      },
    })
  },

  reset: () => set(initialState),
}))
