import Anthropic from '@anthropic-ai/sdk'
import type { GeneratedQuestion, Difficulty } from './types'

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
})

const SYSTEM_PROMPT = `Bạn là trợ lý sinh bài tập Toán lớp 4 Việt Nam, bộ sách Cánh Diều.
Trả về JSON ARRAY duy nhất, KHÔNG có text giải thích, KHÔNG có markdown backticks.

Schema mỗi phần tử:
{ "question": string, "answer": string, "question_type": "fill_blank|multiple_choice", "choices": array|null, "hint": string, "knowledge": string }

══════════════════════════════════════
LUẬT BẮT BUỘC — ĐỌC KỸ TRƯỚC KHI SINH:
══════════════════════════════════════

【LUẬT 1 — HINT】
Hint là gợi ý TƯ DUY ngắn (≤ 8 từ), TUYỆT ĐỐI KHÔNG tiết lộ kết quả hoặc phép tính cụ thể.
✅ "Nhớ: 1 tấn = 10 tạ"  |  "Quy đồng mẫu số trước"  |  "Chu vi = 4 × cạnh"
❌ "Đổi 4 tấn = 40 tạ, tổng = 75 tạ"  ← đây là lời giải, KHÔNG ĐƯỢC DÙNG

【LUẬT 2 — KNOWLEDGE】
"knowledge" là công thức / quy tắc NGẮN NHẤT có thể (≤ 12 từ), dùng để GHI NHỚ sau khi làm.
Đây là kiến thức nền, KHÔNG phải lời giải câu cụ thể này.
✅ "Diện tích HCN = dài × rộng"  |  "1 m² = 100 dm²"  |  "Tổng-hiệu chia 2 = số lớn"
❌ "5 × 100 = 500"  ← đây là đáp án, KHÔNG ĐƯỢC DÙNG

【LUẬT 3 — fill_blank】
- Dùng ký tự □ làm chỗ trống DUY NHẤT (CHỈ 1 □ trong mỗi câu)
- Ví dụ tốt: "3 × □ = 21", "□ + 45 = 100", "4, 8, □, 16, 20"
- "answer" = giá trị số duy nhất điền vào □
- "choices" = null

【LUẬT 4 — multiple_choice】
- KHÔNG dùng □ trong question
- Câu hỏi hỏi đúng 1 điều: kết quả hoặc lựa chọn đơn giản
- choices: 4 giá trị ngắn gọn (số hoặc đơn vị đo), answer khớp 1 trong 4

【LUẬT 5 — ĐA DẠNG】
- KHÔNG lặp cùng dạng liên tiếp, số liệu HOÀN TOÀN KHÁC NHAU
- Xen kẽ: biểu thức □, quy luật số, bài toán ngắn, so sánh/chọn đáp án`

/**
 * Sinh toàn bộ N câu hỏi trong 1 lần gọi API duy nhất
 * → Claude đảm bảo đa dạng trong cùng 1 response
 */
export async function generateQuestionBatch(
  promptTemplate: string,
  difficulty: Difficulty,
  count: number = 10
): Promise<GeneratedQuestion[]> {
  const diffLabel = difficulty === 'easy' ? 'dễ' : 'khó'

  // Tạo phân bố dạng câu: xen kẽ fill_blank và multiple_choice
  const types = Array.from({ length: count }, (_, i) =>
    i % 2 === 0 ? 'fill_blank' : 'multiple_choice'
  )
  const typeList = types.join(', ')

  const userPrompt = `${promptTemplate
    .replace(/{difficulty}/g, diffLabel)
    .replace(/{question_type}/g, 'hỗn hợp')}

Sinh đúng ${count} câu theo thứ tự dạng: [${typeList}]

Nhắc lại luật bắt buộc:
- fill_blank: dùng □ một lần duy nhất, choices = null
- multiple_choice: KHÔNG dùng □, choices là 4 giá trị đơn giản, câu hỏi hỏi 1 điều
- Hint ≤ 8 từ, KHÔNG tiết lộ phép tính hay kết quả
- Số liệu mỗi câu HOÀN TOÀN khác nhau
- Trả về JSON array đúng ${count} phần tử.`

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [{ role: 'user', content: userPrompt }],
    })

    const content = response.content[0]
    if (content.type !== 'text') throw new Error('Unexpected response type')

    const raw = content.text.trim()

    // Tìm JSON array trong response (đề phòng Claude thêm text thừa)
    const jsonMatch = raw.match(/\[[\s\S]*\]/)
    if (!jsonMatch) throw new Error(`No JSON array found in: ${raw.substring(0, 200)}`)

    const parsed: GeneratedQuestion[] = JSON.parse(jsonMatch[0])

    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('Response is not a valid array')
    }

    // Validate và filter câu hợp lệ
    const valid = parsed.filter((q) => {
      if (!q.question || !q.answer || !q.question_type) return false
      if (q.question_type === 'multiple_choice') {
        if (!q.choices || q.choices.length !== 4) return false
        // Multiple choice không được dùng □ (gây nhầm với fill_blank)
        if (q.question.includes('□')) return false
      }
      if (q.question_type === 'fill_blank') {
        // fill_blank chỉ được có tối đa 1 ô □
        const boxCount = (q.question.match(/□/g) || []).length
        if (boxCount > 1) return false
      }
      return true
    })

    if (valid.length === 0) throw new Error('No valid questions in response')

    // Đảm bảo đủ số lượng bằng cách lặp lại nếu thiếu
    const result: GeneratedQuestion[] = []
    for (let i = 0; i < count; i++) {
      result.push(valid[i % valid.length])
    }

    console.log(`[Claude] Sinh thành công ${valid.length}/${count} câu cho topic (difficulty: ${diffLabel})`)
    return result

  } catch (err) {
    console.error('[Claude] Lỗi sinh batch, dùng fallback:', err instanceof Error ? err.message : err)
    return Array.from({ length: count }, (_, i) => getFallbackQuestion(difficulty, i))
  }
}

/**
 * Sinh giải thích khi bé trả lời sai
 */
export async function generateExplanation(
  question: string,
  studentAnswer: string,
  correctAnswer: string
): Promise<string> {
  const prompt = `Bé vừa trả lời câu hỏi: "${question}"
Bé trả lời: "${studentAnswer}"
Đáp án đúng là: "${correctAnswer}"

Hãy giải thích cho bé lớp 4 hiểu tại sao sai, bằng ngôn ngữ thật đơn giản, vui, dùng ví dụ bằng đồ vật quen thuộc. Dẫn dắt bé tự nghĩ ra. Tối đa 3 câu ngắn.`

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 200,
    system: [
      {
        type: 'text',
        text: 'Bạn là gia sư Toán vui vẻ, thân thiện cho học sinh lớp 4. Luôn giải thích ngắn gọn, dễ hiểu, dùng ví dụ đời thường.',
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [{ role: 'user', content: prompt }],
  })

  const content = response.content[0]
  if (content.type !== 'text') return ''
  return content.text.trim()
}

function getFallbackQuestion(difficulty: Difficulty, index: number = 0): GeneratedQuestion {
  const easyPool: GeneratedQuestion[] = [
    { question: '□ + 234 = 359', answer: '125', question_type: 'fill_blank', choices: null, hint: 'Lấy tổng trừ số hạng đã biết.', knowledge: 'Số hạng = tổng − số hạng kia' },
    { question: '450 - □ = 123', answer: '327', question_type: 'fill_blank', choices: null, hint: 'Lấy số bị trừ trừ hiệu.', knowledge: 'Số trừ = số bị trừ − hiệu' },
    { question: '36 × □ = 144', answer: '4', question_type: 'fill_blank', choices: null, hint: '144 ÷ 36 = ?', knowledge: 'Thừa số = tích ÷ thừa số kia' },
    { question: '250 ÷ □ = 50', answer: '5', question_type: 'fill_blank', choices: null, hint: '250 ÷ 50 = ?', knowledge: 'Số chia = số bị chia ÷ thương' },
    {
      question: 'Số nào lớn nhất trong các số sau?', answer: '7 850',
      question_type: 'multiple_choice',
      choices: ['7 580', '7 850', '7 508', '7 085'],
      hint: 'So sánh chữ số hàng trăm.',
      knowledge: 'So sánh từ hàng cao nhất sang thấp nhất',
    },
    { question: '4, 8, 12, □, 20', answer: '16', question_type: 'fill_blank', choices: null, hint: 'Tìm quy luật: mỗi số tăng bao nhiêu?', knowledge: 'Dãy số cộng đều: cộng thêm số cố định' },
    { question: '□ ÷ 7 = 12', answer: '84', question_type: 'fill_blank', choices: null, hint: 'Số bị chia = thương × số chia.', knowledge: 'Số bị chia = thương × số chia' },
    {
      question: 'Phân số nào bằng 3/4?', answer: '6/8',
      question_type: 'multiple_choice', choices: ['5/8', '6/8', '9/16', '4/5'],
      hint: 'Nhân cả tử và mẫu với cùng 1 số.',
      knowledge: 'Phân số bằng nhau: nhân/chia tử và mẫu với cùng số',
    },
    { question: '500 - □ = 275', answer: '225', question_type: 'fill_blank', choices: null, hint: 'Số trừ = số bị trừ − hiệu.', knowledge: 'Số trừ = số bị trừ − hiệu' },
    { question: '□ × 3 = 72', answer: '24', question_type: 'fill_blank', choices: null, hint: '72 ÷ 3 = ?', knowledge: 'Thừa số = tích ÷ thừa số kia' },
  ]

  const hardPool: GeneratedQuestion[] = [
    { question: '1 234 × □ = 6 170', answer: '5', question_type: 'fill_blank', choices: null, hint: '6 170 ÷ 1 234 = ?', knowledge: 'Thừa số = tích ÷ thừa số kia' },
    { question: '4 725 ÷ □ = 189', answer: '25', question_type: 'fill_blank', choices: null, hint: '4 725 ÷ 189 = ?', knowledge: 'Số chia = số bị chia ÷ thương' },
    { question: '2/3 + 1/4 = ?', answer: '11/12', question_type: 'fill_blank', choices: null, hint: 'Quy đồng mẫu số là 12.', knowledge: 'Cộng phân số: quy đồng mẫu số trước' },
    { question: '3/5 × □ = 12', answer: '20', question_type: 'fill_blank', choices: null, hint: '12 ÷ 3 × 5 = ?', knowledge: 'a/b × n = m → n = m × b ÷ a' },
    {
      question: 'Chu vi hình vuông cạnh 15 cm là bao nhiêu?', answer: '60 cm',
      question_type: 'multiple_choice',
      choices: ['45 cm', '60 cm', '225 cm', '30 cm'],
      hint: 'Chu vi = 4 × cạnh.',
      knowledge: 'Chu vi hình vuông = 4 × cạnh',
    },
    { question: '5/6 - □ = 1/2', answer: '1/3', question_type: 'fill_blank', choices: null, hint: '1/2 = 3/6, 5/6 − 3/6 = ?', knowledge: 'Trừ phân số: quy đồng mẫu số trước' },
    {
      question: 'Diện tích hình chữ nhật dài 12 cm, rộng 8 cm?', answer: '96 cm²',
      question_type: 'multiple_choice',
      choices: ['96 cm²', '40 cm', '20 cm²', '80 cm²'],
      hint: 'Diện tích = dài × rộng.',
      knowledge: 'Diện tích HCN = chiều dài × chiều rộng',
    },
    { question: '□ m² = 500 dm²', answer: '5', question_type: 'fill_blank', choices: null, hint: '1 m² = 100 dm².', knowledge: '1 m² = 100 dm²' },
    {
      question: 'Tìm x: x + 345 = 1 000', answer: '655',
      question_type: 'fill_blank', choices: null,
      hint: 'x = 1 000 − 345.',
      knowledge: 'Số hạng = tổng − số hạng kia',
    },
    { question: '100, 90, □, 70, 60', answer: '80', question_type: 'fill_blank', choices: null, hint: 'Mỗi số giảm bao nhiêu?', knowledge: 'Dãy số trừ đều: trừ đi số cố định' },
  ]

  const pool = difficulty === 'easy' ? easyPool : hardPool
  return pool[index % pool.length]
}
