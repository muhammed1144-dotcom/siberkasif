import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

const createGameItemSchema = z.object({
  gameType: z.enum(["quiz", "threat_detect", "password_strength", "scenario", "mission"]),
  gradeLevelId: z.coerce.number().int().positive().nullable().optional(),
  topicId: z.coerce.number().int().positive().nullable().optional(),
  title: z.string().trim().min(3, "Başlık en az 3 karakter olmalıdır."),
  points: z.coerce.number().int().min(5).max(200).default(20),
  payload: z.record(z.unknown()),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const res = await dbQuery(
    `SELECT gi.*, t.title AS topic_title, g.name AS grade_level_name
     FROM game_items gi
     LEFT JOIN topics t ON t.id = gi.topic_id
     LEFT JOIN grade_levels g ON g.id = gi.grade_level_id
     ORDER BY gi.game_type ASC, gi.id DESC`
  );
  return NextResponse.json({ items: res.rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const body = await request.json();
  const parsed = createGameItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Geçersiz oyun içeriği." },
      { status: 400 }
    );
  }
  const res = await dbQuery(
    `INSERT INTO game_items (game_type, grade_level_id, topic_id, title, payload, points, is_active)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, TRUE)
     RETURNING *`,
    [
      parsed.data.gameType,
      parsed.data.gradeLevelId ?? null,
      parsed.data.topicId ?? null,
      parsed.data.title,
      JSON.stringify(parsed.data.payload),
      parsed.data.points,
    ]
  );
  return NextResponse.json({ item: res.rows[0] }, { status: 201 });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const body = await request.json();
  const id = Number(body.id);
  const isActive = Boolean(body.isActive);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Geçersiz öğe ID." }, { status: 400 });
  }
  await dbQuery(`UPDATE game_items SET is_active = $2 WHERE id = $1`, [id, isActive]);
  return NextResponse.json({ message: "Oyun içeriği güncellendi." });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Geçersiz öğe ID." }, { status: 400 });
  }
  await dbQuery(`DELETE FROM game_items WHERE id = $1`, [id]);
  return NextResponse.json({ message: "Oyun içeriği silindi." });
}
