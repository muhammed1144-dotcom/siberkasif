import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }

    // Ön test kontrolü (öğrenciler için zorunlu)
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
            "Eğitim içeriklerine erişmeden önce başlangıç düzeyini ölçmek için Ön Testi tamamlamalısın.",
          contents: [],
        });
      }
    }

    const res = await dbQuery<{
      id: number;
      topic_id: number;
      topic_title: string;
      topic_summary: string;
      topic_icon: string;
      grade_level_id: number | null;
      grade_level_name: string | null;
      title: string;
      content_text: string;
      video_url: string;
      infographic_url: string;
      infographic_caption: string;
      presentation_slides: { title: string; bullets: string[] }[];
      case_study: {
        title: string;
        scenario: string;
        question: string;
        explanation: string;
      } | null;
      interactive_check: {
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      } | null;
      estimated_minutes: number;
      progress_status: "not_started" | "in_progress" | "completed" | null;
      completed_at: string | null;
    }>(
      `SELECT tc.id, tc.topic_id, t.title AS topic_title, t.summary AS topic_summary,
              t.icon AS topic_icon, tc.grade_level_id, g.name AS grade_level_name,
              tc.title, tc.content_text, tc.video_url, tc.infographic_url,
              tc.infographic_caption, tc.presentation_slides, tc.case_study,
              tc.interactive_check, tc.estimated_minutes,
              cp.status AS progress_status, cp.completed_at
       FROM topic_contents tc
       JOIN topics t ON t.id = tc.topic_id
       LEFT JOIN grade_levels g ON g.id = tc.grade_level_id
       LEFT JOIN content_progress cp ON cp.topic_content_id = tc.id AND cp.user_id = $1
       WHERE tc.is_published = TRUE
         AND ($2::boolean = TRUE OR tc.grade_level_id IS NULL OR tc.grade_level_id = $3)
       ORDER BY t.sort_order ASC, tc.id ASC`,
      [user.id, user.allowAllGrades || user.role === "admin", user.gradeLevelId]
    );

    return NextResponse.json({
      locked: false,
      contents: res.rows.map((r) => ({
        ...r,
        progress_status: r.progress_status || "not_started",
      })),
    });
  } catch (error) {
    console.error("Contents GET error:", error);
    return NextResponse.json(
      { error: "Eğitim içerikleri yüklenemedi." },
      { status: 500 }
    );
  }
}
