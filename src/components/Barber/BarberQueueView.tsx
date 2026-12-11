import React, { useState } from 'react';
import { BellRing, Check, CheckCircle2, Plus, SkipForward, UserCheck, X } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import type { BarberAvailability } from '../../types/shop';
import { Avatar } from '../shared/Avatar';
import { ShopStatusBadge } from '../shared/ShopStatusBadge';

interface BarberQueueViewProps {
  onJumpToTeam: () => void;
}

export const BarberQueueView: React.FC<BarberQueueViewProps> = ({ onJumpToTeam }) => {
  const {
    state,
    currentBarber,
    t,
    localize,
    getBarberQueue,
    updateBarberProfile,
    completeCurrentClient,
    skipNoShowClient,
    markTicketArrived,
    addWalkInClient,
    visibleNotifications,
  } = useFadeline();

  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInServices, setWalkInServices] = useState<string[]>(() =>
    state.services.filter((s) => s.active).slice(0, 1).map((s) => s.id)
  );

  if (!currentBarber) return null;

  const myQueue = getBarberQueue(currentBarber.id);
  const otherBarbers = state.barbers.filter((b) => b.id !== currentBarber.id);

  // Isolated recent incoming alert strictly for THIS barber
  const latestIncoming = visibleNotifications.find(
    (n) => !n.read && n.category === 'queue_new' && Date.now() - n.createdAt < 60000
  );

  const availabilityOptions: { key: BarberAvailability; label: string; colorClass: string }[] = [
    {
      key: 'available',
      label: t.availAvailable,
      colorClass: 'text-[#059669] dark:text-[#10B981]',
    },
    {
      key: 'busy',
      label: t.availBusy,
      colorClass: 'text-[#B5891E] dark:text-[#D4AF37]',
    },
    {
      key: 'on_break',
      label: t.availOnBreak,
      colorClass: 'text-[#D97706] dark:text-[#F59E0B]',
    },
  ];

  const handleToggleWalkInService = (serviceId: string) => {
    setWalkInServices((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId]
    );
  };

  const handleSubmitWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    const chosen =
      walkInServices.length > 0
        ? walkInServices
        : state.services.filter((s) => s.active).slice(0, 1).map((s) => s.id);
    addWalkInClient(currentBarber.id, walkInName, chosen);
    setWalkInName('');
    setWalkInOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Status & Personal Availability Bar */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <ShopStatusBadge />
          <span className="text-xs text-[#4B5563] dark:text-[#9CA3AF] font-mono-num">
            {state.shop.openTime} – {state.shop.closeTime}
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F6F7F9] dark:bg-[#0F1115] border border-[#E5E7EB] dark:border-[#262A33]">
          {availabilityOptions.map((opt) => {
            const active = currentBarber.availability === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => updateBarberProfile(currentBarber.id, { availability: opt.key })}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? `bg-[#FFFFFF] dark:bg-[#181B20] shadow-sm ${opt.colorClass}`
                    : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Live Team Strip */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-3.5">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
            {t.teamStripLabel}
          </span>
          <button
            type="button"
            onClick={onJumpToTeam}
            className="text-xs font-semibold text-[#B5891E] dark:text-[#D4AF37] hover:underline cursor-pointer"
          >
            {t.viewAllTeam}
          </button>
        </div>

        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {otherBarbers.map((barber) => {
            const qLen = getBarberQueue(barber.id).length;
            const availLabel =
              barber.availability === 'available'
                ? t.availAvailable
                : barber.availability === 'busy'
                ? t.availBusy
                : t.availOnBreak;

            return (
              <button
                key={barber.id}
                type="button"
                onClick={onJumpToTeam}
                className="shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] hover:border-[#B5891E]/40 dark:hover:border-[#D4AF37]/40 transition-colors cursor-pointer"
              >
                <Avatar src={barber.photoUrl} alt={barber.name} size="xs" />
                <div className="text-start">
                  <p className="text-xs font-semibold text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap">
                    {barber.name.split(' ')[0]}
                  </p>
                  <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF] whitespace-nowrap">
                    <span>{availLabel}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-num font-semibold text-[#B5891E] dark:text-[#D4AF37]">
                      {qLen}
                    </span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Isolated Live Incoming Order Banner */}
      {latestIncoming && (
        <section className="rounded-2xl border border-[#B5891E]/40 dark:border-[#D4AF37]/40 bg-[#B5891E]/10 dark:bg-[#D4AF37]/10 p-4 flex items-center gap-3">
          <BellRing className="w-5 h-5 text-[#B5891E] dark:text-[#D4AF37] shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#B5891E] dark:text-[#D4AF37]">
              {t.incomingOrderBanner}
            </p>
            <p className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mt-0.5">
              {localize(latestIncoming.message)}
            </p>
          </div>
        </section>
      )}

      {/* Queue Header + Add Walk-In */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.navMyQueue}
          </h1>
          <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-0.5 font-mono-num">
            {myQueue.length} {t.waitingCount}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setWalkInOpen(true)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#B5891E]/40 dark:border-[#D4AF37]/40 bg-[#B5891E]/10 dark:bg-[#D4AF37]/12 text-[#B5891E] dark:text-[#D4AF37] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#B5891E]/18 dark:hover:bg-[#D4AF37]/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.addWalkIn.replace(/^\+\s*/, '')}</span>
        </button>
      </div>

      {/* Ordered Client Queue */}
      {myQueue.length === 0 ? (
        <section className="rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-8 text-center">
          <p className="font-display text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.emptyQueueTitle}
          </p>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1">
            {t.emptyQueueDesc}
          </p>
        </section>
      ) : (
        <div className="space-y-3">
          {myQueue.map((ticket, index) => {
            const pos = index + 1;
            const isFirst = pos === 1;
            const isSecond = pos === 2;
            const timeStr = new Date(ticket.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            const arrivalLabel =
              ticket.arrivalStatus === 'arrived'
                ? t.arrivalArrived
                : ticket.arrivalStatus === 'on_the_way'
                ? t.arrivalOnWay
                : t.arrivalWaiting;

            return (
              <article
                key={ticket.id}
                className={`rounded-2xl p-4 sm:p-5 transition-colors ${
                  isFirst
                    ? 'border-2 border-[#B5891E] dark:border-[#D4AF37] bg-[#FFFFFF] dark:bg-[#181B20]'
                    : 'border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl font-mono-num text-base font-bold flex items-center justify-center shrink-0 ${
                        isFirst
                          ? 'bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115]'
                          : 'bg-[#F6F7F9] dark:bg-[#0F1115] border border-[#E5E7EB] dark:border-[#262A33] text-[#111827] dark:text-[#F3F4F6]'
                      }`}
                    >
                      #{pos}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#B5891E] dark:text-[#D4AF37]">
                          {isFirst ? t.nowInChair : isSecond ? t.upNext : t.waitingInOrder}
                        </span>
                        <span aria-hidden="true" className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                          ·
                        </span>
                        <span className="font-mono-num text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                          {timeStr}
                        </span>
                        <span aria-hidden="true" className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                          ·
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            ticket.arrivalStatus === 'arrived'
                              ? 'text-[#059669] dark:text-[#10B981]'
                              : ticket.arrivalStatus === 'on_the_way'
                              ? 'text-[#D97706] dark:text-[#F59E0B]'
                              : 'text-[#4B5563] dark:text-[#9CA3AF]'
                          }`}
                        >
                          {arrivalLabel}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F3F4F6] mt-0.5">
                        {ticket.clientName}
                      </h3>

                      <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1">
                        {ticket.serviceSnapshot.map((s) => localize(s.name)).join(' + ')}
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono-num font-semibold text-[#111827] dark:text-[#F3F4F6]">
                          {state.shop.currency}
                          {ticket.totalPrice}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Queue Actions */}
                  <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                    {isFirst && (
                      <button
                        type="button"
                        onClick={() => completeCurrentClient(currentBarber.id)}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-xs font-bold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t.completeAndNext}</span>
                      </button>
                    )}

                    <div className="flex items-center gap-2">
                      {!isFirst && ticket.arrivalStatus !== 'arrived' && (
                        <button
                          type="button"
                          onClick={() => markTicketArrived(currentBarber.id, ticket.id)}
                          className="min-h-[40px] px-3 py-2 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-xs font-semibold text-[#111827] dark:text-[#F3F4F6] hover:border-[#10B981]/50 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-[#10B981]" />
                          <span>{t.markArrived}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => skipNoShowClient(currentBarber.id, ticket.id)}
                        className="min-h-[40px] px-3 py-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/8 text-[#DC2626] dark:text-[#EF4444] text-xs font-semibold hover:bg-[#EF4444]/15 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        <span>{t.didntComeSkip}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Walk-In Client Modal */}
      {walkInOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setWalkInOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] dark:border-[#262A33]">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
                {t.walkInModalTitle}
              </h2>
              <button
                type="button"
                onClick={() => setWalkInOpen(false)}
                className="p-2 text-[#4B5563] dark:text-[#9CA3AF] cursor-pointer"
                aria-label={t.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitWalkIn} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1.5">
                  {t.walkInNameLabel}
                </label>
                <input
                  type="text"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder={t.walkInNamePlaceholder}
                  autoFocus
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#B5891E] dark:focus:border-[#D4AF37]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-2">
                  {t.selectServicesLabel}
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {state.services
                    .filter((s) => s.active)
                    .map((svc) => {
                      const selected = walkInServices.includes(svc.id);
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => handleToggleWalkInService(svc.id)}
                          className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between text-start cursor-pointer ${
                            selected
                              ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/12'
                              : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115]'
                          }`}
                        >
                          <span className="text-xs font-semibold text-[#111827] dark:text-[#F3F4F6]">
                            {localize(svc.name)}
                          </span>
                          <span className="flex items-center gap-2">
                            <span className="font-mono-num text-xs font-bold text-[#B5891E] dark:text-[#D4AF37]">
                              {state.shop.currency}
                              {svc.price}
                            </span>
                            {selected && <Check className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37]" />}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>

              <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">{t.addToEndNote}</p>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] font-semibold text-sm cursor-pointer"
              >
                {t.confirm}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
