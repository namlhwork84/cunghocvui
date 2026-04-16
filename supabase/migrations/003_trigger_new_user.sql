-- ============================================================
-- Trigger tự động tạo hồ sơ bé khi có user mới
-- Chạy file này trong Supabase SQL Editor
-- ============================================================

-- Hàm tạo student profile khi user mới được tạo
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.students (id, parent_id, name, grade, series, total_stars)
  values (
    new.id,
    new.id,
    -- Lấy child_name từ metadata (truyền lúc signUp), fallback về email prefix
    coalesce(
      new.raw_user_meta_data->>'child_name',
      split_part(new.email, '@', 1)
    ),
    4,
    'canh_dieu',
    0
  )
  on conflict (id) do nothing; -- Không báo lỗi nếu đã tồn tại
  return new;
end;
$$;

-- Tạo trigger chạy sau khi INSERT vào auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
