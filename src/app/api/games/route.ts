import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    if (user.role !== "admin") {
      const preRes = await dbQuery<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM test_attempts
         WHERE user_id = $1 AND test_type = 'pre'`,
        [user.id]
      );
      if (Number(preRes.rows[0]?.count ?? 0) === 0) {
        return NextResponse.json({
          locked: true,
          message:
            "Oyunlaştırılmış etkinliklere erişmek için önce Ön Testi tamamlamalısın.",
          items: [],
          sessions: [],
        });
      }
    }

    const itemsRes = await dbQuery<{
      id: number;
      game_type: string;
      topic_id: number | null;
      topic_title: string | null;
      title: string;
      payload: Record<string, unknown>;
      points: number;
    }>(
      `SELECT gi.id, gi.game_type, gi.topic_id, t.title AS topic_title,
              gi.title, gi.payload, gi.points
       FROM game_items gi
       LEFT JOIN topics t ON t.id = gi.topic_id
       WHERE gi.is_active = TRUE
         AND ($1::boolean = TRUE OR gi.grade_level_id IS NULL OR gi.grade_level_id = $2)
       ORDER BY gi.id ASC`,
      [user.allowAllGrades || user.role === "admin", user.gradeLevelId]
    );

    const sessionsRes = await dbQuery<{
      id: number;
      game_type: string;
      score: number;
      correct_count: number;
      wrong_count: number;
      accuracy_percent: number;
      duration_seconds: number;
      xp_earned: number;
      completed_at: string;
    }>(
      `SELECT id, game_type, score, correct_count, wrong_count,
              accuracy_percent, duration_seconds, xp_earned, completed_at
       FROM game_sessions
       WHERE user_id = $1
       ORDER BY completed_at DESC
       LIMIT 30`,
      [user.id]
    );

    return NextResponse.json({
      locked: false,
      items: itemsRes.rows,
      sessions: sessionsRes.rows,
    });
  } catch (error) {
    console.error("Games GET error:", error);
    return NextResponse.json(
      { error: "Oyun verileri yüklenemedi." },
      { status: 500 }
    );
  }
}
