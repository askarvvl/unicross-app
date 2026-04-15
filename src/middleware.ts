import { NextResponse, type NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Demo mode — no auth required
  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|logos|images|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
