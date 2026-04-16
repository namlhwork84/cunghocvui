'use client'

import { useState, useRef, useEffect } from 'react'
import type { PracticeQuestion } from '@/lib/types'

interface Props {
  question: PracticeQuestion
  onAnswer: (answer: string) => void
}

export default function QuestionCard({ question, onAnswer }: Props) {
  const [inputValue, setInputValue] = useState('')
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // Focus vào ô nhập khi câu hỏi mới xuất hiện
    if (question.question_type === 'fill_blank') {
      inputRef.current?.focus()
    }
    setInputValue('')
    setSelectedChoice(null)
  }, [question.question])

  const handleSubmitFillBlank = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputValue.trim()) {
      onAnswer(inputValue.trim())
    }
  }

  const handleSelectChoice = (choice: string) => {
    setSelectedChoice(choice)
    // Submit ngay khi chọn
    onAnswer(choice)
  }

  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden h-full flex flex-col">
      {/* Question area — chiếm 40% */}
      <div className="bg-primary-50 px-6 py-8 flex-1 flex items-center justify-center">
        <p className="text-xl font-bold text-gray-800 text-center leading-relaxed" style={{ fontSize: '22px' }}>
          {question.question}
        </p>
      </div>

      {/* Hint */}
      {question.hint && (
        <div className="px-6 py-3 bg-yellow-50 border-t border-yellow-100">
          <p className="text-sm text-yellow-700">
            💡 Gợi ý: {question.hint}
          </p>
        </div>
      )}

      {/* Answer area */}
      <div className="px-6 py-6">
        {question.question_type === 'fill_blank' ? (
          <form onSubmit={handleSubmitFillBlank} className="space-y-4">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Nhập đáp án..."
              className="w-full border-2 border-primary-200 rounded-2xl px-5 py-4 text-2xl font-bold text-center text-gray-800 focus:outline-none focus:border-primary-500 transition-colors"
              style={{ fontSize: '24px' }}
              autoComplete="off"
              inputMode="decimal"
            />
            <button
              type="submit"
              disabled={!inputValue.trim()}
              className="w-full bg-primary-800 hover:bg-primary-700 disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl text-lg transition-colors"
            >
              Kiểm tra ✓
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {(question.choices ?? []).map((choice, i) => (
              <button
                key={i}
                onClick={() => handleSelectChoice(choice)}
                className={`py-4 px-3 rounded-2xl border-2 font-bold text-center transition-all active:scale-95 ${
                  selectedChoice === choice
                    ? 'bg-primary-800 border-primary-800 text-white'
                    : 'bg-white border-gray-200 text-gray-800 hover:border-primary-300 hover:bg-primary-50'
                }`}
                style={{ fontSize: '18px', minHeight: '64px' }}
              >
                {choice}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
