PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS admin (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  duration_months INTEGER NOT NULL CHECK (duration_months >= 1),
  price INTEGER NOT NULL CHECK (price >= 0),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT,
  gender TEXT CHECK (gender IS NULL OR gender IN ('male', 'female', 'other')),
  join_date TEXT,
  photo_url TEXT,
  notes TEXT,
  plan_id INTEGER REFERENCES plans(id),
  membership_start TEXT,
  membership_end TEXT,
  archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
  created_at TEXT
);

CREATE TABLE IF NOT EXISTS attendance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id),
  check_in_at TEXT NOT NULL,
  local_date TEXT NOT NULL,
  UNIQUE (member_id, local_date)
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL REFERENCES members(id),
  plan_id INTEGER NOT NULL REFERENCES plans(id),
  amount INTEGER NOT NULL CHECK (amount >= 0),
  method TEXT NOT NULL CHECK (method IN ('cash', 'esewa', 'khalti', 'bank')),
  paid_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'pending'))
);

CREATE INDEX IF NOT EXISTS idx_members_archived_end ON members (archived, membership_end);
CREATE INDEX IF NOT EXISTS idx_attendance_local_date ON attendance (local_date);
CREATE INDEX IF NOT EXISTS idx_attendance_member ON attendance (member_id);
CREATE INDEX IF NOT EXISTS idx_payments_member ON payments (member_id);
