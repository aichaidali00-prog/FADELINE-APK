import React, { useMemo, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Clock, Sparkles, X } from 'lucide-react';
import { useFadeline } from '../../store/useFadelineStore';
import { Avatar } from '../shared/Avatar';

interface BookingFlowModalProps {
  open: boolean;
  preselectedBarberId?: string;
  onClose: () => void;
  onCompleteNavigateToQueue: () => void;
}

function generateTimeSlots(openTime: string, closeTime: string): string[] {
  const [openH, openM] = openTime.split(':').map(Number);
  const [closeH, closeM] = closeTime.split(':').map(Number);
  const startMin = (openH || 9) * 60 + (openM || 0);
  const endMin = (closeH || 22) * 60 + (closeM || 0);

  const slots: string[] = [];
  for (let m = startMin; m <= endMin - 30; m += 30) {
    const hh = Math.floor(m / 60)
      .toString()
      .padStart(2, '0');
    const mm = (m % 60).toString().padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}

export const BookingFlowModal: React.FC<BookingFlowModalProps> = ({
  open,
  preselectedBarberId,
  onClose,
  onCompleteNavigateToQueue,
}) => {
  const {
    state,
    prefs,
    t,
    localize,
    getBarberRole,
    getBarberQueue,
    getFastestAvailableBarber,
    hasAnyActiveClientRequest,
    placeClientLiveRequest,
    placeClientScheduledBooking,
  } = useFadeline();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedBarberId, setSelectedBarberId] = useState<string>(
    () => preselectedBarberId || getFastestAvailableBarber()?.id || state.barbers[0]?.id || ''
  );
  const [isFastestSelected, setIsFastestSelected] = useState<boolean>(!preselectedBarberId);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() =>
    state.services.filter((s) => s.active).slice(0, 1).map((s) => s.id)
  );
  const [mode, setMode] = useState<'live' | 'schedule'>(() =>
    state.shop.status === 'open' ? 'live' : 'schedule'
  );
  const timeSlots = useMemo(
    () => generateTimeSlots(state.shop.openTime, state.shop.closeTime),
    [state.shop.openTime, state.shop.closeTime]
  );
  const [scheduledTime, setScheduledTime] = useState<string>(() => timeSlots[2] || timeSlots[0] || '14:00');
  const [clientName, setClientName] = useState<string>(prefs.clientName);
  const [confirmedTicketNum, setConfirmedTicketNum] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setStep(1);
      setErrorMsg(null);
      setConfirmedTicketNum(null);
      if (preselectedBarberId) {
        setSelectedBarberId(preselectedBarberId);
        setIsFastestSelected(false);
      } else {
        const fastest = getFastestAvailableBarber();
        setSelectedBarberId(fastest?.id || state.barbers[0]?.id || '');
        setIsFastestSelected(true);
      }
      setMode(state.shop.status === 'open' ? 'live' : 'schedule');
      if (selectedServiceIds.length === 0) {
        const firstActive = state.services.find((s) => s.active);
        if (firstActive) setSelectedServiceIds([firstActive.id]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, preselectedBarberId]);

  if (!open) return null;

  const activeServices = state.services.filter((s) => s.active);
  const chosenBarber =
    state.barbers.find((b) => b.id === selectedBarberId) ??
    getFastestAvailableBarber() ??
    state.barbers[0];

  const chosenServices = activeServices.filter((s) => selectedServiceIds.includes(s.id));
  const totalPrice = chosenServices.reduce((sum, s) => sum + s.price, 0);
  const clientsAheadCount = chosenBarber ? getBarberQueue(chosenBarber.id).length : 0;

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    if (!chosenBarber || chosenServices.length === 0) return;

    if (mode === 'live') {
      const res = placeClientLiveRequest(
        chosenBarber.id,
        chosenServices.map((s) => s.id),
        clientName
      );
      if (!res.ok) {
        setErrorMsg(
          res.reason === 'ACTIVE_EXISTS'
            ? t.activeTicketRuleNote
            : t.joinLiveDisabledClosed
        );
        return;
      }
      setConfirmedTicketNum(res.ticketNumber ?? clientsAheadCount + 1);
      setStep(5);
    } else {
      const res = placeClientScheduledBooking(
        chosenBarber.id,
        chosenServices.map((s) => s.id),
        scheduledTime,
        clientName
      );
      if (!res.ok) {
        setErrorMsg(t.activeTicketRuleNote);
        return;
      }
      setConfirmedTicketNum(null);
      setStep(5);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] text-[#111827] dark:text-[#F3F4F6] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5E7EB] dark:border-[#262A33] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">{t.bookingTitle}</h2>
            {step < 5 && !hasAnyActiveClientRequest && (
              <p className="font-mono-num text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                {step} / 4
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#4B5563] dark:text-[#9CA3AF] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {hasAnyActiveClientRequest && step !== 5 ? (
            <div className="rounded-2xl border border-[#B5891E]/40 dark:border-[#D4AF37]/40 bg-[#B5891E]/10 dark:bg-[#D4AF37]/10 p-5 space-y-3 text-center">
              <AlertCircle className="w-8 h-8 text-[#B5891E] dark:text-[#D4AF37] mx-auto" />
              <p className="text-sm font-semibold">{t.activeTicketRuleNote}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCompleteNavigateToQueue();
                }}
                className="min-h-[44px] px-5 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-xs font-bold cursor-pointer"
              >
                {t.activeTicketExistsCta}
              </button>
            </div>
          ) : step === 1 ? (
            <div className="space-y-3">
              <h3 className="text-sm font-bold">{t.step1Title}</h3>

              {/* Fastest Available Barber */}
              {(() => {
                const fastest = getFastestAvailableBarber();
                if (!fastest) return null;
                const fastestQueueCount = getBarberQueue(fastest.id).length;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBarberId(fastest.id);
                      setIsFastestSelected(true);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-start flex items-center justify-between gap-3 cursor-pointer ${
                      isFastestSelected
                        ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/12'
                        : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#B5891E]/20 dark:bg-[#D4AF37]/20 text-[#B5891E] dark:text-[#D4AF37] flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold">{t.fastestBarber}</p>
                        <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                          {fastest.name} · {fastestQueueCount} {t.clientsAheadShort}
                        </p>
                      </div>
                    </div>
                    {isFastestSelected && (
                      <Check className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37] shrink-0" />
                    )}
                  </button>
                );
              })()}

              <div className="space-y-2">
                {state.barbers.map((barber) => {
                  const selected = !isFastestSelected && selectedBarberId === barber.id;
                  const qCount = getBarberQueue(barber.id).length;
                  const role = getBarberRole(barber.id);
                  const roleLabel =
                    role === 'lead'
                      ? t.roleLead
                      : role === 'acting_lead'
                      ? t.roleActingLead
                      : t.roleTeam;

                  return (
                    <button
                      key={barber.id}
                      type="button"
                      onClick={() => {
                        setSelectedBarberId(barber.id);
                        setIsFastestSelected(false);
                      }}
                      className={`w-full min-h-[64px] p-3 rounded-2xl border flex items-center justify-between gap-3 text-start cursor-pointer ${
                        selected
                          ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/12'
                          : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar src={barber.photoUrl} alt={barber.name} size="md" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{barber.name}</p>
                          <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                            {roleLabel} ·{' '}
                            {barber.availability === 'available'
                              ? t.availAvailable
                              : barber.availability === 'busy'
                              ? t.availBusy
                              : t.availOnBreak}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#B5891E] dark:text-[#D4AF37] shrink-0">
                        {qCount} {t.clientsAheadShort}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : step === 2 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">{t.step2Title}</h3>
                <span className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">{t.payAtShop}</span>
              </div>
              <div className="space-y-2">
                {activeServices.map((svc) => {
                  const selected = selectedServiceIds.includes(svc.id);
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => toggleService(svc.id)}
                      className={`w-full min-h-[54px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-start cursor-pointer ${
                        selected
                          ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/12'
                          : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115]'
                      }`}
                    >
                      <span className="text-sm font-semibold">{localize(svc.name)}</span>
                      <span className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono-num text-sm font-bold text-[#B5891E] dark:text-[#D4AF37]">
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
          ) : step === 3 ? (
            <div className="space-y-4">
              <h3 className="text-sm font-bold">{t.step3Title}</h3>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  disabled={state.shop.status !== 'open'}
                  onClick={() => setMode('live')}
                  className={`p-4 rounded-2xl border text-start transition-colors ${
                    mode === 'live' && state.shop.status === 'open'
                      ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/12'
                      : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115]'
                  } ${
                    state.shop.status !== 'open'
                      ? 'opacity-50 cursor-not-allowed'
                      : 'cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">
                      {state.shop.status === 'open'
                        ? t.joinLiveNow
                        : state.shop.status === 'temp_closed'
                        ? t.joinLiveDisabledTemp
                        : t.joinLiveDisabledClosed}
                    </span>
                    <span className="font-mono-num text-xs font-bold text-[#B5891E] dark:text-[#D4AF37]">
                      {t.queuePositionPreview}: {clientsAheadCount}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMode('schedule')}
                  className={`p-4 rounded-2xl border text-start transition-colors cursor-pointer ${
                    mode === 'schedule'
                      ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/12'
                      : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">{t.scheduleLater}</span>
                    <Clock className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37]" />
                  </div>
                </button>
              </div>

              {mode === 'schedule' && (
                <div className="space-y-3 pt-1">
                  <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
                    {t.selectTimeSlot} ({state.shop.openTime} – {state.shop.closeTime})
                  </label>
                  <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto p-0.5">
                    {timeSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setScheduledTime(slot)}
                        className={`min-h-[38px] rounded-xl border font-mono-num text-xs font-semibold cursor-pointer ${
                          scheduledTime === slot
                            ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115]'
                            : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115]'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>

                  {/* Mandatory Scheduled Hold Notice */}
                  <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs text-[#D97706] dark:text-[#F59E0B] leading-relaxed">
                    {t.scheduledHoldNotice}
                  </div>
                </div>
              )}
            </div>
          ) : step === 4 ? (
            <div className="space-y-4">
              <h3 className="text-sm font-bold">{t.step4Title}</h3>

              <div>
                <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1.5">
                  {t.yourNameLabel}
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder={t.yourNamePlaceholder}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm"
                />
              </div>

              <div className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] p-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                    {t.selectedBarberLabel}
                  </span>
                  <span className="font-semibold">{chosenBarber?.name}</span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                    {t.selectedServicesLabel}
                  </span>
                  <span className="font-medium text-end">
                    {chosenServices.map((s) => localize(s.name)).join(' + ')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                    {mode === 'live' ? t.queuePositionPreview : t.selectTimeSlot}
                  </span>
                  <span className="font-mono-num font-bold">
                    {mode === 'live' ? clientsAheadCount : scheduledTime}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#262A33] flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold">{t.totalPriceLabel}</span>
                  <span className="font-mono-num text-base font-bold text-[#B5891E] dark:text-[#D4AF37]">
                    {state.shop.currency}
                    {totalPrice}
                  </span>
                </div>
              </div>

              {mode === 'schedule' && (
                <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs text-[#D97706] dark:text-[#F59E0B] leading-relaxed">
                  {t.scheduledHoldNotice}
                </div>
              )}

              {errorMsg && (
                <p className="text-xs font-semibold text-[#DC2626] dark:text-[#EF4444]">
                  {errorMsg}
                </p>
              )}
            </div>
          ) : (
            <div className="py-4 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-[#10B981] mx-auto" />
              <h3 className="font-display text-xl font-bold">{t.confirmedTitle}</h3>
              {confirmedTicketNum !== null ? (
                <p className="font-mono-num text-2xl font-bold text-[#B5891E] dark:text-[#D4AF37]">
                  {t.confirmedTicketNum} #{confirmedTicketNum}
                </p>
              ) : (
                <p className="font-mono-num text-lg font-bold text-[#B5891E] dark:text-[#D4AF37]">
                  {scheduledTime}
                </p>
              )}
              <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] max-w-sm mx-auto leading-relaxed">
                {mode === 'live'
                  ? `${chosenBarber?.name} · ${t.payAtShop}`
                  : t.scheduledHoldNotice}
              </p>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        {!hasAnyActiveClientRequest && step < 5 && (
          <div className="px-5 py-4 border-t border-[#E5E7EB] dark:border-[#262A33] flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
                className="min-h-[44px] px-4 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] text-xs font-semibold cursor-pointer"
              >
                {t.back}
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                type="button"
                disabled={step === 2 && chosenServices.length === 0}
                onClick={() => setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s))}
                className="min-h-[44px] px-6 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                {t.next}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirm}
                className="min-h-[44px] px-6 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-xs font-bold cursor-pointer"
              >
                {t.confirmBookingBtn}
              </button>
            )}
          </div>
        )}

        {step === 5 && (
          <div className="px-5 py-4 border-t border-[#E5E7EB] dark:border-[#262A33]">
            <button
              type="button"
              onClick={() => {
                onClose();
                onCompleteNavigateToQueue();
              }}
              className="w-full min-h-[46px] rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-sm font-bold cursor-pointer"
            >
              {t.viewTicket}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
