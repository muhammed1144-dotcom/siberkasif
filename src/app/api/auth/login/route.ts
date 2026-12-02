import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { dbQuery } from "@/lib/db";
import { setSessionCookie, signSessionToken } from "@/lib/auth";

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "E-posta veya kullanıcı adı zorunludur."),
  password: z.string().min(1, "Parola zorunludur."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Geçersiz giriş bilgisi." },
        { status: 400 }
      );
    }

    const identifier = parsed.data.identifier.toLowerCase();

    const res = await dbQuery<{
      id: number;
      email: string;
      username: string;
      password_hash: string;
      role: "admin" | "student";
      is_active: boolean;
    }>(
      `SELECT id, email, username, password_hash, role, is_active
       FROM users
       WHERE LOWER(email) = $1 OR LOWER(username) = $1
       LIMIT 1`,
      [identifier]
    );

    const user = res.rows[0];
    if (!user) {
      return NextResponse.json(
        { error: "E-posta/kullanıcı adı veya parola hatalı." },
        { status: 401 }
      );
    }

    if (!user.is_active) {
      return NextResponse.json(
        { error: "Hesabınız yönetici tarafından pasifleştirilmiştir." },
        { status: 403 }
      );
    }

    const valid = await bcrypt.compare(parsed.data.password, user.password_hash);
    if (!valid) {
      return NextResponse.json(
        { error: "E-posta/kullanıcı adı veya parola hatalı." },
        { status: 401 }
      );
    }

    const token = await signSessionToken({
      userId: user.id,
      role: user.role,
      username: user.username,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      message: "Giriş başarılı.",
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login POST error:", error);
    return NextResponse.json(
      { error: "Giriş sırasında bir hata oluştu." },
      { status: 500 }
    );
  }
}
