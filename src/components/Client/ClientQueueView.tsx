import React, { useState } from 'react';
import { Clock, Navigation, Trash2 } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import { Avatar } from '../shared/Avatar';

interface ClientQueueViewProps {
  onOpenBooking: () => void;
}

export const ClientQueueView: React.FC<ClientQueueViewProps> = ({ onOpenBooking }) => {
  const {
    state,
    t,
    localize,
    getBarberQueue,
    clientActiveLiveTicket,
    clientActiveScheduled,
    notifyOnMyWay,
    cancelClientTicket,
    cancelScheduledBooking,
  } = useFadeline();

  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);

  const liveBarber = clientActiveLiveTicket
    ? state.barbers.find((b) => b.id === clientActiveLiveTicket.barberId)
    : null;
  const liveQueueForBarber = clientActiveLiveTicket
    ? getBarberQueue(clientActiveLiveTicket.barberId)
    : [];
  const ticketIndex = clientActiveLiveTicket
    ? liveQueueForBarber.findIndex((item) => item.id === clientActiveLiveTicket.id)
    : -1;
  const ticketPos = ticketIndex + 1;
  const clientsAhead = Math.max(0, ticketIndex);

  const scheduledBarber = clientActiveScheduled
    ? state.barbers.find((b) => b.id === clientActiveScheduled.barberId)
    : null;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-xl font-bold text-[#111827] dark:text-[#F3F4F6]">
        {t.myQueueTitle}
      </h1>

      {/* Live Queue Tracker Card */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
          {t.liveTrackerTitle}
        </h2>

        {!clientActiveLiveTicket || !liveBarber || ticketPos === 0 ? (
          <div className="rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-6 text-center space-y-3">
            <p className="font-display text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
              {t.noActiveTicketTitle}
            </p>
            <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              {t.noActiveTicketDesc}
            </p>
            {!clientActiveScheduled && (
              <button
                type="button"
                onClick={onOpenBooking}
                className="min-h-[44px] px-5 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-xs font-bold cursor-pointer"
              >
                {t.bookJoinCta}
              </button>
            )}
          </div>
        ) : (
          <article className="rounded-3xl border-2 border-[#B5891E] dark:border-[#D4AF37] bg-[#FFFFFF] dark:bg-[#181B20] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar src={liveBarber.photoUrl} alt={liveBarber.name} size="lg" />
                <div>
                  <p className="text-xs font-bold text-[#B5891E] dark:text-[#D4AF37]">
                    {ticketPos === 1
                      ? t.chairReadyBadge
                      : ticketPos === 2
                      ? t.youAreNextBadge
                      : t.inQueueBadge}
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
                    {liveBarber.name}
                  </h3>
                  <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                    {clientActiveLiveTicket.serviceSnapshot
                      .map((s) => localize(s.name))
                      .join(' + ')}{' '}
                    ·{' '}
                    <span className="font-mono-num font-bold text-[#111827] dark:text-[#F3F4F6]">
                      {state.shop.currency}
                      {clientActiveLiveTicket.totalPrice}
                    </span>{' '}
                    ({t.payAtShop})
                  </p>
                </div>
              </div>

              <div className="flex items-center sm:flex-col sm:items-end justify-between gap-1 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#E5E7EB] dark:border-[#262A33]">
                <span className="font-mono-num text-2xl font-bold text-[#B5891E] dark:text-[#D4AF37]">
                  #{ticketPos}
                </span>
                <span className="text-xs font-semibold text-[#111827] dark:text-[#F3F4F6]">
                  <span className="font-mono-num">{clientsAhead}</span>{' '}
                  {clientsAhead === 1 ? t.clientAheadSingular : t.clientsAheadOfYou}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={clientActiveLiveTicket.arrivalStatus !== 'waiting'}
                onClick={() => notifyOnMyWay(clientActiveLiveTicket.id)}
                className={`min-h-[46px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                  clientActiveLiveTicket.arrivalStatus === 'waiting'
                    ? 'bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] cursor-pointer'
                    : 'bg-[#10B981]/12 text-[#059669] dark:text-[#10B981] border border-[#10B981]/30 cursor-default'
                }`}
              >
                <Navigation className="w-4 h-4" />
                <span>
                  {clientActiveLiveTicket.arrivalStatus === 'waiting'
                    ? t.notifyOnMyWay
                    : t.onMyWaySent}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmCancelOpen(true)}
                className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/8 text-[#DC2626] dark:text-[#EF4444] text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#EF4444]/15 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.cancelSpot}</span>
              </button>
            </div>
          </article>
        )}
      </section>

      {/* Upcoming Scheduled */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
          {t.upcomingScheduledTitle}
        </h2>

        {!clientActiveScheduled ? (
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
            {t.noScheduledDesc}
          </div>
        ) : (
          <article className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {scheduledBarber && (
                  <Avatar src={scheduledBarber.photoUrl} alt={scheduledBarber.name} size="md" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37]" />
                    <span className="font-mono-num text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
                      {clientActiveScheduled.scheduledTime}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
                    {scheduledBarber?.name} ·{' '}
                    {clientActiveScheduled.serviceSnapshot
                      .map((s) => localize(s.name))
                      .join(' + ')}{' '}
                    ·{' '}
                    <span className="font-mono-num font-bold text-[#B5891E] dark:text-[#D4AF37]">
                      {state.shop.currency}
                      {clientActiveScheduled.totalPrice}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => cancelScheduledBooking(clientActiveScheduled.id)}
                className="min-h-[38px] px-3 rounded-xl border border-[#EF4444]/35 text-[#DC2626] dark:text-[#EF4444] text-xs font-semibold hover:bg-[#EF4444]/10 cursor-pointer shrink-0"
              >
                {t.cancelScheduled}
              </button>
            </div>

            <div className="rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-xs text-[#D97706] dark:text-[#F59E0B]">
              {t.scheduledHoldTag}
            </div>
          </article>
        )}
      </section>

      {/* Confirm Cancel Modal */}
      {confirmCancelOpen && clientActiveLiveTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setConfirmCancelOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 space-y-4 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
              {t.confirmCancelTitle}
            </h3>
            <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
              {t.confirmCancelDesc}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(false)}
                className="min-h-[44px] rounded-xl border border-[#E5E7EB] dark:border-[#262A33] text-xs font-semibold cursor-pointer"
              >
                {t.keepSpot}
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelClientTicket(clientActiveLiveTicket.id);
                  setConfirmCancelOpen(false);
                }}
                className="min-h-[44px] rounded-xl bg-[#EF4444] text-white text-xs font-bold cursor-pointer"
              >
                {t.yesCancelSpot}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
