import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { dbQuery } from "@/lib/db";
import { getIstanbulDateString } from "@/lib/quota";

const createStudentSchema = z.object({
  email: z.string().trim().email("Geçerli bir e-posta adresi girin."),
  username: z.string().trim().min(3, "Kullanıcı adı en az 3 karakter olmalıdır."),
  password: z.string().min(6, "Parola en az 6 karakter olmalıdır."),
  gradeLevelId: z.coerce.number().int().positive(),
  dailyLimit: z.coerce.number().int().min(1).max(500).default(20),
});

const updateStudentSchema = z.object({
  id: z.coerce.number().int().positive(),
  gradeLevelId: z.coerce.number().int().positive().nullable().optional(),
  dailyLimit: z.coerce.number().int().min(1).max(500).optional(),
  allowAllGrades: z.boolean().optional(),
  isActive: z.boolean().optional(),
  resetTodayQuota: z.boolean().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  const today = getIstanbulDateString();
  const res = await dbQuery(
    `SELECT u.id, u.email, u.username, u.grade_level_id, g.name AS grade_name,
            u.allow_all_grades, u.daily_limit, u.xp_points, u.is_active,
            COALESCE(du.used_count, 0) AS used_today, u.created_at
     FROM users u
     LEFT JOIN grade_levels g ON g.id = u.grade_level_id
     LEFT JOIN daily_usage du ON du.user_id = u.id AND du.usage_date = $1
     WHERE u.role = 'student'
     ORDER BY u.id DESC`,
    [today]
  );
  return NextResponse.json({ students: res.rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = createStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Geçersiz öğrenci verisi." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const res = await dbQuery(
      `INSERT INTO users (email, username, password_hash, role, grade_level_id, daily_limit)
       VALUES ($1, $2, $3, 'student', $4, $5)
       RETURNING id, email, username, grade_level_id, daily_limit`,
      [
        parsed.data.email.toLowerCase(),
        parsed.data.username,
        passwordHash,
        parsed.data.gradeLevelId,
        parsed.data.dailyLimit,
      ]
    );
    return NextResponse.json({ student: res.rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Admin create student error:", error);
    return NextResponse.json(
      { error: "Öğrenci oluşturulamadı (e-posta veya kullanıcı adı mevcut olabilir)." },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  const body = await request.json();
  const parsed = updateStudentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz güncelleme verisi." }, { status: 400 });
  }

  const { id, gradeLevelId, dailyLimit, allowAllGrades, isActive, resetTodayQuota } =
    parsed.data;

  await dbQuery(
    `UPDATE users
     SET grade_level_id = COALESCE($2, grade_level_id),
         daily_limit = COALESCE($3, daily_limit),
         allow_all_grades = COALESCE($4, allow_all_grades),
         is_active = COALESCE($5, is_active)
     WHERE id = $1 AND role = 'student'`,
    [
      id,
      gradeLevelId ?? null,
      dailyLimit ?? null,
      allowAllGrades ?? null,
      isActive ?? null,
    ]
  );

  if (resetTodayQuota) {
    const today = getIstanbulDateString();
    await dbQuery(
      `DELETE FROM daily_usage WHERE user_id = $1 AND usage_date = $2`,
      [id, today]
    );
  }

  return NextResponse.json({ message: "Öğrenci hesabı güncellendi." });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Geçersiz öğrenci ID." }, { status: 400 });
  }

  await dbQuery(`DELETE FROM users WHERE id = $1 AND role = 'student'`, [id]);
  return NextResponse.json({ message: "Öğrenci hesabı silindi." });
}
