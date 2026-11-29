import { NextResponse } from 'next/server';
import { ensureNeonSchema, getSql, isDatabaseConfigured } from '@/lib/db/neon';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        status: 'unconfigured',
        provider: 'neon',
        message: 'DATABASE_URL не задана.',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const startedAt = Date.now();
  try {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`SELECT NOW() AS server_time`;
    const ticketCountRows = await sql`SELECT COUNT(*)::int AS total FROM support_tickets`;

    return NextResponse.json(
      {
        status: 'ok',
        provider: 'neon',
        latencyMs: Math.max(1, Date.now() - startedAt),
        serverTime: rows[0]?.server_time ?? null,
        ticketsCount: ticketCountRows[0]?.total ?? 0,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      {
        status: 'error',
        provider: 'neon',
        message: 'Не удалось подключиться к Neon PostgreSQL.',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
