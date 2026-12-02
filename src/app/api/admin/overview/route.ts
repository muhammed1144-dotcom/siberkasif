import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { getIstanbulDateString } from "@/lib/quota";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Yönetici yetkisi gereklidir." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const gradeFilter = searchParams.get("gradeLevelId")
      ? Number(searchParams.get("gradeLevelId"))
      : null;
    const studentFilter = searchParams.get("studentId")
      ? Number(searchParams.get("studentId"))
      : null;

    const today = getIstanbulDateString();

    // Öğrenciler
    const studentsRes = await dbQuery<{
      id: number;
      username: string;
      email: string;
      grade_level_id: number | null;
      grade_name: string | null;
      daily_limit: number;
      xp_points: number;
      is_active: boolean;
      used_today: number;
      created_at: string;
    }>(
      `SELECT u.id, u.username, u.email, u.grade_level_id,
              g.name AS grade_name, u.daily_limit, u.xp_points, u.is_active,
              COALESCE(du.used_count, 0) AS used_today, u.created_at
       FROM users u
       LEFT JOIN grade_levels g ON g.id = u.grade_level_id
       LEFT JOIN daily_usage du ON du.user_id = u.id AND du.usage_date = $1
       WHERE u.role = 'student'
         AND ($2::int IS NULL OR u.grade_level_id = $2)
         AND ($3::int IS NULL OR u.id = $3)
       ORDER BY u.created_at DESC`,
      [today, gradeFilter, studentFilter]
    );

    const students = studentsRes.rows;
    const studentIds = students.map((s) => s.id);
    const totalStudents = students.length;

    // Sınıf dağılımı
    const gradeDistRes = await dbQuery<{ name: string; count: string }>(
      `SELECT COALESCE(g.name, 'Belirtilmemiş') AS name, COUNT(u.id)::text AS count
       FROM grade_levels g
       LEFT JOIN users u ON u.grade_level_id = g.id AND u.role = 'student'
       GROUP BY g.id, g.name, g.sort_order
       ORDER BY g.sort_order ASC`
    );

    // Tüm ön/son test kayıtları
    const attemptsRes = await dbQuery<{
      user_id: number;
      test_type: "pre" | "post";
      score: number;
      completed_at: string;
      answers_json: { topicId?: number | null; isCorrect?: boolean }[];
    }>(
      `SELECT user_id, test_type, score, completed_at, answers_json
       FROM test_attempts
       ORDER BY completed_at ASC`
    );

    const contentProgressRes = await dbQuery<{
      user_id: number;
      completed_count: string;
    }>(
      `SELECT user_id, COUNT(*)::text AS completed_count
       FROM content_progress
       WHERE status = 'completed'
       GROUP BY user_id`
    );

    const totalPublishedContentsRes = await dbQuery<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM topic_contents WHERE is_published = TRUE`
    );
    const totalPublishedContents = Math.max(
      1,
      Number(totalPublishedContentsRes.rows[0]?.count ?? 1)
    );

    const gamesRes = await dbQuery<{
      user_id: number;
      games_count: string;
      avg_accuracy: string;
      avg_score: string;
    }>(
      `SELECT user_id, COUNT(*)::text AS games_count,
              ROUND(AVG(accuracy_percent))::text AS avg_accuracy,
              ROUND(AVG(score))::text AS avg_score
       FROM game_sessions
       GROUP BY user_id`
    );

    const contentMap = new Map(
      contentProgressRes.rows.map((r) => [r.user_id, Number(r.completed_count)])
    );
    const gameMap = new Map(
      gamesRes.rows.map((r) => [
        r.user_id,
        {
          count: Number(r.games_count),
          avgAccuracy: Number(r.avg_accuracy),
          avgScore: Number(r.avg_score),
        },
      ])
    );

    const studentSet = new Set(studentIds);
    const filteredAttempts = attemptsRes.rows.filter((a) => studentSet.has(a.user_id));

    const preFirstByUser = new Map<number, number>();
    const postLatestByUser = new Map<number, number>();
    for (const a of filteredAttempts) {
      if (a.test_type === "pre" && !preFirstByUser.has(a.user_id)) {
        preFirstByUser.set(a.user_id, a.score);
      }
      if (a.test_type === "post") {
        postLatestByUser.set(a.user_id, a.score);
      }
    }

    const preCompletedCount = preFirstByUser.size;
    const postCompletedCount = postLatestByUser.size;
    const preAvg =
      preCompletedCount > 0
        ? Math.round(
            Array.from(preFirstByUser.values()).reduce((a, b) => a + b, 0) /
              preCompletedCount
          )
        : 0;
    const postAvg =
      postCompletedCount > 0
        ? Math.round(
            Array.from(postLatestByUser.values()).reduce((a, b) => a + b, 0) /
              postCompletedCount
          )
        : 0;

    let studentsWithGames = 0;
    let gameScoreSum = 0;
    let totalContentCompletedSum = 0;

    const studentReports = students.map((s) => {
      const preScore = preFirstByUser.get(s.id) ?? null;
      const postScore = postLatestByUser.get(s.id) ?? null;
      const completedContents = contentMap.get(s.id) ?? 0;
      const gInfo = gameMap.get(s.id);

      totalContentCompletedSum += completedContents;
      if (gInfo && gInfo.count > 0) {
        studentsWithGames++;
        gameScoreSum += gInfo.avgAccuracy;
      }

      return {
        id: s.id,
        username: s.username,
        email: s.email,
        gradeName: s.grade_name || "Belirtilmemiş",
        preScore,
        postScore,
        delta:
          preScore !== null && postScore !== null ? postScore - preScore : null,
        completedContents,
        contentCompletionPct: Math.min(
          100,
          Math.round((completedContents / totalPublishedContents) * 100)
        ),
        gamesPlayed: gInfo?.count ?? 0,
        avgGameAccuracy: gInfo?.avgAccuracy ?? 0,
        xpPoints: s.xp_points,
        usedToday: s.used_today,
        dailyLimit: s.daily_limit,
      };
    });

    // Konu bazlı başarı değişimi (ön test vs son test)
    const topicsRes = await dbQuery<{ id: number; title: string }>(
      `SELECT id, title FROM topics ORDER BY sort_order ASC`
    );
    const topicStats = topicsRes.rows.map((t) => {
      let preRight = 0,
        preTotal = 0,
        postRight = 0,
        postTotal = 0;
      for (const att of filteredAttempts) {
        for (const ans of att.answers_json || []) {
          if (ans.topicId === t.id) {
            if (att.test_type === "pre") {
              preTotal++;
              if (ans.isCorrect) preRight++;
            } else {
              postTotal++;
              if (ans.isCorrect) postRight++;
            }
          }
        }
      }
      return {
        topicId: t.id,
        topicTitle: t.title,
        preRate: preTotal > 0 ? Math.round((preRight / preTotal) * 100) : 0,
        postRate: postTotal > 0 ? Math.round((postRight / postTotal) * 100) : 0,
      };
    });

    return NextResponse.json({
      summary: {
        totalStudents,
        preCompletionRate:
          totalStudents > 0 ? Math.round((preCompletedCount / totalStudents) * 100) : 0,
        postCompletionRate:
          totalStudents > 0 ? Math.round((postCompletedCount / totalStudents) * 100) : 0,
        contentCompletionRate:
          totalStudents > 0
            ? Math.min(
                100,
                Math.round(
                  (totalContentCompletedSum / (totalStudents * totalPublishedContents)) * 100
                )
              )
            : 0,
        gameParticipationRate:
          totalStudents > 0 ? Math.round((studentsWithGames / totalStudents) * 100) : 0,
        avgGameAccuracy:
          studentsWithGames > 0 ? Math.round(gameScoreSum / studentsWithGames) : 0,
        preAvg,
        postAvg,
        avgDelta: preCompletedCount > 0 && postCompletedCount > 0 ? postAvg - preAvg : 0,
      },
      gradeDistribution: gradeDistRes.rows.map((g) => ({
        name: g.name,
        count: Number(g.count),
      })),
      topicStats,
      studentReports,
    });
  } catch (error) {
    console.error("Admin overview GET error:", error);
    return NextResponse.json(
      { error: "Yönetici rapor verileri alınamadı." },
      { status: 500 }
    );
  }
}
