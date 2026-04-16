/**
 * POST /api/fix-mastery
 * Sửa dữ liệu cũ: cập nhật mastery_level cho tất cả bản ghi
 * theo đúng quy tắc mới (≥1 câu → learning, ≥5 câu + ≥80% → mastered)
 * Chỉ cần gọi 1 lần sau khi deploy.
 */
import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-admin'

export async function POST() {
  try {
    const supabase = createAdminClient()

    // Lấy toàn bộ progress records
    const { data: allProgress, error } = await supabase
      .from('student_topic_progress')
      .select('*')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const records = allProgress ?? []
    let fixed = 0

    for (const p of records) {
      const accuracy = p.accuracy_rate ?? 0
      const attempts = p.attempts ?? 0

      let newMastery = p.mastery_level

      // Quy tắc mới
      if (attempts >= 1 && newMastery === 'not_started') {
        newMastery = 'learning'
      }
      if (attempts >= 5 && accuracy >= 0.8) {
        newMastery = 'mastered'
      }

      // Chỉ update nếu thay đổi
      if (newMastery !== p.mastery_level) {
        await supabase
          .from('student_topic_progress')
          .update({ mastery_level: newMastery })
          .eq('id', p.id)
        fixed++
      }
    }

    return NextResponse.json({
      success: true,
      total: records.length,
      fixed,
      message: `Đã sửa ${fixed}/${records.length} bản ghi`,
    })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
