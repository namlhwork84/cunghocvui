-- ============================================================
-- TOÁN VUI 4 — MVP Database Schema
-- Chạy file này trong Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- 1. CURRICULUM TOPICS
-- ============================================================
create table if not exists curriculum_topics (
  id uuid primary key default uuid_generate_v4(),
  subject text not null default 'toan',
  grade integer not null default 4,
  series text not null default 'canh_dieu',
  semester integer not null check (semester in (1, 2)),
  part_code text not null,
  part_name text not null,
  topic_code text not null unique,
  topic_name text not null,
  skill_type text not null check (skill_type in (
    'so_hoc', 'phan_so', 'hinh_hoc', 'do_luong', 'toan_do', 'bieu_thuc', 'thong_ke'
  )),
  week_suggestion integer,
  sort_order integer not null default 0,
  ai_prompt_template text not null,
  difficulty_levels jsonb not null default '{"easy": {}, "hard": {}}',
  created_at timestamptz default now()
);

-- ============================================================
-- 2. STUDENTS (linked to Supabase Auth)
-- ============================================================
create table if not exists students (
  id uuid primary key references auth.users(id) on delete cascade,
  parent_id uuid references auth.users(id),
  name text not null,
  grade integer not null default 4,
  series text not null default 'canh_dieu',
  total_stars integer not null default 0,
  created_at timestamptz default now()
);

-- ============================================================
-- 3. STUDENT TOPIC PROGRESS
-- ============================================================
create table if not exists student_topic_progress (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references students(id) on delete cascade,
  topic_id uuid not null references curriculum_topics(id),
  attempts integer not null default 0,
  correct integer not null default 0,
  accuracy_rate float not null default 0.0,
  mastery_level text not null default 'not_started'
    check (mastery_level in ('not_started', 'learning', 'mastered')),
  current_difficulty text not null default 'easy'
    check (current_difficulty in ('easy', 'hard')),
  last_practiced_at timestamptz,
  unique(student_id, topic_id)
);

-- ============================================================
-- 4. EXERCISE SESSIONS
-- ============================================================
create table if not exists exercise_sessions (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references students(id) on delete cascade,
  topic_id uuid not null references curriculum_topics(id),
  question_generated text not null,
  student_answer text,
  correct_answer text not null,
  is_correct boolean,
  ai_explanation text,
  difficulty_used text not null default 'easy'
    check (difficulty_used in ('easy', 'hard')),
  created_at timestamptz default now()
);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table curriculum_topics enable row level security;
alter table students enable row level security;
alter table student_topic_progress enable row level security;
alter table exercise_sessions enable row level security;

-- curriculum_topics: public read
create policy "Anyone can read topics"
  on curriculum_topics for select using (true);

-- students: read own data
create policy "Users read own student profile"
  on students for select using (auth.uid() = id or auth.uid() = parent_id);

create policy "Users insert own student profile"
  on students for insert with check (auth.uid() = id or auth.uid() = parent_id);

create policy "Users update own student profile"
  on students for update using (auth.uid() = id or auth.uid() = parent_id);

-- student_topic_progress: own data
create policy "Users manage own progress"
  on student_topic_progress for all
  using (
    student_id in (select id from students where id = auth.uid() or parent_id = auth.uid())
  );

-- exercise_sessions: own data
create policy "Users manage own sessions"
  on exercise_sessions for all
  using (
    student_id in (select id from students where id = auth.uid() or parent_id = auth.uid())
  );

-- ============================================================
-- SEED DATA: 52 Topics — Toán 4 Cánh Diều
-- ============================================================

insert into curriculum_topics
  (subject, grade, series, semester, part_code, part_name, topic_code, topic_name, skill_type, week_suggestion, sort_order, ai_prompt_template)
values

-- ============================
-- PHẦN I: SỐ TỰ NHIÊN (HK1)
-- ============================
('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'cac-so-trong-pv-1-trieu', 'Các số trong phạm vi 1 000 000',
 'so_hoc', 2, 10,
 'Sinh bài về đọc, viết các số trong phạm vi 1 000 000, độ khó {difficulty}. Dạng: {question_type}. Easy: đọc hoặc viết số có 4–5 chữ số thông thường. Hard: phân tích số 6 chữ số theo hàng (hàng đơn vị, hàng chục, hàng trăm, hàng nghìn, hàng chục nghìn, hàng trăm nghìn), hoặc so sánh 2 số.'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'cac-so-nhieu-chu-so', 'Các số có nhiều chữ số',
 'so_hoc', 3, 20,
 'Sinh bài về đọc, viết các số có nhiều chữ số (từ hàng triệu trở lên), độ khó {difficulty}. Dạng: {question_type}. Easy: đọc hoặc viết số có 5–6 chữ số. Hard: phân tích số theo hàng, hoặc sắp xếp 3 số lớn theo thứ tự tăng/giảm dần.'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'so-sanh-so-nhieu-chu-so', 'So sánh các số có nhiều chữ số',
 'so_hoc', 4, 30,
 'Sinh bài so sánh và sắp xếp các số có nhiều chữ số, độ khó {difficulty}. Dạng: {question_type}. Easy: so sánh 2 số có cùng số chữ số (dùng dấu >, <, =). Hard: sắp xếp 4 số có số chữ số khác nhau theo thứ tự tăng dần hoặc giảm dần.'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'lam-tron-den-hang-tram-nghin', 'Làm tròn số đến hàng trăm nghìn',
 'so_hoc', 5, 40,
 'Sinh bài làm tròn số đến hàng trăm nghìn, độ khó {difficulty}. Dạng: {question_type}. Easy: làm tròn số có 6 chữ số khi chữ số hàng chục nghìn < 5. Hard: làm tròn khi chữ số hàng chục nghìn ≥ 5 gây tăng hàng trăm nghìn, hoặc bài toán thực tế cần ước lượng.'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'so-tu-nhien-day-so', 'Số tự nhiên. Dãy số tự nhiên',
 'so_hoc', 6, 50,
 'Sinh bài về tính chất dãy số tự nhiên, độ khó {difficulty}. Dạng: {question_type}. Easy: điền số tiếp theo trong dãy số tự nhiên liên tiếp, hoặc xác định số liền trước/liền sau. Hard: tìm quy luật dãy số (cách đều, cách nhau n đơn vị) và điền số còn thiếu.'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'viet-so-he-thap-phan', 'Viết số tự nhiên trong hệ thập phân',
 'so_hoc', 6, 60,
 'Sinh bài về hàng, lớp, giá trị theo vị trí trong hệ thập phân, độ khó {difficulty}. Dạng: {question_type}. Easy: xác định giá trị của một chữ số trong số cho trước (VD: trong số 345 678, chữ số 4 có giá trị là bao nhiêu?). Hard: tìm số khi biết tổng giá trị theo vị trí của các chữ số.'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'yen-ta-tan', 'Yến, tạ, tấn',
 'do_luong', 7, 70,
 'Sinh bài đổi đơn vị khối lượng (yến, tạ, tấn, kg), độ khó {difficulty}. Dạng: {question_type}. Easy: đổi trực tiếp 1 đơn vị sang đơn vị liền kề (VD: 5 tạ = ? kg). Hard: bài toán có lời văn cần đổi đơn vị rồi tính (VD: so sánh hoặc cộng trừ các đơn vị khác nhau).'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'giac', 'Giây',
 'do_luong', 7, 80,
 'Sinh bài đổi đơn vị thời gian liên quan đến giây (phút ↔ giây), độ khó {difficulty}. Dạng: {question_type}. Easy: đổi trực tiếp phút sang giây hoặc ngược lại. Hard: bài toán thực tế liên quan đến thời gian tính bằng giây (VD: tính thời gian đi được bao nhiêu giây/phút).'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'the-ki', 'Thế kỉ',
 'do_luong', 8, 90,
 'Sinh bài đổi đơn vị thời gian liên quan đến thế kỉ (năm ↔ thế kỉ), độ khó {difficulty}. Dạng: {question_type}. Easy: đổi thế kỉ sang năm hoặc ngược lại. Hard: bài toán thực tế về lịch sử hoặc thời gian (VD: sự kiện A xảy ra vào thế kỉ nào? Hai sự kiện cách nhau bao nhiêu năm?).'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'bai-toan-rut-ve-don-vi', 'Bài toán rút về đơn vị',
 'toan_do', 8, 100,
 'Sinh bài toán rút về đơn vị, độ khó {difficulty}. Dạng: fill_blank. Easy: bài toán 2 bước đơn giản (tìm giá trị 1 đơn vị rồi nhân). Hard: bài toán có lời văn phức tạp hơn với số lớn hơn, cần đặt câu hỏi trung gian.'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'goc-nhon-goc-tu-goc-bet', 'Góc nhọn, góc tù, góc bẹt',
 'hinh_hoc', 9, 110,
 'Sinh bài nhận biết và phân loại góc nhọn, góc vuông, góc tù, góc bẹt, độ khó {difficulty}. Dạng: multiple_choice. Easy: nhận biết loại góc khi biết số đo (VD: góc 45° là góc gì?). Hard: xác định loại góc trong hình vẽ được mô tả bằng chữ, hoặc so sánh 2 góc.'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'don-vi-do-goc-do', 'Đơn vị đo góc. Độ (°)',
 'hinh_hoc', 10, 120,
 'Sinh bài về đo góc bằng thước đo góc và đơn vị độ, độ khó {difficulty}. Dạng: {question_type}. Easy: đọc số đo góc từ mô tả thước đo (VD: kim chỉ vào vạch 60°, góc đó là bao nhiêu độ?). Hard: tính số đo góc còn lại khi biết 1 góc trong tam giác, hoặc phân biệt góc nhọn/tù theo số đo.'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'hai-duong-thang-vuong-goc', 'Hai đường thẳng vuông góc',
 'hinh_hoc', 10, 130,
 'Sinh bài về hai đường thẳng vuông góc, độ khó {difficulty}. Dạng: multiple_choice. Easy: nhận biết cặp đường thẳng vuông góc từ mô tả (VD: hai đường thẳng tạo góc 90° có vuông góc không?). Hard: xác định số cặp đường thẳng vuông góc trong hình chữ nhật hoặc hình vuông được mô tả.'),

('toan', 4, 'canh_dieu', 1, 'phan-1', 'Số tự nhiên',
 'hai-duong-thang-song-song', 'Hai đường thẳng song song',
 'hinh_hoc', 11, 140,
 'Sinh bài về hai đường thẳng song song, độ khó {difficulty}. Dạng: multiple_choice. Easy: nhận biết cặp đường thẳng song song từ mô tả đơn giản. Hard: xác định cạnh song song với cạnh cho trước trong hình tứ giác được mô tả, hoặc phân biệt song song với vuông góc.'),

-- ============================
-- PHẦN II: CÁC PHÉP TÍNH VỚI SỐ TỰ NHIÊN (HK1)
-- ============================
('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'phep-cong-phep-tru-nhieu-chu-so', 'Phép cộng, phép trừ số có nhiều chữ số',
 'so_hoc', 12, 200,
 'Sinh bài phép cộng hoặc phép trừ số có nhiều chữ số (4–6 chữ số), độ khó {difficulty}. Dạng: fill_blank. Easy: cộng/trừ không nhớ hoặc nhớ 1 lần, kết quả nhỏ hơn 1 000 000. Hard: cộng/trừ có nhớ nhiều lần, hoặc bài toán có lời văn 2 bước dùng cộng/trừ số lớn.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'tinh-chat-phep-cong', 'Các tính chất của phép cộng',
 'so_hoc', 13, 210,
 'Sinh bài áp dụng tính chất của phép cộng (giao hoán, kết hợp, cộng với 0), độ khó {difficulty}. Dạng: {question_type}. Easy: xác định tính chất đang được áp dụng, hoặc điền số vào chỗ trống theo tính chất giao hoán/kết hợp. Hard: tính nhanh bằng cách áp dụng tính chất kết hợp để nhóm số thuận tiện.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'tim-so-trung-binh-cong', 'Tìm số trung bình cộng',
 'so_hoc', 13, 220,
 'Sinh bài tìm số trung bình cộng, độ khó {difficulty}. Dạng: fill_blank. Easy: tìm trung bình cộng của 3 số nhỏ hơn 100. Hard: bài toán có lời văn thực tế (điểm trung bình, số đồ vật trung bình mỗi ngày) với số lớn hơn hoặc nhiều số hơn.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'tim-hai-so-biet-tong-hieu', 'Tìm hai số khi biết tổng và hiệu',
 'toan_do', 14, 230,
 'Sinh bài toán tìm hai số khi biết tổng và hiệu, độ khó {difficulty}. Dạng: fill_blank. Easy: tổng và hiệu là số tròn chục hoặc tròn trăm, dưới 200. Hard: bài toán có lời văn thực tế (tuổi cha/con, số học sinh nam/nữ, chiều dài/rộng) cần nhận ra dạng tổng-hiệu rồi giải.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'nhan-so-mot-chu-so', 'Nhân với số có một chữ số',
 'so_hoc', 15, 240,
 'Sinh bài phép nhân số nhiều chữ số với số có 1 chữ số, độ khó {difficulty}. Dạng: fill_blank. Easy: nhân số có 3–4 chữ số × 1 chữ số (không nhớ hoặc nhớ 1 lần). Hard: nhân số có 5 chữ số × 1 chữ số (có nhớ), hoặc bài toán có lời văn 2 bước.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'nhan-so-hai-chu-so', 'Nhân với số có hai chữ số',
 'so_hoc', 15, 250,
 'Sinh bài phép nhân số nhiều chữ số với số có 2 chữ số, độ khó {difficulty}. Dạng: fill_blank. Easy: số có 2–3 chữ số × số có 2 chữ số (không nhớ). Hard: số có 3–4 chữ số × số có 2 chữ số (có nhớ), hoặc bài toán có lời văn 2 bước dùng phép nhân 2 chữ số.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'tinh-chat-phep-nhan', 'Các tính chất của phép nhân',
 'so_hoc', 16, 260,
 'Sinh bài áp dụng tính chất phép nhân (giao hoán, kết hợp, phân phối), độ khó {difficulty}. Dạng: {question_type}. Easy: điền số vào chỗ trống theo tính chất giao hoán hoặc nhân với 1/0. Hard: tính nhanh bằng tính chất phân phối (VD: 35 × 99 = 35 × 100 – 35 × 1).'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'nhan-10-100-1000', 'Nhân với 10, 100, 1 000,...',
 'so_hoc', 17, 270,
 'Sinh bài nhân một số với 10, 100, 1 000 (thêm chữ số 0), độ khó {difficulty}. Dạng: fill_blank. Easy: nhân số có 2–3 chữ số với 10 hoặc 100. Hard: nhân số có 3–4 chữ số với 1 000 hoặc 10 000, hoặc bài toán có lời văn cần áp dụng quy tắc này.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'chia-so-mot-chu-so', 'Chia cho số có một chữ số',
 'so_hoc', 18, 280,
 'Sinh bài phép chia số nhiều chữ số cho số có 1 chữ số, độ khó {difficulty}. Dạng: fill_blank. Easy: chia số có 3–4 chữ số ÷ 1 chữ số (chia hết). Hard: chia số có 4–5 chữ số ÷ 1 chữ số (chia có dư hoặc thương có chữ số 0), hoặc bài toán có lời văn.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'chia-10-100-1000', 'Chia cho 10, 100, 1 000,...',
 'so_hoc', 18, 290,
 'Sinh bài chia một số cho 10, 100, 1 000 (bỏ chữ số 0), độ khó {difficulty}. Dạng: fill_blank. Easy: chia số tròn chục/tròn trăm cho 10 hoặc 100. Hard: kết hợp nhân/chia với 10, 100, 1 000 trong cùng 1 bài toán.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'chia-so-hai-chu-so', 'Chia cho số có hai chữ số',
 'so_hoc', 19, 300,
 'Sinh bài phép chia số nhiều chữ số cho số có 2 chữ số, độ khó {difficulty}. Dạng: fill_blank. Easy: chia số có 3 chữ số ÷ 2 chữ số (chia hết, thương 1 chữ số). Hard: chia số có 4–5 chữ số ÷ 2 chữ số (thương 2–3 chữ số), hoặc bài toán có lời văn.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'chia-hai-chu-so-tiep', 'Chia cho số có hai chữ số (tiếp theo)',
 'so_hoc', 20, 310,
 'Sinh bài phép chia phức tạp hơn cho số có 2 chữ số, độ khó {difficulty}. Dạng: fill_blank. Easy: chia có nhớ với thương 2 chữ số. Hard: chia số lớn cho số có 2 chữ số khi cần ước lượng thương nhiều lần, hoặc bài toán có lời văn 2 bước.'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'thuong-co-chu-so-0', 'Thương có chữ số 0',
 'so_hoc', 21, 320,
 'Sinh bài phép chia mà thương có chữ số 0 ở giữa hoặc cuối, độ khó {difficulty}. Dạng: fill_blank. Easy: chia hết, thương có 1 chữ số 0 ở cuối (VD: 400 ÷ 4 = 100). Hard: chia số lớn cho 2 chữ số, thương có chữ số 0 ở giữa (VD: 5 206 ÷ 26).'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'uoc-luong-tinh', 'Ước lượng tính',
 'so_hoc', 22, 330,
 'Sinh bài ước lượng kết quả phép tính trước khi tính chính xác, độ khó {difficulty}. Dạng: multiple_choice. Easy: ước lượng kết quả phép nhân/chia đơn giản rồi chọn đáp án gần đúng nhất. Hard: ước lượng để xác định đáp án nào trong 4 lựa chọn là hợp lý (loại trừ đáp án vô lý).'),

('toan', 4, 'canh_dieu', 1, 'phan-2', 'Các phép tính với số tự nhiên',
 'bieu-thuc-co-chu', 'Biểu thức có chứa chữ',
 'bieu_thuc', 23, 340,
 'Sinh bài về biểu thức có chứa 1–2 chữ, độ khó {difficulty}. Dạng: fill_blank. Easy: tính giá trị biểu thức 1 chữ khi biết giá trị của chữ (VD: a + 15 = ? khi a = 20). Hard: tính giá trị biểu thức 2 chữ hoặc tìm giá trị của chữ khi biết kết quả biểu thức.'),

-- ============================
-- PHẦN III: PHÂN SỐ (HK2)
-- ============================
('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'khai-niem-phan-so', 'Khái niệm phân số',
 'phan_so', 19, 400,
 'Sinh bài về khái niệm phân số (tử số, mẫu số, ý nghĩa), độ khó {difficulty}. Dạng: {question_type}. Easy: cho hình chia phần đều nhau, tô màu một số phần, hỏi phân số biểu diễn phần tô màu là bao nhiêu. Hard: bài toán thực tế (pizza chia miếng, bánh cắt phần) hỏi phân số biểu diễn số phần đã ăn/còn lại.'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'phan-so-phep-chia', 'Phân số và phép chia số tự nhiên',
 'phan_so', 20, 410,
 'Sinh bài về mối quan hệ phân số và phép chia số tự nhiên (a ÷ b = a/b), độ khó {difficulty}. Dạng: {question_type}. Easy: chuyển phép chia thành phân số hoặc ngược lại (VD: 3 ÷ 4 = 3/4). Hard: tính giá trị phân số theo phép chia (VD: 3/4 của 20 là bao nhiêu?), hoặc bài toán chia đều cho số người.'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'phan-so-bang-nhau', 'Phân số bằng nhau',
 'phan_so', 21, 420,
 'Sinh bài nhận biết phân số bằng nhau, độ khó {difficulty}. Dạng: {question_type}. Easy: kiểm tra 2 phân số có bằng nhau không (VD: 1/2 và 3/6). Hard: tìm phân số bằng với phân số cho trước bằng cách nhân/chia cả tử và mẫu, hoặc điền số vào ô trống để 2 phân số bằng nhau.'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'tinh-chat-co-ban-phan-so', 'Tính chất cơ bản của phân số',
 'phan_so', 21, 430,
 'Sinh bài áp dụng tính chất cơ bản của phân số (nhân/chia cả tử và mẫu với cùng 1 số), độ khó {difficulty}. Dạng: fill_blank. Easy: điền số vào ô trống (VD: 2/3 = ?/9). Hard: tìm số thích hợp điền vào để 2 phân số bằng nhau khi cả tử và mẫu đều có ô trống.'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'rut-gon-phan-so', 'Rút gọn phân số',
 'phan_so', 22, 440,
 'Sinh bài rút gọn phân số đến tối giản, độ khó {difficulty}. Dạng: fill_blank. Easy: rút gọn phân số có tử và mẫu nhỏ (dưới 20), chia được ngay bằng 2, 3, hoặc 5. Hard: rút gọn phân số có tử và mẫu lớn hơn (đến 60), cần rút gọn nhiều bước, hoặc nhận biết phân số đã tối giản chưa.'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'quy-dong-mau-so', 'Quy đồng mẫu số',
 'phan_so', 22, 450,
 'Sinh bài quy đồng mẫu số hai phân số, độ khó {difficulty}. Dạng: fill_blank. Easy: quy đồng 2 phân số có mẫu số mà mẫu này là bội của mẫu kia (VD: 1/3 và 1/6 → mẫu chung là 6). Hard: quy đồng 2 phân số có mẫu số không phải bội nhau, cần tìm BCNN (VD: 2/5 và 3/4 → mẫu chung là 20).'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'so-sanh-phan-so-cung-mau', 'So sánh hai phân số cùng mẫu số',
 'phan_so', 23, 460,
 'Sinh bài so sánh hai phân số cùng mẫu số, độ khó {difficulty}. Dạng: {question_type}. Easy: so sánh 2 phân số cùng mẫu, điền dấu > < =. Hard: sắp xếp 3–4 phân số cùng mẫu theo thứ tự tăng/giảm dần, hoặc tìm phân số lớn nhất/nhỏ nhất trong nhóm.'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'so-sanh-phan-so-khac-mau', 'So sánh hai phân số khác mẫu số',
 'phan_so', 23, 470,
 'Sinh bài so sánh hai phân số khác mẫu số, độ khó {difficulty}. Dạng: {question_type}. Easy: quy đồng 2 phân số (mẫu đơn giản) rồi so sánh. Hard: sắp xếp 3 phân số khác mẫu theo thứ tự tăng dần, hoặc bài toán thực tế cần so sánh phân số (ai ăn nhiều hơn?).'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'hinh-binh-hanh', 'Hình bình hành',
 'hinh_hoc', 25, 480,
 'Sinh bài về hình bình hành (nhận biết, tính chất, chu vi), độ khó {difficulty}. Dạng: {question_type}. Easy: nhận biết hình bình hành từ mô tả (4 câu hỏi trắc nghiệm). Hard: tính chu vi hình bình hành khi biết 2 cạnh, hoặc tìm cạnh khi biết chu vi và 1 cạnh.'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'hinh-thoi', 'Hình thoi',
 'hinh_hoc', 25, 490,
 'Sinh bài về hình thoi (nhận biết, tính chất, chu vi), độ khó {difficulty}. Dạng: {question_type}. Easy: nhận biết hình thoi và tính chất (4 cạnh bằng nhau, 2 đường chéo vuông góc). Hard: tính chu vi hình thoi khi biết 1 cạnh, hoặc tìm cạnh khi biết chu vi.'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'met-vuong', 'Mét vuông (m²)',
 'do_luong', 26, 500,
 'Sinh bài về đơn vị đo diện tích mét vuông, độ khó {difficulty}. Dạng: fill_blank. Easy: đổi đơn vị đơn giản (VD: 1 m² = ? dm²). Hard: bài toán thực tế tính diện tích căn phòng/mảnh đất hình chữ nhật, hoặc so sánh diện tích.'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'deximet-vuong', 'Đề-xi-mét vuông (dm²)',
 'do_luong', 26, 510,
 'Sinh bài đổi đơn vị đo diện tích giữa m² và dm², độ khó {difficulty}. Dạng: fill_blank. Easy: đổi trực tiếp m² ↔ dm² (VD: 2 m² = ? dm²). Hard: bài toán có lời văn cần đổi đơn vị và cộng/trừ diện tích.'),

('toan', 4, 'canh_dieu', 2, 'phan-3', 'Phân số',
 'milimet-vuong', 'Mi-li-mét vuông (mm²)',
 'do_luong', 27, 520,
 'Sinh bài đổi đơn vị đo diện tích (mm², cm², dm², m²), độ khó {difficulty}. Dạng: fill_blank. Easy: đổi giữa 2 đơn vị liền kề (VD: 5 cm² = ? mm²). Hard: đổi đơn vị không liền kề (VD: 3 dm² = ? mm²), hoặc bài toán so sánh diện tích với đơn vị khác nhau.'),

-- ============================
-- PHẦN IV: CÁC PHÉP TÍNH VỚI PHÂN SỐ (HK2)
-- ============================
('toan', 4, 'canh_dieu', 2, 'phan-4', 'Các phép tính với phân số',
 'cong-phan-so-cung-mau', 'Cộng phân số cùng mẫu số',
 'phan_so', 28, 600,
 'Sinh bài cộng hai phân số cùng mẫu số, độ khó {difficulty}. Dạng: fill_blank. Easy: cộng 2 phân số cùng mẫu, kết quả là phân số hoặc số tự nhiên (VD: 2/7 + 3/7 = 5/7). Hard: cộng 2 phân số cùng mẫu rồi rút gọn kết quả, hoặc bài toán có lời văn dùng phép cộng phân số.'),

('toan', 4, 'canh_dieu', 2, 'phan-4', 'Các phép tính với phân số',
 'tru-phan-so-cung-mau', 'Trừ phân số cùng mẫu số',
 'phan_so', 29, 610,
 'Sinh bài trừ hai phân số cùng mẫu số, độ khó {difficulty}. Dạng: fill_blank. Easy: trừ 2 phân số cùng mẫu, kết quả dương (VD: 5/8 – 2/8 = 3/8). Hard: trừ phân số cùng mẫu rồi rút gọn, hoặc bài toán có lời văn (còn lại bao nhiêu phần?).'),

('toan', 4, 'canh_dieu', 2, 'phan-4', 'Các phép tính với phân số',
 'cong-phan-so-khac-mau', 'Cộng phân số khác mẫu số',
 'phan_so', 29, 620,
 'Sinh bài cộng hai phân số khác mẫu số, độ khó {difficulty}. Dạng: fill_blank. Easy: 2 phân số có mẫu số mà mẫu này là bội của mẫu kia (VD: 1/3 + 1/6). Hard: 2 phân số có mẫu số không phải bội nhau (VD: 2/5 + 1/3), hoặc bài toán có lời văn cần cộng 2 phân số khác mẫu.'),

('toan', 4, 'canh_dieu', 2, 'phan-4', 'Các phép tính với phân số',
 'tru-phan-so-khac-mau', 'Trừ phân số khác mẫu số',
 'phan_so', 30, 630,
 'Sinh bài trừ hai phân số khác mẫu số, độ khó {difficulty}. Dạng: fill_blank. Easy: quy đồng 2 phân số đơn giản rồi trừ. Hard: quy đồng phức tạp hơn (BCNN không phải mẫu số lớn hơn), hoặc bài toán có lời văn (bé ăn 2/5 cái bánh, mẹ ăn 1/4, ai ăn nhiều hơn và nhiều hơn bao nhiêu?).'),

('toan', 4, 'canh_dieu', 2, 'phan-4', 'Các phép tính với phân số',
 'phep-nhan-phan-so', 'Phép nhân phân số',
 'phan_so', 31, 640,
 'Sinh bài nhân hai phân số (tử × tử, mẫu × mẫu), độ khó {difficulty}. Dạng: fill_blank. Easy: nhân 2 phân số đơn giản, kết quả không cần rút gọn (VD: 2/3 × 3/5). Hard: nhân 2 phân số rồi rút gọn kết quả, hoặc bài toán có lời văn cần dùng phép nhân phân số.'),

('toan', 4, 'canh_dieu', 2, 'phan-4', 'Các phép tính với phân số',
 'tim-phan-so-cua-mot-so', 'Tìm phân số của một số',
 'phan_so', 32, 650,
 'Sinh bài tìm phân số của một số nguyên (VD: 2/5 của 30 = ?), độ khó {difficulty}. Dạng: fill_blank. Easy: mẫu số chia hết cho mẫu (VD: 3/4 của 20 = ?). Hard: bài toán có lời văn thực tế (VD: cửa hàng có 120 quyển sách, bán 2/5 số sách. Hỏi đã bán bao nhiêu quyển?).'),

('toan', 4, 'canh_dieu', 2, 'phan-4', 'Các phép tính với phân số',
 'phep-chia-phan-so', 'Phép chia phân số',
 'phan_so', 33, 660,
 'Sinh bài chia phân số (nhân với phân số nghịch đảo), độ khó {difficulty}. Dạng: fill_blank. Easy: chia 2 phân số đơn giản, kết quả là phân số hoặc số tự nhiên (VD: 3/4 ÷ 3/8). Hard: chia phân số cho số tự nhiên hoặc ngược lại, rồi rút gọn. Bài toán có lời văn cần dùng phép chia phân số.'),

('toan', 4, 'canh_dieu', 2, 'phan-4', 'Các phép tính với phân số',
 'day-so-lieu-thong-ke', 'Dãy số liệu thống kê',
 'thong_ke', 34, 670,
 'Sinh bài về thu thập và sắp xếp dữ liệu thống kê, độ khó {difficulty}. Dạng: {question_type}. Easy: sắp xếp 5–6 số liệu theo thứ tự tăng dần, tìm số lớn nhất/nhỏ nhất. Hard: cho bảng số liệu thực tế (điểm kiểm tra, nhiệt độ tuần), hỏi tổng, trung bình cộng, hoặc số lượng giá trị lớn hơn/nhỏ hơn ngưỡng cho trước.'),

('toan', 4, 'canh_dieu', 2, 'phan-4', 'Các phép tính với phân số',
 'bieu-do-cot', 'Biểu đồ cột',
 'thong_ke', 34, 680,
 'Sinh bài đọc biểu đồ cột, độ khó {difficulty}. Mô tả biểu đồ bằng chữ (VD: "Biểu đồ cột thể hiện số học sinh giỏi: Tháng 1: 25, Tháng 2: 30, Tháng 3: 20, Tháng 4: 35"). Dạng: {question_type}. Easy: đọc giá trị 1 cột, tìm tháng cao nhất/thấp nhất. Hard: tính tổng hoặc trung bình cộng, hoặc so sánh tháng này với tháng kia tăng/giảm bao nhiêu.'),

('toan', 4, 'canh_dieu', 2, 'phan-4', 'Các phép tính với phân số',
 'kiem-dem-xuat-hien', 'Kiểm đếm số lần xuất hiện',
 'thong_ke', 34, 690,
 'Sinh bài về kiểm đếm và xác suất thực nghiệm đơn giản, độ khó {difficulty}. Dạng: {question_type}. Easy: đếm số lần xuất hiện của 1 sự kiện trong danh sách cho trước (VD: đếm số lần tung đồng xu được mặt ngửa trong 10 lần). Hard: tính xác suất thực nghiệm (phần trăm hoặc phân số) dựa trên kết quả kiểm đếm.');

-- Index để tăng tốc query
create index if not exists idx_topics_part on curriculum_topics(part_code, sort_order);
create index if not exists idx_progress_student on student_topic_progress(student_id);
create index if not exists idx_sessions_student on exercise_sessions(student_id, created_at desc);
