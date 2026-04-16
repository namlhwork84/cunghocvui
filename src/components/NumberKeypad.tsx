'use client'

import { useState, useEffect } from 'react'

interface Props {
  onSubmit: (value: string) => void
  disabled?: boolean
  onInputChange?: (value: string) => void
}

const ROWS = [
  ['7', '8', '9'],
  ['4', '5', '6'],
  ['1', '2', '3'],
  ['/', '0', '⌫'],
]

export default function NumberKeypad({ onSubmit, disabled, onInputChange }: Props) {
  const [input, setInput] = useState('')

  useEffect(() => {
    setInput('')
  }, [disabled])

  const handleKey = (key: string) => {
    if (disabled) return

    if (key === '⌫') {
      const next = input.slice(0, -1)
      setInput(next)
      onInputChange?.(next)
      return
    }

    if (input.length >= 12) return
    const next = input + key
    setInput(next)
    onInputChange?.(next)
  }

  const handleSubmit = () => {
    if (!input.trim() || disabled) return
    onSubmit(input.trim())
    setInput('')
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (disabled) return
      if (e.key === 'Enter') { handleSubmit(); return }
      if (e.key === 'Backspace') { handleKey('⌫'); return }
      if (/^[0-9/]$/.test(e.key)) { handleKey(e.key) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [input, disabled]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="w-full px-4 pb-4 space-y-2.5">
      {/* Display */}
      <div className="bg-white rounded-2xl h-14 flex items-center justify-center border-2 border-orange-200 shadow-sm">
        {input ? (
          <span className="text-3xl font-black text-gray-800 tracking-wider">
            {input}
          </span>
        ) : (
          <span className="text-base text-gray-400 font-medium">Nhập đáp án...</span>
        )}
      </div>

      {/* Keypad grid */}
      <div className="grid grid-cols-3 gap-2">
        {ROWS.map((row, ri) =>
          row.map((key) => (
            <button
              key={`${ri}-${key}`}
              onClick={() => handleKey(key)}
              disabled={disabled}
              className={`
                h-14 rounded-2xl text-2xl font-bold transition-all duration-100
                active:scale-90 disabled:opacity-40 select-none shadow-sm
                ${key === '⌫'
                  ? 'bg-red-50 text-red-400 border border-red-100 text-xl'
                  : key === '/'
                  ? 'bg-blue-50 text-blue-600 border border-blue-100'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 active:bg-gray-100'
                }
              `}
            >
              {key}
            </button>
          ))
        )}
      </div>

      {/* Submit button */}
      <button
        onClick={handleSubmit}
        disabled={disabled || !input.trim()}
        className="
          w-full h-14 rounded-2xl font-black text-lg tracking-wide
          text-white
          disabled:opacity-40 disabled:cursor-not-allowed
          transition-all active:scale-95
          flex items-center justify-center gap-2
        "
        style={{ background: input.trim() ? 'linear-gradient(135deg,#E65100,#FF8F00)' : '#D1D5DB' }}
      >
        <span>Kiểm tra</span>
        <span className="text-xl">✓</span>
      </button>
    </div>
  )
}
