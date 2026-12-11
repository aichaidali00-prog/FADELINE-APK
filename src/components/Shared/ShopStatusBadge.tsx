import React from 'react';
import { CheckCircle2, PauseCircle, XCircle } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import type { ShopStatus } from '../../types/shop';

interface ShopStatusBadgeProps {
  status?: ShopStatus;
  compact?: boolean;
}

export const ShopStatusBadge: React.FC<ShopStatusBadgeProps> = ({ status, compact = false }) => {
  const { state, t } = useFadeline();
  const activeStatus = status ?? state.shop.status;

  if (activeStatus === 'open') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#10B981]/12 text-[#059669] dark:text-[#10B981] border border-[#10B981]/25 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{t.statusOpen}</span>
      </span>
    );
  }

  if (activeStatus === 'temp_closed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F59E0B]/12 text-[#D97706] dark:text-[#F59E0B] border border-[#F59E0B]/25 whitespace-nowrap shrink-0">
        <PauseCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? t.statusTempClosed : t.statusTempClosed}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#EF4444]/12 text-[#DC2626] dark:text-[#EF4444] border border-[#EF4444]/25 whitespace-nowrap shrink-0">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      <span>{t.statusClosed}</span>
    </span>
  );
};
