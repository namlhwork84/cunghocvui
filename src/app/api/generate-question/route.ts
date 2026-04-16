import { NextRequest, NextResponse } from 'next/server'
import { generateQuestionBatch } from '@/lib/claude'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import type { Difficulty } from '@/lib/types'

export async function POST(req: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()

    // Kiểm tra auth
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { topicId, difficulty = 'easy', count = 5 } = body as {
      topicId: string
      difficulty: Difficulty
      count: number
    }

    if (!topicId) {
      return NextResponse.json({ error: 'topicId is required' }, { status: 400 })
    }

    // Lấy prompt template từ DB
    const { data: topic, error: topicError } = await supabase
      .from('curriculum_topics')
      .select('ai_prompt_template, topic_name')
      .eq('id', topicId)
      .single()

    if (topicError || !topic) {
      return NextResponse.json({ error: 'Topic not found' }, { status: 404 })
    }

    // Kiểm tra API key trước khi gọi
    if (!process.env.ANTHROPIC_API_KEY) {
      console.error('[generate-question] ANTHROPIC_API_KEY chưa được cấu hình!')
      return NextResponse.json(
        { error: 'ANTHROPIC_API_KEY chưa được cấu hình trong .env.local' },
        { status: 500 }
      )
    }

    // Sinh câu hỏi từ Claude API
    const questions = await generateQuestionBatch(
      topic.ai_prompt_template,
      difficulty,
      Math.min(count, 10) // Tối đa 10 câu/lần
    )

    return NextResponse.json({ questions, topicName: topic.topic_name })
  } catch (error) {
    console.error('[generate-question] Lỗi:', error)
    return NextResponse.json(
      { error: 'Failed to generate questions', detail: String(error) },
      { status: 500 }
    )
  }
}
