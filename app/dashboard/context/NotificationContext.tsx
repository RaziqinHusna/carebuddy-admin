'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../../utils/supabase';

interface NotificationContextType {
  hasUnread: boolean;
  refreshUnreadStatus: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [hasUnread, setHasUnread] = useState(false);

  const refreshUnreadStatus = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // FIXED: Evaluated read parameters using kindergarten_id and checked strictly for administrative scopes
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('kindergarten_id', session.user.id)
        .in('type', ['OUTBREAK', 'SYSTEM'])
        .eq('is_admin_read', false);

      setHasUnread((count || 0) > 0);
    } catch (err) {
      console.error('Error fetching unread counts:', err);
    }
  };

  useEffect(() => {
    refreshUnreadStatus();

    const channel = supabase
      .channel('admin-notifications')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications' },
        () => {
          refreshUnreadStatus();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <NotificationContext.Provider value={{ hasUnread, refreshUnreadStatus }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be bound inside Provider elements');
  return context;
}