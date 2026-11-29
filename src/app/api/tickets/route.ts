import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ensureNeonSchema, getSql, isDatabaseConfigured } from '@/lib/db/neon';
import { redactApiKeys } from '@/lib/security/keyValidator';
import { checkRateLimit, extractClientIp } from '@/lib/security/rateLimit';
import { jsonErrorResponse } from '@/lib/security/apiGuard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CreateTicketSchema = z.object({
  category: z.enum(['key_issue', 'recipe_bug', 'ui_bug', 'other']),
  summary: z.string().trim().min(3).max(1500),
  errorCode: z.string().trim().max(80).optional(),
  modelMode: z.string().trim().max(60).default('auto'),
  thinkingLevel: z.string().trim().max(20).default('medium'),
});

export async function POST(request: Request) {
  const ip = extractClientIp(request.headers);
  const rl = checkRateLimit('proxy', ip);
  if (!rl.allowed) {
    return jsonErrorResponse(
      429,
      'PROXY_RATE_LIMITED',
      `Превышен лимит запросов. Повторите через ${rl.retryAfterSeconds} сек.`,
      { retryAfterSeconds: rl.retryAfterSeconds },
      { 'Retry-After': String(rl.retryAfterSeconds) }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonErrorResponse(400, 'INVALID_JSON', 'Некорректное тело JSON-запроса.');
  }

  const parsed = CreateTicketSchema.safeParse(body);
  if (!parsed.success) {
    return jsonErrorResponse(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message || 'Проверьте поля обращения.'
    );
  }

  // Zero-Persistence гарантия: принудительно вырезаем любые AQ. / AIza* ключи перед записью в БД
  const safeSummary = redactApiKeys(parsed.data.summary);
  const safeErrorCode = parsed.data.errorCode ? redactApiKeys(parsed.data.errorCode) : null;
  const ticketId = `tkt_${crypto.randomUUID().slice(0, 8)}`;

  if (!isDatabaseConfigured()) {
    return jsonErrorResponse(
      503,
      'DB_NOT_CONFIGURED',
      'База данных Neon не подключена. Вы можете скопировать отчёт или отправить его по почте.'
    );
  }

  try {
    await ensureNeonSchema();
    const sql = getSql();
    await sql`
      INSERT INTO support_tickets (id, category, summary, error_code, model_mode, thinking_level)
      VALUES (
        ${ticketId},
        ${parsed.data.category},
        ${safeSummary},
        ${safeErrorCode},
        ${parsed.data.modelMode},
        ${parsed.data.thinkingLevel}
      )
    `;

    return NextResponse.json(
      {
        id: ticketId,
        saved: true,
      },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return jsonErrorResponse(
      503,
      'DB_WRITE_FAILED',
      'Не удалось сохранить обращение в Neon PostgreSQL. Попробуйте скопировать отчёт.'
    );
  }
}
