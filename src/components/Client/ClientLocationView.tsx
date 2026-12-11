import React from 'react';
import { Clock, ExternalLink, MapPin, Phone } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import { Avatar } from '../shared/Avatar';
import { ShopStatusBadge } from '../shared/ShopStatusBadge';

export const ClientLocationView: React.FC = () => {
  const { state, t, localize } = useFadeline();
  const cleanPhoneHref = `tel:${state.shop.leadPhone.replace(/[^+\d]/g, '')}`;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-xl font-bold text-[#111827] dark:text-[#F3F4F6]">
        {t.locationTitle}
      </h1>

      {/* Shop Identity Card */}
      <section className="rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar src={state.shop.photoUrl} alt={state.shop.name} size="xl" rounded="2xl" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-2xl font-bold text-[#111827] dark:text-[#F3F4F6]">
                  {state.shop.name}
                </h2>
                <ShopStatusBadge />
              </div>
              <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-1">
                {t.shopCode}:{' '}
                <strong className="font-mono-num text-[#B5891E] dark:text-[#D4AF37]">
                  {state.shop.code}
                </strong>
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#262A33] grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#B5891E] dark:text-[#D4AF37]" />
              <span>{t.hoursLabel}</span>
            </p>
            <p className="font-mono-num text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
              {state.shop.openTime} – {state.shop.closeTime}
            </p>
            <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
              {localize(state.shop.workingDays)}
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#B5891E] dark:text-[#D4AF37]" />
              <span>{t.shopAddressLabel}</span>
            </p>
            <p className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
              {localize(state.shop.address)}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#262A33] space-y-1.5">
          <p className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
            {t.shopDetailsHeading}
          </p>
          <p className="text-sm text-[#111827] dark:text-[#F3F4F6] leading-relaxed">
            {localize(state.shop.details)}
          </p>
        </div>
      </section>

      {/* Direct Call to Lead Barber & Directions */}
      <section className="rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
              {t.leadBarberContact}
            </p>
            <p className="font-mono-num text-lg font-bold text-[#111827] dark:text-[#F3F4F6] mt-0.5">
              {state.shop.leadPhone}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={cleanPhoneHref}
            className="min-h-[48px] px-5 py-3 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-sm font-bold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity"
          >
            <Phone className="w-4 h-4" />
            <span>{t.callContactUs}</span>
          </a>

          <a
            href={state.shop.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] px-5 py-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-[#111827] dark:text-[#F3F4F6] text-sm font-bold flex items-center justify-center gap-2 hover:border-[#B5891E] dark:hover:border-[#D4AF37] transition-colors"
          >
            <ExternalLink className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37]" />
            <span>{t.getDirections}</span>
          </a>
        </div>
      </section>
    </div>
  );
};
