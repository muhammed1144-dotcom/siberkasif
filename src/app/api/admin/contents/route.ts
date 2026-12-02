import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

function normalizeVideoUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = parsed.pathname.replace(/^\/+/, "").split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : trimmed;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname === "/watch") {
        const id = parsed.searchParams.get("v");
        return id ? `https://www.youtube.com/embed/${id}` : trimmed;
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        return id ? `https://www.youtube.com/embed/${id}` : trimmed;
      }
    }
  } catch {
    // Geçersiz URL ise olduğu gibi bırak
  }
  return trimmed;
}

const createContentSchema = z.object({
  topicId: z.coerce.number().int().positive().optional(),
  newTopicTitle: z.string().trim().optional(),
  newTopicSummary: z.string().trim().optional(),
  gradeLevelId: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3, "İçerik başlığı en az 3 karakter olmalıdır."),
  contentText: z.string().trim().min(10, "Açıklayıcı metin en az 10 karakter olmalıdır."),
  videoUrl: z.string().trim().default(""),
  infographicCaption: z.string().trim().default(""),
  estimatedMinutes: z.coerce.number().int().min(1).max(120).default(10),
});

const updateContentSchema = z.object({
  id: z.coerce.number().int().positive("Geçersiz içerik ID."),
  gradeLevelId: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3, "İçerik başlığı en az 3 karakter olmalıdır."),
  contentText: z.string().trim().min(10, "Açıklayıcı metin en az 10 karakter olmalıdır."),
  videoUrl: z.string().trim().default(""),
  infographicCaption: z.string().trim().default(""),
  estimatedMinutes: z.coerce.number().int().min(1).max(120).default(10),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  const topicsRes = await dbQuery(`SELECT * FROM topics ORDER BY sort_order ASC, id ASC`);
  const contentsRes = await dbQuery(
    `SELECT tc.*, t.title AS topic_title, g.name AS grade_level_name
     FROM topic_contents tc
     JOIN topics t ON t.id = tc.topic_id
     LEFT JOIN grade_levels g ON g.id = tc.grade_level_id
     ORDER BY t.sort_order ASC, tc.id DESC`
  );

  return NextResponse.json({ topics: topicsRes.rows, contents: contentsRes.rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  const body = await request.json();
  const parsed = createContentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Geçersiz içerik verisi." },
      { status: 400 }
    );
  }

  let topicId = parsed.data.topicId;
  if (!topicId) {
    if (!parsed.data.newTopicTitle || parsed.data.newTopicTitle.length < 3) {
      return NextResponse.json(
        { error: "Mevcut bir konu seçin veya yeni konu başlığı girin." },
        { status: 400 }
      );
    }
    const slug =
      parsed.data.newTopicTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
      "-" +
      Date.now().toString().slice(-4);

    const newTopic = await dbQuery<{ id: number }>(
      `INSERT INTO topics (slug, title, summary, icon, sort_order)
       VALUES ($1, $2, $3, 'shield', 50) RETURNING id`,
      [slug, parsed.data.newTopicTitle, parsed.data.newTopicSummary || parsed.data.title]
    );
    topicId = newTopic.rows[0].id;
  }

  const res = await dbQuery(
    `INSERT INTO topic_contents
      (topic_id, grade_level_id, title, content_text, video_url, infographic_caption, estimated_minutes, is_published)
     VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
     RETURNING *`,
    [
      topicId,
      parsed.data.gradeLevelId ?? null,
      parsed.data.title,
      parsed.data.contentText,
      normalizeVideoUrl(parsed.data.videoUrl),
      parsed.data.infographicCaption,
      parsed.data.estimatedMinutes,
    ]
  );

  return NextResponse.json({ content: res.rows[0] }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  const body = await request.json();
  const parsed = updateContentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Geçersiz güncelleme verisi." },
      { status: 400 }
    );
  }

  const res = await dbQuery(
    `UPDATE topic_contents
     SET grade_level_id = $2,
         title = $3,
         content_text = $4,
         video_url = $5,
         infographic_caption = $6,
         estimated_minutes = $7
     WHERE id = $1
     RETURNING *`,
    [
      parsed.data.id,
      parsed.data.gradeLevelId ?? null,
      parsed.data.title,
      parsed.data.contentText,
      normalizeVideoUrl(parsed.data.videoUrl),
      parsed.data.infographicCaption,
      parsed.data.estimatedMinutes,
    ]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Eğitim içeriği bulunamadı." }, { status: 404 });
  }

  return NextResponse.json({
    message: "Eğitim içeriği güncellendi.",
    content: res.rows[0],
  });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Geçersiz içerik ID." }, { status: 400 });
  }
  await dbQuery(`DELETE FROM topic_contents WHERE id = $1`, [id]);
  return NextResponse.json({ message: "Eğitim içeriği silindi." });
}
