-- Chạy đoạn SQL này trong Supabase SQL Editor để tạo bảng lưu tin nhắn

CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  user_id TEXT NOT NULL,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('user', 'ai')),
  content TEXT NOT NULL
);

-- Bật realtime cho bảng messages
alter publication supabase_realtime add table messages;

-- Tạo index để truy vấn nhanh theo user_id
CREATE INDEX IF NOT EXISTS messages_user_id_idx ON messages(user_id);
