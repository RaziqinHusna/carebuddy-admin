'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '../utils/supabase';

export default function DashboardLayout({
  children, // This represents whatever page the user is currently looking at!
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  
  // 1. State to hold the kindergarten name
  const [kindergartenName, setKindergartenName] = useState<string>('Admin');

  // 2. Fetch the user's metadata when the dashboard loads
  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (user?.user_metadata?.kindergarten_name) {
        setKindergartenName(user.user_metadata.kindergarten_name);
      }
    };

    fetchUserData();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    // THE FIX: Destroy the access cookie
    document.cookie = "sb-auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-tertiary font-sans flex">
      
      {/* 1. THE BULLETPROOF SIDEBAR */}
      <div className="fixed top-0 left-0 h-screen w-64 bg-white shadow-xl hidden md:flex flex-col border-r border-primary/10 z-50">
        
        {/* Adjusted header to stack logo and welcome text */}
        <div className="p-6 border-b border-gray-200 flex flex-col shrink-0">
          <div className="flex items-center gap-1">          
            <img 
              src="/logo.png" 
              alt="CareBuddy Bear" 
              className="w-8 h-8 object-contain mb-2 center mr-1"
            />
            <h1 className="text-2xl font-extrabold tracking-tight leading-none pb-2">
              <span className="text-primary">Care</span>
              <span className="text-secondary">Buddy</span>
            </h1>
          </div>
          
          {/* THE NEW WELCOME MESSAGE */}
          <div className="mt-1">
            <p 
              className="text-sm font-semibold text-primary/70 truncate" 
              title={kindergartenName} /* Shows full name on hover if it gets cut off */
            >
              Welcome, {kindergartenName}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          
          <Link 
            href="/dashboard" 
            className={`block p-3 rounded-md font-medium transition-colors ${
              pathname === '/dashboard' 
                ? 'bg-[#ffe6e5] text-secondary' 
                : 'text-primary hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            Dashboard
          </Link>
          
          <Link 
            href="/dashboard/teacher" 
            className={`block p-3 rounded-md font-medium transition-colors ${
              pathname.includes('/dashboard/teacher') 
                ? 'bg-[#ffe6e5] text-secondary' 
                : 'text-primary hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            Teachers Management
          </Link>
          
          <Link 
            href="/dashboard/class" 
            className={`block p-3 rounded-md font-medium transition-colors ${
              pathname.includes('/dashboard/class') 
                ? 'bg-[#ffe6e5] text-secondary' 
                : 'text-primary hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            Class Management
          </Link>

        </nav>
        
        {/* BOTTOM SIDEBAR ACTIONS */}
        <div className="p-4 border-t border-gray-200 space-y-2 shrink-0">
          
          {/* THE NEW SETTINGS BUTTON */}
          <Link 
            href="/dashboard/settings" 
            className={`block w-full text-left p-3 rounded-md font-medium transition-colors ${
              pathname.includes('/dashboard/settings') 
                ? 'bg-[#ffe6e5] text-secondary' 
                : 'text-primary hover:bg-gray-50'
            }`}
          >
            Settings
          </Link>

          <button 
            onClick={handleSignOut} 
            className="w-full text-left p-3 rounded-md text-secondary hover:bg-red-50 font-medium transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 p-8 md:ml-64">
        {/* Next.js automatically injects page.tsx right here! */}
        {children} 
      </div>
      
    </div>
  );
}