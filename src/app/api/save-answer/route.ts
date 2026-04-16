import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import type { Difficulty } from '@/lib/types'

export async function POST(req: NextRequest) {
  try {
    const supabase = createServerSupabaseClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const {
      studentId,
      topicId,
      questionGenerated,
      studentAnswer,
      correctAnswer,
      isCorrect,
      difficultyUsed,
    } = body as {
      studentId: string
      topicId: string
      questionGenerated: string
      studentAnswer: string
      correctAnswer: string
      isCorrect: boolean
      difficultyUsed: Difficulty
    }

    // Lưu exercise_session — log TRƯỚC khi render kết quả
    const { data: session, error: sessionError } = await supabase
      .from('exercise_sessions')
      .insert({
        student_id: studentId,
        topic_id: topicId,
        question_generated: questionGenerated,
        student_answer: studentAnswer,
        correct_answer: correctAnswer,
        is_correct: isCorrect,
        difficulty_used: difficultyUsed,
      })
      .select('id')
      .single()

    if (sessionError) {
      console.error('Save session error:', sessionError)
      return NextResponse.json({ error: 'Failed to save session' }, { status: 500 })
    }

    // Cập nhật student_topic_progress
    const { data: existing } = await supabase
      .from('student_topic_progress')
      .select('*')
      .eq('student_id', studentId)
      .eq('topic_id', topicId)
      .single()

    const attempts = (existing?.attempts ?? 0) + 1
    const correct = (existing?.correct ?? 0) + (isCorrect ? 1 : 0)
    const accuracyRate = correct / attempts

    // ── Tính mastery_level ──────────────────────────────────────
    // Quy tắc sư phạm:
    //   ≥ 1 câu bất kỳ         → "Đang học"  (đã bắt đầu chủ đề)
    //   ≥ 5 câu + accuracy ≥ 80% → "Thành thục" (hoàn thành tốt 1 session)
    //   Nếu accuracy < 40% sau ≥ 5 câu → reset về "Đang học" (cần ôn lại)
    let masteryLevel = existing?.mastery_level ?? 'not_started'

    if (masteryLevel === 'not_started') {
      masteryLevel = 'learning'   // Bất kỳ câu nào cũng đánh dấu "đã bắt đầu"
    }
    if (accuracyRate >= 0.8 && attempts >= 5) {
      masteryLevel = 'mastered'   // 1 session ≥ 5 câu đúng ≥ 80% → thành thục
    }
    if (masteryLevel === 'mastered' && accuracyRate < 0.4 && attempts >= 5) {
      masteryLevel = 'learning'   // Làm nhiều mà sai nhiều → cần học lại
    }

    // ── Tính difficulty tiếp theo (adaptive) ───────────────────
    let currentDifficulty = existing?.current_difficulty ?? 'easy'
    if (difficultyUsed === 'easy' && accuracyRate >= 0.8 && attempts >= 5) {
      currentDifficulty = 'hard'   // Làm tốt → nâng độ khó
    } else if (difficultyUsed === 'hard' && accuracyRate < 0.5 && attempts >= 3) {
      currentDifficulty = 'easy'   // Khó quá → hạ độ khó
    }

    await supabase
      .from('student_topic_progress')
      .upsert({
        student_id: studentId,
        topic_id: topicId,
        attempts,
        correct,
        accuracy_rate: accuracyRate,
        mastery_level: masteryLevel,
        current_difficulty: currentDifficulty,
        last_practiced_at: new Date().toISOString(),
      })

    // Cộng sao nếu đúng
    if (isCorrect) {
      await supabase.rpc('increment_stars', { student_id_param: studentId, amount: 1 })
    }

    return NextResponse.json({
      sessionId: session.id,
      masteryLevel,
      nextDifficulty: currentDifficulty,
    })
  } catch (error) {
    console.error('Save answer error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
