import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { withBasePath } from "@/lib/base-path";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = /^\/(de|it)(\/|$)|^\/api\/(reservations|resources|vehicles|maintenance|reports)(\/|$)/.test(pathname);
  if (!isProtected) return NextResponse.next();

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (token) return NextResponse.next();

  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = "/login";
  loginUrl.search = "";
  loginUrl.searchParams.set("callbackUrl", `${withBasePath(pathname)}${request.nextUrl.search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/|favicon.ico).*)"],
};
