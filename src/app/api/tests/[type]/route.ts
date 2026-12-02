import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { consumeUserQuota, getUserQuota } from "@/lib/quota";
import { addUserXp, evaluateStudentBadges } from "@/lib/badges";

const submitTestSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.number().int().positive(),
        selectedIndex: z.number().int().min(0).max(3),
      })
    )
    .min(1, "En az bir soru yanıtlanmalıdır."),
  durationSeconds: z.number().int().min(0).default(0),
});

async function checkPostTestUnlock(userId: number, allowAll: boolean, gradeLevelId: number | null) {
  const preRes = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM test_attempts WHERE user_id = $1 AND test_type = 'pre'`,
    [userId]
  );
  const preDone = Number(preRes.rows[0]?.count ?? 0) > 0;

  const contentTotalRes = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM topic_contents
     WHERE is_published = TRUE AND ($1::boolean = TRUE OR grade_level_id IS NULL OR grade_level_id = $2)`,
    [allowAll, gradeLevelId]
  );
  const totalContents = Number(contentTotalRes.rows[0]?.count ?? 0);

  const contentDoneRes = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM content_progress WHERE user_id = $1 AND status = 'completed'`,
    [userId]
  );
  const completedContents = Number(contentDoneRes.rows[0]?.count ?? 0);
  const requiredContents = Math.min(2, totalContents);

  const gameRes = await dbQuery<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM game_sessions WHERE user_id = $1`,
    [userId]
  );
  const gamesPlayed = Number(gameRes.rows[0]?.count ?? 0);

  return {
    unlocked: preDone && completedContents >= requiredContents && gamesPlayed >= 1,
    preDone,
    completedContents,
    requiredContents,
    gamesPlayed,
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ type: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { type } = await context.params;
    if (type !== "pre" && type !== "post") {
      return NextResponse.json({ error: "Geçersiz test türü." }, { status: 400 });
    }

    const quota = await getUserQuota(user.id);

    let unlockInfo = {
      unlocked: true,
      preDone: true,
      completedContents: 0,
      requiredContents: 2,
      gamesPlayed: 0,
    };

    if (type === "post" && user.role !== "admin") {
      unlockInfo = await checkPostTestUnlock(
        user.id,
        user.allowAllGrades,
        user.gradeLevelId
      );
    }

    const questionsRes = await dbQuery<{
      id: number;
      topic_id: number | null;
      topic_title: string | null;
      question_text: string;
      options: string[];
    }>(
      `SELECT q.id, q.topic_id, t.title AS topic_title, q.question_text, q.options
       FROM test_questions q
       LEFT JOIN topics t ON t.id = q.topic_id
       WHERE q.test_type = $1
         AND ($2::boolean = TRUE OR q.grade_level_id IS NULL OR q.grade_level_id = $3)
       ORDER BY q.id ASC`,
      [type, user.allowAllGrades || user.role === "admin", user.gradeLevelId]
    );

    const attemptsRes = await dbQuery<{
      id: number;
      score: number;
      correct_count: number;
      wrong_count: number;
      total_questions: number;
      duration_seconds: number;
      completed_at: string;
    }>(
      `SELECT id, score, correct_count, wrong_count, total_questions, duration_seconds, completed_at
       FROM test_attempts
       WHERE user_id = $1 AND test_type = $2
       ORDER BY completed_at DESC`,
      [user.id, type]
    );

    // Karşılaştırma verisi (ön test ilk puan & son test en son puan)
    const preFirstRes = await dbQuery<{ score: number; completed_at: string }>(
      `SELECT score, completed_at FROM test_attempts
       WHERE user_id = $1 AND test_type = 'pre'
       ORDER BY completed_at ASC LIMIT 1`,
      [user.id]
    );
    const postLatestRes = await dbQuery<{ score: number; completed_at: string }>(
      `SELECT score, completed_at FROM test_attempts
       WHERE user_id = $1 AND test_type = 'post'
       ORDER BY completed_at DESC LIMIT 1`,
      [user.id]
    );

    return NextResponse.json({
      testType: type,
      unlockInfo,
      quota,
      questions: unlockInfo.unlocked ? questionsRes.rows : [],
      attempts: attemptsRes.rows,
      comparison: {
        preScore: preFirstRes.rows[0]?.score ?? null,
        postScore: postLatestRes.rows[0]?.score ?? null,
        delta:
          preFirstRes.rows[0] && postLatestRes.rows[0]
            ? postLatestRes.rows[0].score - preFirstRes.rows[0].score
            : null,
      },
    });
  } catch (error) {
    console.error("Test GET error:", error);
    return NextResponse.json({ error: "Test verileri alınamadı." }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ type: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    const { type } = await context.params;
    if (type !== "pre" && type !== "post") {
      return NextResponse.json({ error: "Geçersiz test türü." }, { status: 400 });
    }

    if (type === "post" && user.role !== "admin") {
      const unlock = await checkPostTestUnlock(
        user.id,
        user.allowAllGrades,
        user.gradeLevelId
      );
      if (!unlock.unlocked) {
        return NextResponse.json(
          {
            error:
              "Son testi açmak için Ön Testi, en az 2 eğitim konusunu ve en az 1 oyunu tamamlamalısın.",
          },
          { status: 403 }
        );
      }
    }

    // Günlük kota kontrolü
    const quotaCheck = await consumeUserQuota(
      user.id,
      type === "pre" ? "Ön Test Tamamlama" : "Son Test Tamamlama"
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

    const body = await request.json();
    const parsed = submitTestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Geçersiz test yanıtı." },
        { status: 400 }
      );
    }

    const qRes = await dbQuery<{
      id: number;
      topic_id: number | null;
      question_text: string;
      options: string[];
      correct_index: number;
      explanation: string;
    }>(
      `SELECT id, topic_id, question_text, options, correct_index, explanation
       FROM test_questions
       WHERE test_type = $1
         AND ($2::boolean = TRUE OR grade_level_id IS NULL OR grade_level_id = $3)`,
      [type, user.allowAllGrades || user.role === "admin", user.gradeLevelId]
    );

    const questionMap = new Map(qRes.rows.map((q) => [q.id, q]));
    const answerMap = new Map(
      parsed.data.answers.map((a) => [a.questionId, a.selectedIndex])
    );

    let correctCount = 0;
    let wrongCount = 0;
    const detailedAnswers = qRes.rows.map((q) => {
      const selectedIndex = answerMap.get(q.id) ?? -1;
      const isCorrect = selectedIndex === q.correct_index;
      if (isCorrect) correctCount++;
      else wrongCount++;

      return {
        questionId: q.id,
        topicId: q.topic_id,
        questionText: q.question_text,
        selectedIndex,
        correctIndex: q.correct_index,
        isCorrect,
        explanation: q.explanation,
        options: q.options,
      };
    });

    const totalQuestions = qRes.rows.length;
    const score =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const attemptRes = await dbQuery<{ id: number; completed_at: string }>(
      `INSERT INTO test_attempts
        (user_id, test_type, grade_level_id, score, correct_count, wrong_count, total_questions, duration_seconds, answers_json)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
       RETURNING id, completed_at`,
      [
        user.id,
        type,
        user.gradeLevelId,
        score,
        correctCount,
        wrongCount,
        totalQuestions,
        parsed.data.durationSeconds,
        JSON.stringify(
          detailedAnswers.map((a) => ({
            questionId: a.questionId,
            topicId: a.topicId,
            selectedIndex: a.selectedIndex,
            correctIndex: a.correctIndex,
            isCorrect: a.isCorrect,
          }))
        ),
      ]
    );

    const xpEarned = type === "pre" ? 40 : 60 + Math.round(score * 0.4);
    await addUserXp(user.id, xpEarned);
    const newlyEarnedBadges = await evaluateStudentBadges(user.id);

    // Ön test ilk skoru karşılaştırma için
    const preFirstRes = await dbQuery<{ score: number }>(
      `SELECT score FROM test_attempts
       WHERE user_id = $1 AND test_type = 'pre'
       ORDER BY completed_at ASC LIMIT 1`,
      [user.id]
    );
    const preScore = preFirstRes.rows[0]?.score ?? null;

    return NextResponse.json({
      attemptId: attemptRes.rows[0].id,
      completedAt: attemptRes.rows[0].completed_at,
      score,
      correctCount,
      wrongCount,
      totalQuestions,
      xpEarned,
      newlyEarnedBadges,
      quota: quotaCheck.quota,
      detailedAnswers,
      comparison:
        type === "post" && preScore !== null
          ? {
              preScore,
              postScore: score,
              delta: score - preScore,
            }
          : null,
    });
  } catch (error) {
    console.error("Test POST error:", error);
    return NextResponse.json(
      { error: "Test değerlendirilirken bir hata oluştu." },
      { status: 500 }
    );
  }
}
