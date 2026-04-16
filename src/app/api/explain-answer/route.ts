import { NextRequest, NextResponse } from 'next/server'
import { generateExplanation } from '@/lib/claude'
import { createServerSupabaseClient } from '@/lib/supabase-server'

export async function POST(req: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()

    // Kiểm tra auth
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { sessionId, question, studentAnswer, correctAnswer } = body as {
      sessionId: string
      question: string
      studentAnswer: string
      correctAnswer: string
    }

    if (!question || !studentAnswer || !correctAnswer) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Kiểm tra cache: nếu session đã có explanation thì trả về luôn
    if (sessionId) {
      const { data: existing } = await supabase
        .from('exercise_sessions')
        .select('ai_explanation')
        .eq('id', sessionId)
        .single()

      if (existing?.ai_explanation) {
        return NextResponse.json({ explanation: existing.ai_explanation })
      }
    }

    // Gọi Claude API sinh giải thích
    const explanation = await generateExplanation(question, studentAnswer, correctAnswer)

    // Cache vào DB
    if (sessionId) {
      await supabase
        .from('exercise_sessions')
        .update({ ai_explanation: explanation })
        .eq('id', sessionId)
    }

    return NextResponse.json({ explanation })
  } catch (error) {
    console.error('Explain answer error:', error)
    return NextResponse.json(
      { error: 'Failed to generate explanation' },
      { status: 500 }
    )
  }
}
