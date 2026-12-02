import { dbQuery } from "./db";

export interface QuotaStatus {
  used: number;
  limit: number;
  remaining: number;
  usageDate: string;
  isExceeded: boolean;
  periodLabel: string;
}

export function getIstanbulDateString(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date());
}

export async function getUserQuota(userId: number): Promise<QuotaStatus> {
  const usageDate = getIstanbulDateString();

  const userRes = await dbQuery<{ daily_limit: number }>(
    `SELECT daily_limit FROM users WHERE id = $1 LIMIT 1`,
    [userId]
  );
  const defaultLimit = Number(process.env.DAILY_USAGE_LIMIT || 20);
  const limit = userRes.rows[0]?.daily_limit ?? defaultLimit;

  const usageRes = await dbQuery<{ used_count: number }>(
    `SELECT used_count FROM daily_usage WHERE user_id = $1 AND usage_date = $2 LIMIT 1`,
    [userId, usageDate]
  );
  const used = usageRes.rows[0]?.used_count ?? 0;
  const remaining = Math.max(0, limit - used);

  return {
    used,
    limit,
    remaining,
    usageDate,
    isExceeded: used >= limit,
    periodLabel: "Günlük",
  };
}

export async function consumeUserQuota(
  userId: number,
  actionName: string
): Promise<{ allowed: boolean; quota: QuotaStatus }> {
  const current = await getUserQuota(userId);
  if (current.isExceeded) {
    return { allowed: false, quota: current };
  }

  await dbQuery(
    `INSERT INTO daily_usage (user_id, usage_date, used_count, last_action, updated_at)
     VALUES ($1, $2, 1, $3, NOW())
     ON CONFLICT (user_id, usage_date)
     DO UPDATE SET used_count = daily_usage.used_count + 1,
                   last_action = EXCLUDED.last_action,
                   updated_at = NOW()`,
    [userId, current.usageDate, actionName]
  );

  const updated = await getUserQuota(userId);
  return { allowed: true, quota: updated };
}
