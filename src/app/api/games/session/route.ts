import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { consumeUserQuota } from "@/lib/quota";
import { addUserXp, evaluateStudentBadges } from "@/lib/badges";

const sessionSchema = z.object({
  gameType: z.enum([
    "quiz",
    "threat_detect",
    "password_strength",
    "scenario",
    "mission",
  ]),
  score: z.number().int().min(0),
  correctCount: z.number().int().min(0),
  wrongCount: z.number().int().min(0),
  durationSeconds: z.number().int().min(0).default(0),
  details: z.record(z.unknown()).optional(),
});

const gameLabels: Record<string, string> = {
  quiz: "Siber Bilgi Yarışması",
  threat_detect: "Tehdit Tespit Oyunu",
  password_strength: "Güçlü Parola Oyunu",
  scenario: "Senaryo Karar Oyunu",
  mission: "Dijital Güvenlik Görevleri",
};

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = sessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Geçersiz oyun oturum verisi." },
        { status: 400 }
      );
    }

    const quotaCheck = await consumeUserQuota(
      user.id,
      gameLabels[parsed.data.gameType] || "Oyun Etkinliği"
    );
    if (!quotaCheck.allowed) {
      return NextResponse.json(
        {
          error:
            "Günlük kullanım limitiniz doldu. Yeni haklarınız yarın otomatik olarak tanımlanacaktır.",
          quotaExceeded: true,
          quota: quotaCheck.quota,
        },
        { status: 429 }
      );
    }

    const total = parsed.data.correctCount + parsed.data.wrongCount;
    const accuracyPercent =
      total > 0 ? Math.round((parsed.data.correctCount / total) * 100) : 0;
    const xpEarned = Math.max(15, Math.round(parsed.data.score * 0.5) + 15);

    const insertRes = await dbQuery<{ id: number; completed_at: string }>(
      `INSERT INTO game_sessions
        (user_id, game_type, score, correct_count, wrong_count, accuracy_percent, duration_seconds, xp_earned, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
       RETURNING id, completed_at`,
      [
        user.id,
        parsed.data.gameType,
        parsed.data.score,
        parsed.data.correctCount,
        parsed.data.wrongCount,
        accuracyPercent,
        parsed.data.durationSeconds,
        xpEarned,
        JSON.stringify(parsed.data.details || {}),
      ]
    );

    await addUserXp(user.id, xpEarned);
    const newlyEarnedBadges = await evaluateStudentBadges(user.id);

    return NextResponse.json({
      sessionId: insertRes.rows[0].id,
      completedAt: insertRes.rows[0].completed_at,
      accuracyPercent,
      xpEarned,
      newlyEarnedBadges,
      quota: quotaCheck.quota,
    });
  } catch (error) {
    console.error("Game session POST error:", error);
    return NextResponse.json(
      { error: "Oyun sonucu kaydedilemedi." },
      { status: 500 }
    );
  }
}
