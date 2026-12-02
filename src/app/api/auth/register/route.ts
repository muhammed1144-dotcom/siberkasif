import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { dbQuery } from "@/lib/db";
import { setSessionCookie, signSessionToken } from "@/lib/auth";

const registerSchema = z.object({
  email: z.string().trim().email("Geçerli bir e-posta adresi girin."),
  username: z
    .string()
    .trim()
    .min(3, "Kullanıcı adı en az 3 karakter olmalıdır.")
    .max(30, "Kullanıcı adı en fazla 30 karakter olabilir.")
    .regex(
      /^[a-zA-Z0-9_.-]+$/,
      "Kullanıcı adı yalnızca harf, rakam, nokta, tire ve alt çizgi içerebilir."
    )
    .optional()
    .or(z.literal("")),
  password: z
    .string()
    .min(6, "Parola en az 6 karakter olmalıdır.")
    .max(100, "Parola çok uzun."),
  gradeLevelId: z.coerce.number().int().positive("Lütfen sınıf seviyenizi seçin."),
});

function generateAnonymousUsername(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `kasif_${num}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Geçersiz kayıt verisi." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const gradeLevelId = parsed.data.gradeLevelId;
    let username = parsed.data.username?.trim() || generateAnonymousUsername();

    // Sınıf seviyesi geçerli mi?
    const gradeCheck = await dbQuery<{ id: number }>(
      `SELECT id FROM grade_levels WHERE id = $1 LIMIT 1`,
      [gradeLevelId]
    );
    if (gradeCheck.rows.length === 0) {
      return NextResponse.json(
        { error: "Seçilen sınıf seviyesi bulunamadı." },
        { status: 400 }
      );
    }

    // E-posta benzersiz mi?
    const emailCheck = await dbQuery<{ id: number }>(
      `SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1`,
      [email]
    );
    if (emailCheck.rows.length > 0) {
      return NextResponse.json(
        { error: "Bu e-posta adresi zaten kayıtlı." },
        { status: 409 }
      );
    }

    // Kullanıcı adı benzersiz mi?
    const userCheck = await dbQuery<{ id: number }>(
      `SELECT id FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1`,
      [username]
    );
    if (userCheck.rows.length > 0) {
      if (parsed.data.username?.trim()) {
        return NextResponse.json(
          { error: "Bu kullanıcı adı zaten kullanılıyor. Başka bir rumuz seçin." },
          { status: 409 }
        );
      }
      username = `${generateAnonymousUsername()}_${Date.now().toString().slice(-3)}`;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const defaultDailyLimit = Number(process.env.DAILY_USAGE_LIMIT || 20);

    const insertRes = await dbQuery<{
      id: number;
      email: string;
      username: string;
      role: "student";
    }>(
      `INSERT INTO users (email, username, password_hash, role, grade_level_id, daily_limit)
       VALUES ($1, $2, $3, 'student', $4, $5)
       RETURNING id, email, username, role`,
      [email, username, passwordHash, gradeLevelId, defaultDailyLimit]
    );

    const newUser = insertRes.rows[0];
    const token = await signSessionToken({
      userId: newUser.id,
      role: newUser.role,
      username: newUser.username,
    });
    await setSessionCookie(token);

    return NextResponse.json(
      {
        message: "Kayıt başarılı! SiberKaşif'e hoş geldin.",
        user: newUser,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register POST error:", error);
    return NextResponse.json(
      { error: "Kayıt işlemi sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}
