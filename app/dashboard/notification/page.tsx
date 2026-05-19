'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../../utils/supabase';
import { useNotifications } from '../context/NotificationContext';

interface WebNotification {
  id: string;
  title: string;
  message: string;
  priority: 'URGENT' | 'NORMAL';
  type: 'OUTBREAK' | 'INDIVIDUAL' | 'SYSTEM' | 'NEW_CLASS';
  is_read: boolean;
  created_at: string;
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
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('kindergarten_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (err) {
      console.error('Failed to load system notifications:', err.message || err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminNotifications();
  }, []);

  const markSingleAsRead = async (id: string, currentReadState: boolean) => {
    if (currentReadState) return;

    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_admin_read: true }) // <-- UPDATE COLUMN NAME HERE
        .eq('id', id);

      if (error) throw error;

      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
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
        .update({ is_admin_read: true }) // <-- UPDATE COLUMN NAME HERE
        .eq('teacher_id', session.user.id)
        .eq('is_admin_read', false);

      if (error) throw error;

      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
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
        
        {notifications.some(n => !n.is_read) && (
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
            <div className="flex items-center justify-center h-full text-xs text-primary/40 font-bold">Loading Alerts...</div>
          ) : notifications.length === 0 ? (
            
            /* WORKSPACE EMPTY STATE WRAPPER */
            <div className="flex flex-col items-center justify-center h-full text-center max-w-sm mx-auto">
              <img 
                src="/logo.png" 
                alt="CareBuddy" 
                className="w-16 h-16 object-contain mb-3 opacity-60"
              />
              <h4 className="text-sm font-bold text-primary">Everything looks paws-ative!</h4>
              <p className="text-xs font-medium text-primary/40 mt-0.5 max-w-[240px]">
                No urgent health alerts or unassigned logs require manual intervention.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              // Priority Color Evaluator Matrix matching the severity system 
              let sidebarColor = 'bg-stone-400'; // Default gray neutral for system notices
              let containerBg = 'bg-white';
              let titleTint = 'text-primary';

              if (item.type === 'OUTBREAK') {
                sidebarColor = 'bg-[#EF4444]'; // High Alert Crimson Red
                containerBg = 'bg-red-50/40';
                titleTint = 'text-red-800';
              } else if (item.type === 'INDIVIDUAL') {
                sidebarColor = 'bg-orange-500'; // High Risk Student Alert Orange
                containerBg = 'bg-orange-50/20';
                titleTint = 'text-orange-900';
              } else if (item.type === 'NEW_CLASS') {
                sidebarColor = 'bg-[#10B981]'; // Functional Emerald Green
              } else if (item.type === 'SYSTEM') {
                // Incomplete check triggers can be isolated by checking for keyword matching strings
                if (item.title.toLowerCase().includes('assessment') || item.title.toLowerCase().includes('missing')) {
                  sidebarColor = 'bg-amber-500'; // Warning Amber Yellow
                  containerBg = 'bg-amber-50/20';
                }
              }

              return (
                <div 
                  key={item.id}
                  onClick={() => markSingleAsRead(item.id, item.is_read)}
                  className={`flex rounded-xl border border-primary/5 shadow-sm overflow-hidden min-h-[4.5rem] transition-all relative group cursor-pointer ${containerBg} ${!item.is_read ? 'ring-1 ring-secondary/10 font-semibold' : 'opacity-80 hover:opacity-100'}`}
                >
                  {/* Priority indicator bar */}
                  <div className={`w-1.5 shrink-0 ${sidebarColor}`} />

                  {/* Body copy display wrapper */}
                  <div className="flex-1 p-4 flex flex-col justify-center min-w-0 pr-12">
                    <div className="flex justify-between items-baseline mb-1 gap-4">
                      <h4 className={`text-sm font-bold truncate ${titleTint}`}>{item.title}</h4>
                      <span className="text-[10px] text-primary/40 font-bold shrink-0">
                        {formatRelativeSystemTime(item.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-primary/70 font-medium leading-relaxed">{item.message}</p>
                  </div>

                  {/* Absolute aligned unread indicator badge */}
                  {!item.is_read && (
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