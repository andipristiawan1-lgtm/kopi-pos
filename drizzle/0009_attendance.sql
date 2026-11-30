-- 0009: Absensi karyawan QR
-- Token kartu QR per user (NULL = belum punya kartu)
ALTER TABLE users ADD COLUMN card_token TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_card_token ON users(card_token);

-- Log absensi harian
CREATE TABLE IF NOT EXISTS attendance_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  work_date TEXT NOT NULL,            -- YYYY-MM-DD (Asia/Jakarta)
  check_in INTEGER,
  check_out INTEGER,
  status TEXT DEFAULT 'hadir' NOT NULL, -- hadir | terlambat
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON attendance_logs(user_id, work_date);

-- Batas jam masuk (bisa diganti lewat settings)
INSERT OR IGNORE INTO settings (key, value) VALUES ('attendance_deadline', '09:00');
