import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import PracticeClient from './PracticeClient'

interface Props {
  params: { topicId: string }
}

export default async function PracticePage({ params }: Props) {
  const supabase = createServerSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Lấy thông tin topic
  const { data: topic } = await supabase
    .from('curriculum_topics')
    .select('*')
    .eq('id', params.topicId)
    .single()

  if (!topic) redirect('/home')

  // Lấy thông tin bé
  const { data: student } = await supabase
    .from('students')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!student) redirect('/register')

  // Lấy progress hiện tại của topic này
  const { data: progress } = await supabase
    .from('student_topic_progress')
    .select('*')
    .eq('student_id', student.id)
    .eq('topic_id', topic.id)
    .single()

  const initialDifficulty = progress?.current_difficulty ?? 'easy'

  return (
    <PracticeClient
      topic={topic}
      student={student}
      initialDifficulty={initialDifficulty}
    />
  )
}
