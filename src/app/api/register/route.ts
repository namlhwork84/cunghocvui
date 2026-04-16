import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase-admin'

export async function POST(req: NextRequest) {
  try {
    const { userId, childName } = await req.json()

    if (!userId || !childName) {
      return NextResponse.json({ error: 'Missing userId or childName' }, { status: 400 })
    }

    // Dùng admin client (service role) để bypass RLS
    // Cần thiết vì lúc signUp chưa có session (email chưa confirmed)
    const adminClient = createAdminClient()

    const { error } = await adminClient.from('students').insert({
      id: userId,
      parent_id: userId,
      name: childName.trim(),
      grade: 4,
      series: 'canh_dieu',
      total_stars: 0,
    })

    if (error) {
      // Nếu bé đã tồn tại (duplicate), không phải lỗi thật
      if (error.code === '23505') {
        return NextResponse.json({ success: true })
      }
      console.error('Insert student error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Register API error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
