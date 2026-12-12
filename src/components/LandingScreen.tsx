import React from 'react';
import { ArrowRight, Clock, Scissors, Sparkles, User } from 'lucide-react';
import { useFadeline } from '../store/useFadelineStore';
import { Avatar } from './shared/Avatar';
import { ShopStatusBadge } from './shared/ShopStatusBadge';

export const LandingScreen: React.FC = () => {
  const { state, setAppRole, t, localize } = useFadeline();

  const totalWaiting = state.liveQueue.length;
  const activeBarbersCount = state.barbers.filter((b) => b.availability !== 'on_break').length;
  const shopName = state.shop.name.trim() || 'Fadeline';
  const shopAddress = localize(state.shop.address).trim();
  const hasShopCode = Boolean(state.shop.code.trim());

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
      {/* Branded Welcome Header */}
      <section className="rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Avatar src={state.shop.photoUrl} alt={shopName} size="xl" rounded="2xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
                  {shopName}
                </h1>
                {hasShopCode && <ShopStatusBadge />}
              </div>
              <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
                {t.tagline}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                {hasShopCode ? (
                  <span>
                    {t.shopCode}:{' '}
                    <strong className="font-mono-num text-[#B5891E] dark:text-[#D4AF37]">
                      {state.shop.code}
                    </strong>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#B5891E] dark:text-[#D4AF37] font-medium">
                    <Sparkles className="w-3.5 h-3.5" />
                    جاهز لإنشاء صالون جديد أو الانضمام بكود
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono-num">
                  <Clock className="w-3.5 h-3.5" />
                  {state.shop.openTime} – {state.shop.closeTime}
                </span>
                {shopAddress && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{shopAddress}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-4 sm:pt-0 border-t sm:border-t-0 border-[#E5E7EB] dark:border-[#262A33] shrink-0">
            <div className="text-start sm:text-end">
              <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">{t.barbersTeamHeading}</p>
              <p className="font-mono-num text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
                {activeBarbersCount} / {state.barbers.length}
              </p>
            </div>
            <div className="text-end">
              <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">{t.waitingCount}</p>
              <p className="font-mono-num text-lg font-bold text-[#B5891E] dark:text-[#D4AF37]">
                {totalWaiting}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Role Selection */}
      <section className="mt-8">
        <div className="mb-5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-[#F3F4F6] text-balance">
            {t.entryHeadline}
          </h2>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            {t.entrySubtext}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Client Entry Card */}
          <button
            type="button"
            onClick={() => setAppRole('client')}
            className="group text-start rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-6 sm:p-7 hover:border-[#B5891E] dark:hover:border-[#D4AF37] transition-all cursor-pointer flex flex-col justify-between min-h-[210px]"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#B5891E]/12 dark:bg-[#D4AF37]/15 text-[#B5891E] dark:text-[#D4AF37] flex items-center justify-center mb-5">
                <User className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#111827] dark:text-[#F3F4F6]">
                {t.clientCardTitle}
              </h3>
              <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                {t.clientCardDesc}
              </p>
            </div>

            <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#B5891E] dark:text-[#D4AF37]">
              <span>{t.clientCardCta}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
            </div>
          </button>

          {/* Barber Entry Card */}
          <button
            type="button"
            onClick={() => setAppRole('barber')}
            className="group text-start rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-6 sm:p-7 hover:border-[#B5891E] dark:hover:border-[#D4AF37] transition-all cursor-pointer flex flex-col justify-between min-h-[210px]"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-[#111827]/8 dark:bg-[#F3F4F6]/10 text-[#111827] dark:text-[#F3F4F6] flex items-center justify-center mb-5">
                <Scissors className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#111827] dark:text-[#F3F4F6]">
                {t.barberCardTitle}
              </h3>
              <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                {t.barberCardDesc}
              </p>
            </div>

            <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#111827] dark:text-[#F3F4F6] group-hover:text-[#B5891E] dark:group-hover:text-[#D4AF37] transition-colors">
              <span>{t.barberCardCta}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
            </div>
          </button>
        </div>
      </section>
    </main>
  );
};
