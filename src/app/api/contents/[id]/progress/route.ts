import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { consumeUserQuota } from "@/lib/quota";
import { addUserXp, evaluateStudentBadges } from "@/lib/badges";

const progressSchema = z.object({
  status: z.enum(["in_progress", "completed"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { id } = await context.params;
    const contentId = Number(id);
    if (!Number.isInteger(contentId) || contentId <= 0) {
      return NextResponse.json({ error: "Geçersiz içerik numarası." }, { status: 400 });
    }

    const body = await request.json();
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz ilerleme durumu." }, { status: 400 });
    }

    const existing = await dbQuery<{ status: string }>(
      `SELECT status FROM content_progress WHERE user_id = $1 AND topic_content_id = $2 LIMIT 1`,
      [user.id, contentId]
    );
    const wasCompleted = existing.rows[0]?.status === "completed";

    let quotaInfo = null;
    let xpEarned = 0;

    // İlk kez tamamlandığında günlük kota düşer ve XP verilir
    if (parsed.data.status === "completed" && !wasCompleted) {
      const quotaCheck = await consumeUserQuota(user.id, "Eğitim Konusu Tamamlama");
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
      quotaInfo = quotaCheck.quota;
      xpEarned = 30;
    }

    await dbQuery(
      `INSERT INTO content_progress (user_id, topic_content_id, status, completed_at, updated_at)
       VALUES ($1, $2, $3, CASE WHEN $3 = 'completed' THEN NOW() ELSE NULL END, NOW())
       ON CONFLICT (user_id, topic_content_id)
       DO UPDATE SET
         status = CASE WHEN content_progress.status = 'completed' THEN 'completed' ELSE EXCLUDED.status END,
         completed_at = CASE WHEN content_progress.completed_at IS NOT NULL THEN content_progress.completed_at
                             WHEN EXCLUDED.status = 'completed' THEN NOW() ELSE NULL END,
         updated_at = NOW()`,
      [user.id, contentId, parsed.data.status]
    );

    if (xpEarned > 0) {
      await addUserXp(user.id, xpEarned);
    }
    const newlyEarnedBadges = await evaluateStudentBadges(user.id);

    return NextResponse.json({
      message:
        parsed.data.status === "completed"
          ? "Eğitim konusu tamamlandı!"
          : "İlerleme kaydedildi.",
      status: parsed.data.status,
      xpEarned,
      newlyEarnedBadges,
      quota: quotaInfo,
    });
  } catch (error) {
    console.error("Content progress POST error:", error);
    return NextResponse.json(
      { error: "İlerleme kaydedilemedi." },
      { status: 500 }
    );
  }
}
