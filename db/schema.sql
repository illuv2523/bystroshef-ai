-- Схема базы данных Neon PostgreSQL для «БыстроШеф AI»
-- ВАЖНО (Zero-Persistence инвариант): пользовательские ключи AQ. и фото холодильника НИКОГДА не хранятся в БД.

CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('key_issue', 'recipe_bug', 'ui_bug', 'other')),
  summary TEXT NOT NULL,
  error_code TEXT,
  model_mode TEXT NOT NULL DEFAULT 'auto',
  thinking_level TEXT NOT NULL DEFAULT 'medium',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at
  ON support_tickets (created_at DESC);

CREATE TABLE IF NOT EXISTS saved_recipes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  total_time_minutes INTEGER NOT NULL,
  servings INTEGER NOT NULL,
  calories_per_serving INTEGER NOT NULL,
  recipe_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_recipes_created_at
  ON saved_recipes (created_at DESC);
