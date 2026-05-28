import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set("x-mw-ran", "true");
  return response;
}

export const config = {
  matcher: ["/api/:path*", "/"],
};
