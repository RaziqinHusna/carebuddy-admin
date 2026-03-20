import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // 1. Check if the user is trying to access the dashboard
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    
    // 2. Look for the Supabase authentication cookies
    // Supabase stores tokens in cookies that usually start with 'sb-'
    const hasAuthCookie = request.cookies.getAll().some(cookie => cookie.name.startsWith('sb-'));

    // 3. If they don't have a login cookie, kick them back to the login page!
    if (!hasAuthCookie) {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  // If they are logged in, or on a public page, let them pass normally
  return NextResponse.next();
}

// 4. Tell Next.js to only run this middleware on the dashboard routes
export const config = {
  matcher: ['/dashboard/:path*'],
};