'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '../utils/supabase';
import { NotificationProvider, useNotifications } from './context/NotificationContext';

function LayoutCanvasContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [kindergartenName, setKindergartenName] = useState<string>('Admin');
  
  // Consume the real-time unread tracker
  const { hasUnread } = useNotifications();

  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.user_metadata?.kindergarten_name) {
        setKindergartenName(user.user_metadata.kindergarten_name);
      }
    };
    fetchUserData();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    document.cookie = "sb-auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    router.push('/');
  };

  // Determine if the red dot should show (Hide it instantly if the user is currently on the page)
  const showRedDot = hasUnread && pathname !== '/dashboard/notification';

  return (
    <div className="h-screen w-screen bg-tertiary font-sans flex overflow-hidden select-none">
      
      {/* FIXED SIDEBAR DESKTOP CONTAINER */}
      <div className="h-full w-64 bg-white shadow-xl hidden md:flex flex-col border-r border-primary/10 shrink-0 z-50">
        
        <div className="p-6 border-b border-gray-200 flex flex-col shrink-0">
          <div className="flex items-center gap-1">          
            <img 
              src="/logo.png" 
              alt="CareBuddy Bear" 
              className="w-8 h-8 object-contain mb-2 mr-1"
            />
            <h1 className="text-2xl font-extrabold tracking-tight leading-none pb-2">
              <span className="text-primary">Care</span>
              <span className="text-secondary">Buddy</span>
            </h1>
          </div>
          
          <div className="mt-1">
            <p className="text-sm font-semibold text-primary/70 truncate" title={kindergartenName}>
              Welcome, {kindergartenName}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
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

          {/* SIDEBAR NAVIGATION NOTIFICATION ITEM LINK */}
          <Link 
            href="/dashboard/notification" 
            className={`flex items-center justify-between p-3 rounded-md font-medium transition-colors ${
              pathname.includes('/dashboard/notification') 
                ? 'bg-[#ffe6e5] text-secondary' 
                : 'text-primary hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <span>Notification</span>
            {showRedDot && (
              <span 
                className="h-2 w-2 rounded-full bg-secondary animate-pulse shadow-sm border border-white shrink-0 ml-2" 
                title="New admin alerts waiting verification"
              />
            )}
          </Link>
        </nav>
        
        <div className="p-4 border-t border-gray-200 space-y-2 shrink-0">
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
            type="button"
            onClick={handleSignOut} 
            className="w-full text-left p-3 rounded-md text-secondary hover:bg-red-50 font-medium transition-colors"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* CORE DISPLAY WINDOW CANVAS */}
      <div className="flex-1 h-full flex flex-col p-6 min-w-0 overflow-hidden relative">
        {children} 
      </div>
      
    </div>
  );
}

export default function DashboardLayoutClient({ children }: { children: React.ReactNode }) {
  return (
    <NotificationProvider>
      <LayoutCanvasContent>{children}</LayoutCanvasContent>
    </NotificationProvider>
  );
}