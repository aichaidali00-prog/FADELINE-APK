import React from 'react';
import { Check, Crown, Shield, ShieldOff, UserCheck, X } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import { Avatar } from '../shared/Avatar';

export const ShopTeamView: React.FC = () => {
  const {
    state,
    currentBarber,
    pendingJoinBarbers,
    canEditShop,
    t,
    getBarberRole,
    getBarberQueue,
    assignActingLead,
    revokeActingLead,
    approveBarberJoinRequest,
    rejectBarberJoinRequest,
  } = useFadeline();

  if (!currentBarber) return null;

  const isCurrentLead = state.shop.leadBarberId === currentBarber.id;
  const canManageJoinRequests = canEditShop(currentBarber.id);
  const approvedBarbers = state.barbers.filter((b) => b.approvalStatus !== 'pending');

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();

  return (
    <div className="space-y-5">
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.shopTeamTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
            {t.shopTeamSubtitle}:{' '}
            <span className="font-mono-num font-semibold text-[#B5891E] dark:text-[#D4AF37]">
              {state.shop.code}
            </span>
          </p>
        </div>
      </section>

      {/* Pending Team Join Requests for Lead / Acting Lead */}
      {canManageJoinRequests && pendingJoinBarbers.length > 0 && (
        <section className="rounded-2xl border-2 border-[#B5891E]/55 dark:border-[#D4AF37]/55 bg-[#FFFFFF] dark:bg-[#181B20] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37]" />
              <h2 className="font-display text-sm sm:text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
                طلبات انضمام حلاقين بانتظار الموافقة
              </h2>
            </div>
            <span className="font-mono-num text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#B5891E]/12 dark:bg-[#D4AF37]/15 text-[#B5891E] dark:text-[#D4AF37]">
              {pendingJoinBarbers.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {pendingJoinBarbers.map((reqBarber) => (
              <div
                key={reqBarber.id}
                className="p-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={reqBarber.photoUrl} alt={reqBarber.name} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111827] dark:text-[#F3F4F6] truncate">
                      {reqBarber.name}
                    </p>
                    <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                      طلب انضمام كحلاق ثانوي بالكود{' '}
                      <span className="font-mono-num font-semibold text-[#B5891E] dark:text-[#D4AF37]">
                        {state.shop.code}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => approveBarberJoinRequest(reqBarber.id)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>موافقة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectBarberJoinRequest(reqBarber.id)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 text-[#DC2626] dark:text-[#EF4444] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#EF4444]/15 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>رفض</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Delegation Authority Info */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] px-4 py-3 text-xs text-[#4B5563] dark:text-[#9CA3AF] flex items-center gap-2.5">
        <Shield className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37] shrink-0" />
        <span>
          {state.shop.actingLeadBarberId ? t.actingLeadActiveBanner : t.onlyLeadCanDelegate}
        </span>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {approvedBarbers.map((barber) => {
          const role = getBarberRole(barber.id);
          const queue = getBarberQueue(barber.id);
          const activeChair = queue[0] ?? null;
          const completedToday = state.completedHistory.filter(
            (c) => c.barberId === barber.id && c.completedAt >= todayMs
          ).length;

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
            <article
              key={barber.id}
              className={`rounded-2xl p-5 bg-[#FFFFFF] dark:bg-[#181B20] border ${
                role === 'lead' || role === 'acting_lead'
                  ? 'border-[#B5891E]/45 dark:border-[#D4AF37]/45'
                  : 'border-[#E5E7EB] dark:border-[#262A33]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <Avatar src={barber.photoUrl} alt={barber.name} size="lg" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-bold text-[#111827] dark:text-[#F3F4F6] truncate">
                        {barber.name}
                      </h2>
                      {role === 'lead' && (
                        <Crown className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span
                        className={
                          role === 'lead' || role === 'acting_lead'
                            ? 'font-semibold text-[#B5891E] dark:text-[#D4AF37]'
                            : 'text-[#4B5563] dark:text-[#9CA3AF]'
                        }
                      >
                        {roleLabel}
                      </span>
                      <span aria-hidden="true" className="text-[#4B5563] dark:text-[#9CA3AF]">
                        ·
                      </span>
                      <span className={`font-semibold ${availColor}`}>{availLabel}</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#E5E7EB] dark:border-[#262A33] grid grid-cols-3 gap-2 text-start">
                <div>
                  <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">{t.chairNow}</p>
                  <p className="text-xs font-semibold text-[#111827] dark:text-[#F3F4F6] truncate mt-0.5">
                    {activeChair ? activeChair.clientName : t.noActiveChair}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">{t.waitingCount}</p>
                  <p className="font-mono-num text-sm font-bold text-[#B5891E] dark:text-[#D4AF37] mt-0.5">
                    {queue.length}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#4B5563] dark:text-[#9CA3AF]">{t.completedToday}</p>
                  <p className="font-mono-num text-sm font-bold text-[#111827] dark:text-[#F3F4F6] mt-0.5">
                    {completedToday}
                  </p>
                </div>
              </div>

              {/* Lead Barber ONLY Acting Lead Delegation Controls */}
              {isCurrentLead && barber.id !== state.shop.leadBarberId && (
                <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#262A33]">
                  {role === 'acting_lead' ? (
                    <button
                      type="button"
                      onClick={() => revokeActingLead()}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 text-[#DC2626] dark:text-[#EF4444] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#EF4444]/15 cursor-pointer"
                    >
                      <ShieldOff className="w-4 h-4" />
                      <span>{t.revokeActingLead}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => assignActingLead(barber.id)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#B5891E]/40 dark:border-[#D4AF37]/40 bg-[#B5891E]/10 dark:bg-[#D4AF37]/12 text-[#B5891E] dark:text-[#D4AF37] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#B5891E]/18 dark:hover:bg-[#D4AF37]/20 cursor-pointer"
                    >
                      <Shield className="w-4 h-4" />
                      <span>{t.assignActingLead}</span>
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
