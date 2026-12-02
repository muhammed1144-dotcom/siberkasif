import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserQuota } from "@/lib/quota";
import { dbQuery } from "@/lib/db";
import { calculateLevel } from "@/lib/badges";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const quota = await getUserQuota(user.id);
    const level = calculateLevel(user.xpPoints);

    // Öğrenme aşamaları özeti
    const preTestRes = await dbQuery<{ id: number; score: number; completed_at: string }>(
      `SELECT id, score, completed_at FROM test_attempts
       WHERE user_id = $1 AND test_type = 'pre'
       ORDER BY completed_at ASC`,
      [user.id]
    );
    const postTestRes = await dbQuery<{ id: number; score: number; completed_at: string }>(
      `SELECT id, score, completed_at FROM test_attempts
       WHERE user_id = $1 AND test_type = 'post'
       ORDER BY completed_at DESC`,
      [user.id]
    );

    const contentTotalRes = await dbQuery<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM topic_contents
       WHERE is_published = TRUE
         AND ($1::boolean = TRUE OR grade_level_id IS NULL OR grade_level_id = $2)`,
      [user.allowAllGrades || user.role === "admin", user.gradeLevelId]
    );

    const contentDoneRes = await dbQuery<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM content_progress cp
       JOIN topic_contents tc ON tc.id = cp.topic_content_id
       WHERE cp.user_id = $1 AND cp.status = 'completed' AND tc.is_published = TRUE`,
      [user.id]
    );

    const gameRes = await dbQuery<{
      count: string;
      avg_score: string | null;
      total_xp: string | null;
    }>(
      `SELECT COUNT(*)::text AS count,
              ROUND(AVG(accuracy_percent))::text AS avg_score,
              COALESCE(SUM(xp_earned), 0)::text AS total_xp
       FROM game_sessions
       WHERE user_id = $1`,
      [user.id]
    );

    const badgesRes = await dbQuery<{
      code: string;
      name: string;
      description: string;
      icon: string;
      color: string;
      earned_at: string;
    }>(
      `SELECT b.code, b.name, b.description, b.icon, b.color, ub.earned_at
       FROM user_badges ub
       JOIN badges b ON b.id = ub.badge_id
       WHERE ub.user_id = $1
       ORDER BY ub.earned_at DESC`,
      [user.id]
    );

    const preTestCompleted = preTestRes.rows.length > 0;
    const completedContents = Number(contentDoneRes.rows[0]?.count ?? 0);
    const totalContents = Number(contentTotalRes.rows[0]?.count ?? 0);
    const gamesPlayed = Number(gameRes.rows[0]?.count ?? 0);

    // Son test kilidi: Ön test + en az 2 eğitim konusu + en az 1 oyun
    const postTestUnlocked =
      preTestCompleted && completedContents >= Math.min(2, totalContents) && gamesPlayed >= 1;

    return NextResponse.json({
      user,
      quota,
      level,
      badges: badgesRes.rows,
      journey: {
        preTestCompleted,
        preTestFirstScore: preTestRes.rows[0]?.score ?? null,
        preTestAttempts: preTestRes.rows.length,
        completedContents,
        totalContents,
        gamesPlayed,
        avgGameAccuracy: Number(gameRes.rows[0]?.avg_score ?? 0),
        postTestUnlocked,
        postTestCompleted: postTestRes.rows.length > 0,
        postTestLatestScore: postTestRes.rows[0]?.score ?? null,
        postTestAttempts: postTestRes.rows.length,
      },
    });
  } catch (error) {
    console.error("Auth ME error:", error);
    return NextResponse.json(
      { error: "Oturum bilgileri alınamadı." },
      { status: 500 }
    );
  }
}
