-- ============================================================
-- Functions & Helper RPC
-- Chạy file này NGAY SAU 001_init.sql trong Supabase SQL Editor
-- ============================================================

-- Hàm tăng số sao của bé
create or replace function increment_stars(student_id_param uuid, amount integer)
returns void
language plpgsql
security definer
as $$
begin
  update students
  set total_stars = total_stars + amount
  where id = student_id_param;
end;
$$;

-- Hàm lấy 3 topic yếu nhất (accuracy thấp nhất, đã thử ít nhất 3 câu)
create or replace function get_weak_topics(student_id_param uuid, limit_count integer default 3)
returns table (
  topic_id uuid,
  topic_name text,
  attempts integer,
  accuracy_rate float,
  mastery_level text
)
language plpgsql
security definer
as $$
begin
  return query
    select
      stp.topic_id,
      ct.topic_name,
      stp.attempts,
      stp.accuracy_rate,
      stp.mastery_level
    from student_topic_progress stp
    join curriculum_topics ct on ct.id = stp.topic_id
    where stp.student_id = student_id_param
      and stp.attempts >= 3
    order by stp.accuracy_rate asc
    limit limit_count;
end;
$$;
