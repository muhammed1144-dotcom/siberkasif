import { dbQuery } from "./db";

export async function awardBadge(userId: number, badgeCode: string): Promise<boolean> {
  const badgeRes = await dbQuery<{ id: number }>(
    `SELECT id FROM badges WHERE code = $1 LIMIT 1`,
    [badgeCode]
  );
  const badgeId = badgeRes.rows[0]?.id;
  if (!badgeId) return false;

  const insertRes = await dbQuery(
    `INSERT INTO user_badges (user_id, badge_id)
     VALUES ($1, $2) ON CONFLICT (user_id, badge_id) DO NOTHING`,
    [userId, badgeId]
  );
  return insertRes.rowCount > 0;
}

export async function addUserXp(userId: number, xp: number): Promise<void> {
  if (xp <= 0) return;
  await dbQuery(`UPDATE users SET xp_points = xp_points + $1 WHERE id = $2`, [
    xp,
    userId,
  ]);
}

export async function evaluateStudentBadges(userId: number): Promise<string[]> {
  const newlyEarned: string[] = [];

  // Ön test tamamlandı mı?
  const preRes = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM test_attempts WHERE user_id = $1 AND test_type = 'pre'`,
    [userId]
  );
  if (Number(preRes.rows[0]?.count ?? 0) > 0) {
    if (await awardBadge(userId, "first_step")) newlyEarned.push("first_step");
  }

  // Son test tamamlandı mı?
  const postRes = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM test_attempts WHERE user_id = $1 AND test_type = 'post'`,
    [userId]
  );
  if (Number(postRes.rows[0]?.count ?? 0) > 0) {
    if (await awardBadge(userId, "cyber_graduate")) newlyEarned.push("cyber_graduate");
  }

  // Tamamlanan eğitim sayısı
  const completedRes = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM content_progress WHERE user_id = $1 AND status = 'completed'`,
    [userId]
  );
  const completedCount = Number(completedRes.rows[0]?.count ?? 0);
  if (completedCount >= 3) {
    if (await awardBadge(userId, "knowledge_seeker")) newlyEarned.push("knowledge_seeker");
  }

  const totalTopicsRes = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM topic_contents WHERE is_published = TRUE`
  );
  const totalContents = Number(totalTopicsRes.rows[0]?.count ?? 0);
  if (totalContents > 0 && completedCount >= totalContents) {
    if (await awardBadge(userId, "master_scholar")) newlyEarned.push("master_scholar");
  }

  // Oyun rozetleri
  const threatRes = await dbQuery<{ max_acc: number | null }>(
    `SELECT MAX(accuracy_percent) AS max_acc FROM game_sessions WHERE user_id = $1 AND game_type = 'threat_detect'`,
    [userId]
  );
  if ((threatRes.rows[0]?.max_acc ?? 0) >= 80) {
    if (await awardBadge(userId, "threat_hunter")) newlyEarned.push("threat_hunter");
  }

  const passRes = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM game_sessions WHERE user_id = $1 AND game_type = 'password_strength'`,
    [userId]
  );
  if (Number(passRes.rows[0]?.count ?? 0) > 0) {
    if (await awardBadge(userId, "password_guardian")) newlyEarned.push("password_guardian");
  }

  const missionRes = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM game_sessions WHERE user_id = $1 AND game_type = 'mission'`,
    [userId]
  );
  if (Number(missionRes.rows[0]?.count ?? 0) > 0) {
    if (await awardBadge(userId, "mission_hero")) newlyEarned.push("mission_hero");
  }

  return newlyEarned;
}

export function calculateLevel(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const levels = [
    { min: 0, title: "Dijital Çırak" },
    { min: 100, title: "Siber Gözcü" },
    { min: 250, title: "Güvenlik Kaşifi" },
    { min: 450, title: "Tehdit Avcısı" },
    { min: 700, title: "Siber Muhafız" },
    { min: 1000, title: "Baş SiberKaşif" },
  ];

  let idx = 0;
  for (let i = 0; i < levels.length; i++) {
    if (xp >= levels[i].min) idx = i;
  }

  const currentMin = levels[idx].min;
  const nextMin = levels[idx + 1]?.min ?? currentMin + 500;
  const progressPercent = Math.min(
    100,
    Math.round(((xp - currentMin) / Math.max(1, nextMin - currentMin)) * 100)
  );

  return {
    level: idx + 1,
    title: levels[idx].title,
    currentLevelXp: xp - currentMin,
    nextLevelXp: nextMin - currentMin,
    progressPercent,
  };
}
