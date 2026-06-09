'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabase';
import { useNotifications } from '../context/NotificationContext';

function LoadingSpinner({ message = "Loading dashboard assets..." }: { message?: string }) {
  return (
    <div className="flex-1 w-full h-full flex flex-col items-center justify-center p-8 bg-white/50 backdrop-blur-sm rounded-xl">
      <div className="relative flex items-center justify-center">
        {/* Outer rotating accent layout wheel */}
        <div className="w-12 h-12 rounded-full border-4 border-primary/10 border-t-secondary animate-spin" />
        {/* Inner static branding icon frame */}
        <img src="/logo.png" alt="" className="w-6 h-6 object-contain absolute animate-pulse" />
      </div>
      <p className="mt-4 text-xs font-bold text-primary/60 tracking-wide uppercase animate-pulse">{message}</p>
    </div>
  );
}

interface WebNotification {
  id: string;
  title: string;
  message: string;
  priority: 'URGENT' | 'NORMAL';
  type: 'OUTBREAK' | 'INDIVIDUAL' | 'SYSTEM' | 'NEW_CLASS';
  is_admin_read: boolean; // FIXED: Swapped from is_read to enforce structural isolation rules cleanly
  created_at: string;
  teacher_id?: string;
  metadata?: {
    student_id?: string;
    class_name?: string;
    db_type?: string;
  };
}

export default function AdminNotificationPage() {
  const { refreshUnreadStatus } = useNotifications();
  const [notifications, setNotifications] = useState<WebNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAdminNotifications = async () => {
    try {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // 1. Grab matching notifications
      const { data: rawNotifications, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('kindergarten_id', session.user.id)
        .in('type', ['OUTBREAK', 'SYSTEM']) 
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (!rawNotifications || rawNotifications.length === 0) {
        setNotifications([]);
        return;
      }

      // 2. Query dynamic user authentication profiles via API endpoint to resolve names safely
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      const teacherResponse = await fetch(`${baseUrl}/api/teachers?adminId=${session.user.id}`);
      const teacherData = await teacherResponse.json();
      const teacherMap = new Map<string, string>();

      if (teacherData.teachers) {
        teacherData.teachers.forEach((t: any) => {
          teacherMap.set(t.id, t.name || 'Unknown Teacher');
        });
      }

      // 3. Process structural strings: Replace vague statements with teacher-specific contexts
      const formattedNotifications = rawNotifications.map((notification: any) => {
        let cleanTitle = notification.title;
        let cleanMessage = notification.message;

        const matchingTeacherName = teacherMap.get(notification.teacher_id) || "A registered teacher";

        if (cleanTitle.includes("Pending Weekly Health Checks")) {
          cleanTitle = `⚠️ Missing Submission: ${matchingTeacherName}`;
          cleanMessage = `${matchingTeacherName} did not finish their classroom diagnostic checks before the Friday layout deadline.`;
        }

        return {
          ...notification,
          title: cleanTitle,
          message: cleanMessage,
        };
      });

      setNotifications(formattedNotifications);
    } catch (err: any) { 
      console.error('Failed to load system notifications:', err.message || err);
    } finally {
      setLoading(false); 
    }
  };

  useEffect(() => {
    fetchAdminNotifications();
  }, []);

  const markSingleAsRead = async (id: string, currentAdminReadState: boolean) => {
    if (currentAdminReadState) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_admin_read: true })
        .eq('id', id);

      if (error) throw error;

      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_admin_read: true } : n))
      );
      refreshUnreadStatus();
    } catch (err) {
      console.error('Error mutating unread key logs:', err);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { error } = await supabase
        .from('notifications')
        .update({ is_admin_read: true })
        .eq('kindergarten_id', session.user.id)
        .eq('is_admin_read', false);

      if (error) throw error;

      setNotifications((prev) => prev.map((n) => ({ ...n, is_admin_read: true })));
      refreshUnreadStatus();
    } catch (err) {
      console.error('Batch operation failure across network data blocks:', err);
    }
  };

  const formatRelativeSystemTime = (dateString: string) => {
    const timestamp = new Date(dateString).getTime();
    const now = Date.now();
    const diff = now - timestamp;

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return 'Just Now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return 'Yesterday';
    return new Date(dateString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <div className="w-full h-full flex flex-col overflow-hidden">
      
      {/* HEADER BLOCK */}
      <div className="flex justify-between items-center mb-5 shrink-0">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-primary">Notifications</h2>
        </div>
        
        {notifications.some(n => !n.is_admin_read) && (
          <button 
            onClick={markAllNotificationsRead}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100/70 px-4 py-2 rounded-xl transition-all shadow-sm"
          >
            Mark all as read
          </button>
        )}
      </div>

      {/* NOTIFICATION SCROLLING CANVAS */}
      <div className="flex-1 bg-white rounded-xl shadow-sm border border-primary/10 overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-5 space-y-3 custom-scrollbar">
          {loading ? (
          
            //<div className="flex items-center justify-center h-full text-xs text-primary/40 font-bold">Loading Alerts...</div>
            <LoadingSpinner />
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center max-w-sm mx-auto">
              <img 
                src="/logo.png" 
                alt="CareBuddy" 
                className="w-16 h-16 object-contain mb-3 opacity-60"
              />
              <h4 className="text-sm font-bold text-primary">Everything looks paws-ative!</h4>
              <p className="text-xs font-medium text-primary/40 mt-0.5 max-w-[240px]">
                No active health outbreaks or pending checks require administrative review.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              let sidebarColor = 'bg-stone-400'; 
              let containerBg = 'bg-white';
              let titleTint = 'text-primary';

              if (item.type === 'OUTBREAK') {
                sidebarColor = 'bg-[#EF4444]'; 
                containerBg = 'bg-red-50/40';
                titleTint = 'text-red-800';
              } else if (item.type === 'SYSTEM') {
                if (item.title.toLowerCase().includes('assessment') || item.title.toLowerCase().includes('failed') || item.title.toLowerCase().includes('missing')) {
                  sidebarColor = 'bg-amber-500'; 
                  containerBg = 'bg-amber-50/20';
                  titleTint = 'text-amber-900';
                }
              }

              return (
                <div 
                  key={item.id}
                  // FIXED: Updated parameter passing from item.is_read to item.is_admin_read
                  onClick={() => markSingleAsRead(item.id, item.is_admin_read)}
                  className={`flex rounded-xl border border-primary/5 shadow-sm overflow-hidden min-h-[4.5rem] transition-all relative group cursor-pointer ${containerBg} ${!item.is_admin_read ? 'ring-1 ring-secondary/10 font-semibold' : 'opacity-80 hover:opacity-100'}`}
                >
                  <div className={`w-1.5 shrink-0 ${sidebarColor}`} />

                  <div className="flex-1 p-4 flex flex-col justify-center min-w-0 pr-12">
                    <div className="flex justify-between items-baseline mb-1 gap-4">
                      <h4 className={`text-sm font-bold truncate ${titleTint}`}>{item.title}</h4>
                      <span className="text-[10px] text-primary/40 font-bold shrink-0">
                        {formatRelativeSystemTime(item.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-primary/70 font-medium leading-relaxed">{item.message}</p>
                  </div>

                  {/* FIXED: Swapped out badge checking state parameter to matches is_admin_read */}
                  {!item.is_admin_read && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center justify-center shrink-0">
                      <span className="h-2 w-2 rounded-full bg-secondary shadow-sm" />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}