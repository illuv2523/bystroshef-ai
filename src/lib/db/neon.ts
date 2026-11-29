import { neon, NeonQueryFunction } from '@neondatabase/serverless';

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getSql(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL is not configured');
  }
  return neon(url);
}

let schemaInitialized = false;

/**
 * Идемпотентная инициализация таблиц в Neon PostgreSQL.
 * Ни одна таблица не хранит API-ключи AQ. или пользовательские фотографии.
 */
export async function ensureNeonSchema(): Promise<void> {
  if (schemaInitialized) return;
  const sql = getSql();

  await sql`
    CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL CHECK (category IN ('key_issue', 'recipe_bug', 'ui_bug', 'other')),
      summary TEXT NOT NULL,
      error_code TEXT,
      model_mode TEXT NOT NULL DEFAULT 'auto',
      thinking_level TEXT NOT NULL DEFAULT 'medium',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_support_tickets_created_at
    ON support_tickets (created_at DESC)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS saved_recipes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      total_time_minutes INTEGER NOT NULL,
      servings INTEGER NOT NULL,
      calories_per_serving INTEGER NOT NULL,
      recipe_json JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_saved_recipes_created_at
    ON saved_recipes (created_at DESC)
  `;

  schemaInitialized = true;
}
