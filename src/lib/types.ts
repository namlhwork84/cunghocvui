// ============================================================
// TOÁN VUI 4 — Type Definitions
// ============================================================

export type SkillType =
  | 'so_hoc'
  | 'phan_so'
  | 'hinh_hoc'
  | 'do_luong'
  | 'toan_do'
  | 'bieu_thuc'
  | 'thong_ke'

export type MasteryLevel = 'not_started' | 'learning' | 'mastered'
export type Difficulty = 'easy' | 'hard'
export type QuestionType = 'fill_blank' | 'multiple_choice'

export interface CurriculumTopic {
  id: string
  subject: string
  grade: number
  series: string
  semester: number
  part_code: string
  part_name: string
  topic_code: string
  topic_name: string
  skill_type: SkillType
  week_suggestion: number | null
  sort_order: number
  ai_prompt_template: string
  difficulty_levels: Record<string, unknown>
  created_at: string
}

export interface Student {
  id: string
  parent_id: string | null
  name: string
  grade: number
  series: string
  total_stars: number
  created_at: string
}

export interface StudentTopicProgress {
  id: string
  student_id: string
  topic_id: string
  attempts: number
  correct: number
  accuracy_rate: number
  mastery_level: MasteryLevel
  current_difficulty: Difficulty
  last_practiced_at: string | null
}

export interface ExerciseSession {
  id: string
  student_id: string
  topic_id: string
  question_generated: string
  student_answer: string | null
  correct_answer: string
  is_correct: boolean | null
  ai_explanation: string | null
  difficulty_used: Difficulty
  created_at: string
}

// AI Response từ Claude API
export interface GeneratedQuestion {
  question: string
  answer: string
  question_type: QuestionType
  choices: string[] | null
  hint: string
  knowledge?: string   // Công thức / kiến thức cần nhớ (≤ 12 từ), ví dụ: "Diện tích HCN = dài × rộng"
}

// Trạng thái một câu hỏi trong session luyện tập
export interface PracticeQuestion extends GeneratedQuestion {
  sessionId?: string       // ID của exercise_session sau khi lưu DB
  userAnswer?: string      // Đáp án bé nhập
  isCorrect?: boolean      // Kết quả chấm
  aiExplanation?: string   // Giải thích khi sai
  answered: boolean
}

// Kết quả một buổi luyện
export interface SessionResult {
  topicId: string
  topicName: string
  totalQuestions: number
  correctCount: number
  starsEarned: number
  newMasteryLevel: MasteryLevel
}

// Dữ liệu cho trang phụ huynh
export interface ParentDashboard {
  student: Student
  totalAttempts: number
  overallAccuracy: number
  topicProgress: (StudentTopicProgress & { topic: CurriculumTopic })[]
  weakestTopics: (StudentTopicProgress & { topic: CurriculumTopic })[]
}
