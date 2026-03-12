import { NextRequest, NextResponse } from "next/server";

/**
 * Middleware for clean creator URLs:
 * 
 * xsiter.hai.tech/inna → rewrite to /s/inna (creator storefront)
 * xsiter.hai.tech/inna/course/123 → rewrite to /s/inna/course/123
 * 
 * Known app paths are excluded (dashboard, login, register, api, etc.)
 */

const APP_PATHS = new Set([
  "dashboard", "login", "register", "api", "_next", "favicon.ico", "s",
]);

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  const pathname = url.pathname;

  // Skip known app paths and static files
  const firstSegment = pathname.split("/")[1];
  if (!firstSegment || APP_PATHS.has(firstSegment) || firstSegment.startsWith("_")) {
    return NextResponse.next();
  }

  // Check if first segment looks like a subdomain (lowercase alphanumeric + hyphens)
  if (/^[a-z0-9][a-z0-9-]*$/.test(firstSegment)) {
    // Rewrite: /inna → /s/inna, /inna/course/123 → /s/inna/course/123
    const rest = pathname.substring(firstSegment.length + 1); // after /inna
    const newPath = rest ? `/s/${firstSegment}${rest}` : `/s/${firstSegment}`;
    url.pathname = newPath;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
