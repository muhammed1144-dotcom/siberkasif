import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

const gradeSchema = z.object({
  name: z.string().trim().min(2, "Sınıf adı en az 2 karakter olmalıdır."),
  code: z.string().trim().min(1, "Kod zorunludur."),
  description: z.string().trim().default(""),
  sortOrder: z.coerce.number().int().default(10),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const res = await dbQuery(
    `SELECT g.*, COUNT(u.id)::int AS student_count
     FROM grade_levels g
     LEFT JOIN users u ON u.grade_level_id = g.id AND u.role = 'student'
     GROUP BY g.id
     ORDER BY g.sort_order ASC, g.id ASC`
  );
  return NextResponse.json({ grades: res.rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const body = await request.json();
  const parsed = gradeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Geçersiz sınıf verisi." },
      { status: 400 }
    );
  }
  try {
    const res = await dbQuery(
      `INSERT INTO grade_levels (name, code, description, sort_order)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [parsed.data.name, parsed.data.code, parsed.data.description, parsed.data.sortOrder]
    );
    return NextResponse.json({ grade: res.rows[0] }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Bu sınıf adı veya kodu zaten mevcut." },
      { status: 409 }
    );
  }
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Geçersiz sınıf ID." }, { status: 400 });
  }
  await dbQuery(`DELETE FROM grade_levels WHERE id = $1`, [id]);
  return NextResponse.json({ message: "Sınıf seviyesi silindi." });
}
