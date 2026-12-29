import { NextResponse, type NextRequest } from "next/server";
import { readToken, SESSION_COOKIE } from "@/lib/auth";

export function proxy(request: NextRequest) {
  // dipakai CLI itstrack, bukan browser; route-nya memeriksa key sendiri
  if (request.nextUrl.pathname.startsWith("/api/itstrack/")) return NextResponse.next();

  const loggedIn = readToken(request.cookies.get(SESSION_COOKIE)?.value) !== null;
  const onLogin = request.nextUrl.pathname === "/login";

  if (!loggedIn && !onLogin) return NextResponse.redirect(new URL("/login", request.url));
  if (loggedIn && onLogin) return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static/|_next/image$|favicon\\.ico$).*)"],
};
