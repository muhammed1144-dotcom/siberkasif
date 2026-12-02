import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "siberkasif_session";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "siberkasif-dev-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isStudentRoute = pathname.startsWith("/panel");
  const isAdminRoute = pathname.startsWith("/admin");

  if (!isStudentRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    const loginUrl = new URL("/giris", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const role = payload.role;

    if (isAdminRoute && role !== "admin") {
      return NextResponse.redirect(new URL("/panel", request.url));
    }

    return NextResponse.next();
  } catch {
    const loginUrl = new URL("/giris", request.url);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: ["/panel/:path*", "/admin/:path*"],
};
