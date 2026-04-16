# Hướng dẫn triển khai Toán Vui 4

## Yêu cầu cần cài đặt trước

- **Node.js** v18 trở lên → Tải tại https://nodejs.org
- **Git** (tùy chọn) → Tải tại https://git-scm.com
- Tài khoản **Supabase** (miễn phí) → https://supabase.com
- Tài khoản **Anthropic** (Claude API) → https://console.anthropic.com
- Tài khoản **Vercel** (miễn phí) → https://vercel.com

---

## Bước 1: Cài Node.js

1. Truy cập https://nodejs.org và tải phiên bản LTS
2. Cài đặt theo hướng dẫn
3. Mở Command Prompt, chạy: `node --version` (phải hiện v18+)

---

## Bước 2: Cài dependencies

Mở Command Prompt (cmd) hoặc PowerShell trong thư mục `toan-vui-4`:

```bash
cd "C:\Users\Administrator\Downloads\APP HOC TAP\toan-vui-4"
npm install
```

---

## Bước 3: Tạo Supabase project

1. Vào https://supabase.com → Sign up → New Project
2. Đặt tên project: `toan-vui-4`
3. Chọn region: Southeast Asia (Singapore)
4. Sau khi tạo xong, vào **SQL Editor**
5. Copy toàn bộ nội dung file `supabase/migrations/001_init.sql` → dán vào SQL Editor → Run
6. Tiếp tục chạy file `supabase/migrations/002_functions.sql`

---

## Bước 4: Lấy API Keys

### Supabase Keys
Vào **Project Settings → API**:
- `NEXT_PUBLIC_SUPABASE_URL` = Project URL (dạng `https://xxxx.supabase.co`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon/public key

### Anthropic API Key
1. Vào https://console.anthropic.com
2. Settings → API Keys → Create Key
3. Copy key (dạng `sk-ant-...`)

---

## Bước 5: Tạo file .env.local

1. Copy file `.env.local.example` thành `.env.local` (cùng thư mục)
2. Điền các giá trị vào:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
ANTHROPIC_API_KEY=sk-ant-your-key
```

---

## Bước 6: Chạy locally để test

```bash
npm run dev
```

Mở trình duyệt tại http://localhost:3000

**Test flow:**
1. Đăng ký tài khoản (nhập tên bé, email, mật khẩu)
2. Chọn 1 topic từ danh sách
3. Làm thử 1 câu hỏi
4. Kiểm tra kết quả

---

## Bước 7: Deploy lên Vercel (online)

### Cách 1: Vercel CLI (khuyến nghị)
```bash
npm install -g vercel
vercel
```
Làm theo hướng dẫn → chọn project → điền environment variables

### Cách 2: Kéo thả
1. Tạo repo GitHub: https://github.com/new
2. Push code lên GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/username/toan-vui-4.git
   git push -u origin main
   ```
3. Vào https://vercel.com → New Project → Import từ GitHub
4. Điền environment variables (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, ANTHROPIC_API_KEY)
5. Click Deploy

---

## Cấu hình Supabase Auth (quan trọng)

Sau khi deploy lên Vercel, thêm URL vào Supabase:
1. Vào Supabase → Authentication → URL Configuration
2. **Site URL**: `https://your-app.vercel.app`
3. **Redirect URLs**: thêm `https://your-app.vercel.app/**`

---

## Ước tính chi phí

| Dịch vụ | Chi phí |
|---------|---------|
| Supabase Free | 0 đ/tháng (đủ dùng cho 500 user) |
| Vercel Free | 0 đ/tháng |
| Claude API (30 bé × 20 buổi/tháng × 10 câu) | ~750.000 đ/tháng |
| Domain .vn (tùy chọn) | ~350.000 đ/năm |

**Thu:** 30 bé × 50.000 đ/tháng = 1.500.000 đ/tháng → Lãi ~750.000 đ/tháng

---

## Cấu trúc thư mục

```
toan-vui-4/
├── src/
│   ├── app/
│   │   ├── login/          → Trang đăng nhập
│   │   ├── register/       → Trang đăng ký
│   │   ├── home/           → Trang chính (danh sách topics)
│   │   ├── practice/       → Trang luyện tập (sinh AI bài)
│   │   ├── result/         → Trang kết quả sau buổi luyện
│   │   ├── parent/         → Trang phụ huynh xem báo cáo
│   │   └── api/            → API routes (generate, explain, save)
│   ├── components/         → UI components
│   ├── lib/                → Supabase client, Claude client, types
│   └── store/              → Zustand state management
└── supabase/
    └── migrations/         → SQL tạo bảng + seed 52 topics
```

---

## Liên hệ hỗ trợ

Nếu gặp lỗi, kiểm tra:
1. Console log trong trình duyệt (F12)
2. Terminal đang chạy `npm run dev`
3. Supabase Dashboard → Logs
