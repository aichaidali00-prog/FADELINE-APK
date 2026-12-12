import React from 'react';
import { ArrowRight, Clock, Scissors, Ticket } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import { Avatar } from '../shared/Avatar';
import { ShopStatusBadge } from '../shared/ShopStatusBadge';

interface ClientHomeViewProps {
  onOpenBooking: (preselectedBarberId?: string) => void;
  onGoToBookings: () => void;
}

export const ClientHomeView: React.FC<ClientHomeViewProps> = ({
  onOpenBooking,
  onGoToBookings,
}) => {
  const {
    state,
    t,
    localize,
    getBarberRole,
    getBarberQueue,
    clientActiveLiveTicket,
    clientActiveScheduled,
    hasAnyActiveClientRequest,
  } = useFadeline();

  const activeTicketBarber = clientActiveLiveTicket
    ? state.barbers.find((b) => b.id === clientActiveLiveTicket.barberId)
    : null;
  const activeBarberQueue = clientActiveLiveTicket
    ? getBarberQueue(clientActiveLiveTicket.barberId)
    : [];
  const activeTicketIndex = clientActiveLiveTicket
    ? activeBarberQueue.findIndex((item) => item.id === clientActiveLiveTicket.id)
    : -1;
  const clientsAhead = Math.max(0, activeTicketIndex);
  const ticketPos = activeTicketIndex + 1;

  const shopDisplayName = state.shop.name.trim() || 'Fadeline';
  const activeServices = state.services.filter((s) => s.active);
  const canPlaceNewBooking = state.barbers.length > 0 && activeServices.length > 0;

  const statusDescription =
    state.shop.status === 'open'
      ? t.statusOpenDesc
      : state.shop.status === 'temp_closed'
      ? t.statusTempClosedDesc
      : t.statusClosedDesc;

  const bookingCtaDesc = !canPlaceNewBooking
    ? 'سيظهر الحجز بمجرد تسجيل الحلاقين وإضافة الخدمات للصالون.'
    : state.shop.status === 'open'
    ? t.bookJoinDescOpen
    : state.shop.status === 'temp_closed'
    ? t.bookJoinDescTempClosed
    : t.bookJoinDescClosed;

  return (
    <div className="space-y-6">
      {/* 1. Shop Identity & 3-State Status Banner */}
      <section className="rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Avatar src={state.shop.photoUrl} alt={shopDisplayName} size="xl" rounded="2xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-bold text-[#111827] dark:text-[#F3F4F6]">
                  {shopDisplayName}
                </h1>
                {state.shop.code.trim() && <ShopStatusBadge />}
              </div>
              <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1">
                {statusDescription}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                <span className="inline-flex items-center gap-1 font-mono-num">
                  <Clock className="w-3.5 h-3.5 text-[#B5891E] dark:text-[#D4AF37]" />
                  {state.shop.openTime} – {state.shop.closeTime}
                </span>
                <span aria-hidden="true">·</span>
                <span>{localize(state.shop.workingDays)}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live Active Queue Banner (if client has an active live ticket) */}
      {clientActiveLiveTicket && activeTicketBarber && ticketPos > 0 && (
        <section className="rounded-2xl border-2 border-[#B5891E] dark:border-[#D4AF37] bg-[#FFFFFF] dark:bg-[#181B20] p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <Avatar src={activeTicketBarber.photoUrl} alt={activeTicketBarber.name} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num text-xs font-bold text-[#B5891E] dark:text-[#D4AF37]">
                    #{ticketPos}
                  </span>
                  <span aria-hidden="true" className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                    ·
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      ticketPos === 1
                        ? 'text-[#059669] dark:text-[#10B981]'
                        : ticketPos === 2
                        ? 'text-[#D97706] dark:text-[#F59E0B]'
                        : 'text-[#111827] dark:text-[#F3F4F6]'
                    }`}
                  >
                    {ticketPos === 1
                      ? t.chairReadyBadge
                      : ticketPos === 2
                      ? t.youAreNextBadge
                      : t.inQueueBadge}
                  </span>
                </div>
                <p className="text-base font-bold text-[#111827] dark:text-[#F3F4F6] mt-0.5">
                  <span className="font-mono-num">{clientsAhead}</span>{' '}
                  {clientsAhead === 1 ? t.clientAheadSingular : t.clientsAheadOfYou}
                </p>
                <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                  {activeTicketBarber.name} ·{' '}
                  {clientActiveLiveTicket.serviceSnapshot.map((s) => localize(s.name)).join(' + ')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToBookings}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Ticket className="w-4 h-4" />
              <span>{t.viewTicket}</span>
            </button>
          </div>
        </section>
      )}

      {/* 3. Prominent Book / Join Queue Card */}
      <section className="rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.bookJoinTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1">
            {hasAnyActiveClientRequest ? t.activeTicketRuleNote : bookingCtaDesc}
          </p>
          {clientActiveScheduled && !clientActiveLiveTicket && (
            <p className="text-xs font-semibold text-[#B5891E] dark:text-[#D4AF37] mt-1.5 font-mono-num">
              {t.upcomingScheduledTitle}: {clientActiveScheduled.scheduledTime}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={!hasAnyActiveClientRequest && !canPlaceNewBooking}
          onClick={() => {
            if (hasAnyActiveClientRequest) {
              onGoToBookings();
            } else if (canPlaceNewBooking) {
              onOpenBooking();
            }
          }}
          className="min-h-[48px] px-6 py-3 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-sm font-bold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>{hasAnyActiveClientRequest ? t.activeTicketExistsCta : t.bookJoinCta}</span>
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </button>
      </section>

      {/* 4. Barbers Team List & Services Menu (2-column on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Barbers Team */}
        <section className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.barbersTeamHeading}
          </h2>

          {state.barbers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-6 text-center text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              لا يوجد حلاقون متاحون في الطاقم حالياً.
            </div>
          ) : (
            <div className="space-y-2.5">
              {state.barbers.map((barber) => {
                const role = getBarberRole(barber.id);
                const qCount = getBarberQueue(barber.id).length;

                const roleLabel =
                  role === 'lead'
                    ? t.roleLead
                    : role === 'acting_lead'
                    ? t.roleActingLead
                    : t.roleTeam;

                const availLabel =
                  barber.availability === 'available'
                    ? t.availAvailable
                    : barber.availability === 'busy'
                    ? t.availBusy
                    : t.availOnBreak;

                const availColor =
                  barber.availability === 'available'
                    ? 'text-[#059669] dark:text-[#10B981]'
                    : barber.availability === 'busy'
                    ? 'text-[#B5891E] dark:text-[#D4AF37]'
                    : 'text-[#D97706] dark:text-[#F59E0B]';

                return (
                  <button
                    key={barber.id}
                    type="button"
                    disabled={!hasAnyActiveClientRequest && activeServices.length === 0}
                    onClick={() => {
                      if (hasAnyActiveClientRequest) {
                        onGoToBookings();
                      } else if (activeServices.length > 0) {
                        onOpenBooking(barber.id);
                      }
                    }}
                    className="w-full min-h-[72px] p-4 rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] hover:border-[#B5891E] dark:hover:border-[#D4AF37] transition-colors flex items-center justify-between gap-3 text-start cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Avatar src={barber.photoUrl} alt={barber.name} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#111827] dark:text-[#F3F4F6] truncate">
                          {barber.name}
                        </p>
                        <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span>{roleLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${availColor}`}>{availLabel}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-end shrink-0">
                      <p className="font-mono-num text-base font-bold text-[#B5891E] dark:text-[#D4AF37]">
                        {qCount}
                      </p>
                      <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">
                        {t.clientsAheadShort}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Services & Prices */}
        <section className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
              {t.servicesHeading}
            </h2>
            <span className="text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF]">
              {t.payAtShop}
            </span>
          </div>

          {activeServices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-6 text-center text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              لا توجد خدمات مفعلة حالياً.
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] divide-y divide-[#E5E7EB] dark:divide-[#262A33]">
              {activeServices.map((svc) => (
                <div
                  key={svc.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Scissors className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37] shrink-0" />
                    <span className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
                      {localize(svc.name)}
                    </span>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-[#B5891E] dark:text-[#D4AF37] shrink-0">
                    {state.shop.currency}
                    {svc.price}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
