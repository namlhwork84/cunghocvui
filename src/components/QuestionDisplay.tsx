'use client'

import React from 'react'

interface Props {
  question: string
  hint?: string | null
  questionType?: 'fill_blank' | 'multiple_choice'
}

/**
 * Render câu hỏi với visual formatting:
 * - □ → ô trống nổi bật (chỉ cho fill_blank)
 * - ○ → ô điền dấu so sánh
 * - Dòng ngắn → chữ to hơn (biểu thức)
 * - Dòng dài → chữ vừa (bài toán có lời văn)
 */
export default function QuestionDisplay({ question, hint, questionType }: Props) {
  const isMultipleChoice = questionType === 'multiple_choice'
  const isWordProblem    = question.length > 80
  const hasBlankBox      = question.includes('□') && !isMultipleChoice
  const hasCompare       = question.includes('○')
  const isExpression     = question.length < 60 && !question.includes('?') && !question.includes('xe') && !isWordProblem

  const fontSize = isWordProblem
    ? 'text-base leading-relaxed'
    : isExpression || hasBlankBox || hasCompare
    ? 'text-2xl leading-snug font-black'
    : 'text-xl leading-relaxed font-bold'

  // Render □ và ○ nổi bật — chỉ khi là fill_blank
  const renderText = (text: string) => {
    if (isMultipleChoice) {
      // Multiple choice: hiển thị text thuần, không transform ký tự
      return <span>{text}</span>
    }

    const parts = text.split(/(□|○)/)
    return parts.map((part, i) => {
      if (part === '□') {
        return (
          <span
            key={i}
            className="inline-flex items-center justify-center
                       w-12 h-12 mx-1 rounded-2xl
                       border-3 border-dashed border-blue-400
                       bg-blue-50 text-blue-300
                       text-lg font-black align-middle"
            style={{ borderWidth: '2.5px' }}
          >
            ?
          </span>
        )
      }
      if (part === '○') {
        return (
          <span
            key={i}
            className="inline-flex items-center justify-center
                       w-12 h-12 mx-1 rounded-full
                       border-3 border-dashed border-purple-400
                       bg-purple-50 text-purple-300
                       text-lg font-black align-middle"
            style={{ borderWidth: '2.5px' }}
          >
            ?
          </span>
        )
      }
      return <span key={i}>{part}</span>
    })
  }

  // Tag hiển thị dạng câu
  const getTag = () => {
    if (isMultipleChoice)  return { label: 'Chọn đáp án', bg: 'bg-indigo-100 text-indigo-600' }
    if (hasBlankBox && /\d,\s*\d/.test(question))
                           return { label: 'Quy luật',    bg: 'bg-green-100  text-green-700'  }
    if (hasBlankBox)       return { label: 'Điền số',     bg: 'bg-blue-100   text-blue-600'   }
    if (hasCompare)        return { label: 'So sánh',     bg: 'bg-purple-100 text-purple-600' }
    if (isWordProblem)     return { label: 'Bài toán',    bg: 'bg-orange-100 text-orange-600' }
    return null
  }

  const tag = getTag()

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      {/* Question type tag */}
      {tag && (
        <span className={`text-xs font-bold px-3 py-1 rounded-full ${tag.bg}`}>
          {tag.label}
        </span>
      )}

      {/* Question text */}
      <p className={`text-center text-gray-800 w-full ${fontSize}`}>
        {renderText(question)}
      </p>

      {/* Hint — hiện sau 5 giây */}
      {hint && <HintReveal hint={hint} />}
    </div>
  )
}

function HintReveal({ hint }: { hint: string }) {
  const [visible, setVisible] = React.useState(false)

  React.useEffect(() => {
    setVisible(false)
    const t = setTimeout(() => setVisible(true), 5000)
    return () => clearTimeout(t)
  }, [hint])

  if (!visible) return null

  return (
    <div className="w-full bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5 flex items-start gap-2">
      <span className="text-base shrink-0">💡</span>
      <p className="text-sm text-amber-700 font-medium">{hint}</p>
    </div>
  )
}
