import React, { useEffect, useRef, useState } from 'react';
import { Bell, Check, X, UserPlus } from 'lucide-react';

export interface CloudNotificationItem {
  id: string;
  title: string;
  message: string;
  type?: 'info' | 'join_request' | 'success' | 'warning';
  barberId?: string;
  shopCode?: string;
  onApprove?: () => void;
  onReject?: () => void;
}

interface CloudNotificationBannerProps {
  notification: CloudNotificationItem | null;
  onDismiss: () => void;
  autoHideMs?: number;
}

export const CloudNotificationBanner: React.FC<CloudNotificationBannerProps> = ({
  notification,
  onDismiss,
  autoHideMs = 6000,
}) => {
  const [dragY, setDragY] = useState(0);
  const startYRef = useRef<number | null>(null);

  useEffect(() => {
    setDragY(0);
    if (!notification) return;
    if (notification.type === 'join_request') return;

    const timer = window.setTimeout(() => {
      onDismiss();
    }, autoHideMs);

    return () => window.clearTimeout(timer);
  }, [notification, autoHideMs, onDismiss]);

  if (!notification) return null;

  const isJoinRequest = notification.type === 'join_request';

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    startYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (startYRef.current === null) return;
    const deltaY = e.touches[0].clientY - startYRef.current;
    if (deltaY < 0) {
      setDragY(deltaY);
    }
  };

  const handleTouchEnd = () => {
    if (dragY < -45) {
      onDismiss();
    }
    setDragY(0);
    startYRef.current = null;
  };

  return (
    <div
      dir="rtl"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        transform: `translate(-50%, ${dragY}px)`,
        transition: startYRef.current === null ? 'transform 200ms ease-out' : 'none',
      }}
      className="fixed top-4 left-1/2 z-50 w-[92%] max-w-md pointer-events-auto"
    >
      <div className="relative rounded-3xl bg-zinc-900/95 backdrop-blur-xl border border-white/15 shadow-2xl shadow-black/60 px-4 py-3.5 text-white">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-400 border border-amber-400/25">
            {isJoinRequest ? <UserPlus className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-amber-400/90">
                Fadeline • إشعار
              </span>
              <button
                type="button"
                onClick={onDismiss}
                aria-label="إغلاق الإشعار"
                className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm font-bold text-white truncate mt-0.5">
              {notification.title}
            </p>
            <p className="text-xs text-zinc-300 leading-relaxed mt-0.5">
              {notification.message}
            </p>

            {notification.shopCode && (
              <div className="mt-1.5 inline-block rounded-lg bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300 border border-white/10">
                كود الصالون:{' '}
                <span className="font-semibold text-amber-300">{notification.shopCode}</span>
              </div>
            )}

            {isJoinRequest && (notification.onApprove || notification.onReject) && (
              <div className="mt-3 flex items-center gap-2">
                {notification.onApprove && (
                  <button
                    type="button"
                    onClick={() => {
                      notification.onApprove?.();
                      onDismiss();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-xs py-2 px-3 transition"
                  >
                    <Check className="h-4 w-4" />
                    قبول في الفريق
                  </button>
                )}
                {notification.onReject && (
                  <button
                    type="button"
                    onClick={() => {
                      notification.onReject?.();
                      onDismiss();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-zinc-200 font-medium text-xs py-2 px-3 transition"
                  >
                    <X className="h-4 w-4" />
                    رفض
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
