import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL.trim();
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) {
    throw new Error('.env.local not found and DATABASE_URL is not set');
  }
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('DATABASE_URL=')) {
      return trimmed.slice('DATABASE_URL='.length).replace(/^["']|["']$/g, '').trim();
    }
  }
  throw new Error('DATABASE_URL not found in .env.local');
}

async function main() {
  const url = readDatabaseUrl();
  const sql = neon(url);
  const schemaPath = path.resolve(process.cwd(), 'db/schema.sql');
  const raw = fs.readFileSync(schemaPath, 'utf8');
  const statements = raw
    .split(';')
    .map((s) => s.replace(/--.*$/gm, '').trim())
    .filter(Boolean);

  for (const stmt of statements) {
    await sql.query(stmt);
  }

  const tables = await sql.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
  );
  console.log('Neon PostgreSQL tables ready:', tables.map((r) => r.table_name).join(', '));
}

main().catch((err) => {
  console.error('Schema init failed:', err.message);
  process.exit(1);
});
