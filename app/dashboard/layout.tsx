import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import DashboardLayoutClient from './DashboardLayoutClient';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 1. Fetch cookie store directly on the server side
  const cookieStore = await cookies();
  
  // 2. Scan for active Supabase session authentication cookies
  const hasAuthCookie = cookieStore.getAll().some((cookie) => cookie.name.startsWith('sb-'));

  // 3. Server-Side Guard Bouncer: If no auth token is detected, kick them out immediately
  if (!hasAuthCookie) {
    redirect('/');
  }

  // 4. If authorized, wrap the content safely inside the client side context pipeline
  return <DashboardLayoutClient>{children}</DashboardLayoutClient>;
}