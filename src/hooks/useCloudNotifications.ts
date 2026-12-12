import { useEffect, useRef, useState } from 'react';
import type { CloudNotificationItem } from '../components/CloudNotificationBanner';
import { playAlertBeep } from '../services/shopSyncService';

export interface IncomingNotification {
  id: string;
  title?: string;
  message?: string;
  type?: 'info' | 'join_request' | 'success' | 'warning';
  barberId?: string;
  shopCode?: string;
  read?: boolean;
}

interface UseCloudNotificationsParams {
  notifications?: IncomingNotification[] | null;
  soundAlerts?: boolean;
  onApproveBarber?: (barberId: string) => void;
  onRejectBarber?: (barberId: string, notificationId: string) => void;
  onMarkNotificationRead?: (notificationId: string) => void;
}

export function useCloudNotifications({
  notifications,
  soundAlerts = true,
  onApproveBarber,
  onRejectBarber,
  onMarkNotificationRead,
}: UseCloudNotificationsParams) {
  const [bannerNotification, setBannerNotification] = useState<CloudNotificationItem | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!Array.isArray(notifications) || notifications.length === 0) return;

    const latestUnread = notifications.find(
      (item) => item && !item.read && !seenIdsRef.current.has(item.id)
    );
    if (!latestUnread) return;

    seenIdsRef.current.add(latestUnread.id);

    if (soundAlerts) {
      playAlertBeep();
    }

    const isJoinRequest = latestUnread.type === 'join_request';

    setBannerNotification({
      id: latestUnread.id,
      title: latestUnread.title || (isJoinRequest ? 'طلب انضمام حلاق جديد' : 'إشعار جديد'),
      message: latestUnread.message || '',
      type: latestUnread.type || 'info',
      barberId: latestUnread.barberId,
      shopCode: latestUnread.shopCode,
      onApprove:
        isJoinRequest && latestUnread.barberId && onApproveBarber
          ? () => {
              onApproveBarber(latestUnread.barberId!);
              onMarkNotificationRead?.(latestUnread.id);
            }
          : undefined,
      onReject:
        isJoinRequest && latestUnread.barberId && onRejectBarber
          ? () => {
              onRejectBarber(latestUnread.barberId!, latestUnread.id);
            }
          : undefined,
    });
  }, [notifications, soundAlerts, onApproveBarber, onRejectBarber, onMarkNotificationRead]);

  const dismissBanner = () => {
    if (bannerNotification) {
      onMarkNotificationRead?.(bannerNotification.id);
    }
    setBannerNotification(null);
  };

  return {
    bannerNotification,
    dismissBanner,
  };
}
