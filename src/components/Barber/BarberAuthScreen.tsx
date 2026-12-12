import React, { useState } from 'react';
import { Check, Clock, KeyRound, Lock, ShieldCheck, Upload, UserPlus } from 'lucide-react';
import { BARBER_AVATAR_PRESETS, resizeImageFileToDataUrl } from '../../services/shopSyncService';
import { useFadeline } from '../../store/useFadelineStore';
import { Avatar } from '../shared/Avatar';
import { ShopStatusBadge } from '../shared/ShopStatusBadge';

export const BarberAuthScreen: React.FC = () => {
  const { state, t, getBarberRole, getBarberQueue, signInBarberProfile, registerNewBarber } =
    useFadeline();

  const isFreshShopSetup = !state.shop.code.trim() && state.shop.leadBarberId === null;

  const [shopCode, setShopCode] = useState(state.shop.code || 'FDL-402');
  const [name, setName] = useState('');
  const [photoUrl, setPhotoUrl] = useState(BARBER_AVATAR_PRESETS[1]);
  const [claimLead, setClaimLead] = useState(state.shop.leadBarberId === null);
  const [useDefaultSetup, setUseDefaultSetup] = useState(false);
  const [customShopName, setCustomShopName] = useState(state.shop.name);
  const [customLeadPhone, setCustomLeadPhone] = useState(state.shop.leadPhone);
  const [customOpenTime, setCustomOpenTime] = useState(state.shop.openTime);
  const [customCloseTime, setCustomCloseTime] = useState(state.shop.closeTime);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);

  const normalizedInputCode = shopCode.trim().toUpperCase();
  const normalizedStoredCode = state.shop.code.trim().toUpperCase();

  const isCodeValid = isFreshShopSetup
    ? normalizedInputCode.length >= 3
    : normalizedInputCode === normalizedStoredCode && normalizedStoredCode.length > 0;

  const isLeadLocked = state.shop.leadBarberId !== null;
  const shopDisplayName = state.shop.name.trim() || 'Fadeline';
  const approvedBarbers = state.barbers.filter((b) => b.approvalStatus !== 'pending');

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const resized = await resizeImageFileToDataUrl(file);
    if (resized) {
      setPhotoUrl(resized);
    }
  };

  const handleSelectProfile = (barberId: string) => {
    if (!isCodeValid) {
      setErrorMsg('لا يوجد صالون مسجل بهذا الكود حالياً، يرجى التحقق من الكود.');
      return;
    }
    setErrorMsg(null);
    setPendingNotice(null);
    signInBarberProfile(barberId);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFreshShopSetup && !normalizedStoredCode) {
      setErrorMsg('لا يوجد صالون مسجل بهذا الكود حالياً، يرجى إنشاء صالون أولاً.');
      return;
    }
    if (!isCodeValid) {
      setErrorMsg('لا يوجد صالون مسجل بهذا الكود حالياً، تأكد من كود الصالون.');
      return;
    }
    if (!name.trim()) {
      setErrorMsg(t.barberNamePlaceholder);
      return;
    }

    const willClaimLead = !isLeadLocked && claimLead;
    const shopSetupPayload =
      willClaimLead && (!useDefaultSetup || isFreshShopSetup)
        ? {
            name: customShopName.trim() || state.shop.name.trim() || 'Fadeline Shop',
            leadPhone: customLeadPhone.trim() || state.shop.leadPhone,
            openTime: customOpenTime,
            closeTime: customCloseTime,
          }
        : undefined;

    const res = registerNewBarber({
      shopCode: normalizedInputCode,
      name,
      photoUrl,
      claimLead: willClaimLead,
      customShopSetup: shopSetupPayload,
    });

    if (!res.ok) {
      setErrorMsg('لا يوجد صالون مسجل بهذا الكود حالياً، تأكد من كود الصالون.');
      return;
    }

    setErrorMsg(null);
    if (res.pending) {
      setPendingNotice(
        `تم إرسال طلب انضمام "${name.trim()}" إلى الصالون (${normalizedInputCode}) وحالته الآن (pending) بانتظار موافقة الحلاق الرئيسي في الإشعارات.`
      );
      setName('');
    } else {
      setPendingNotice(null);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-6 sm:py-10 space-y-6">
      {/* Shop Code Connection Header */}
      <section className="rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Avatar src={state.shop.photoUrl} alt={shopDisplayName} size="lg" rounded="2xl" />
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-[#F3F4F6]">
                {t.barberConnectTitle}
              </h1>
              <p className="text-xs sm:text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-0.5">
                {t.barberConnectSubtitle}
              </p>
            </div>
          </div>
          {normalizedStoredCode && <ShopStatusBadge />}
        </div>

        <div className="mt-5">
          <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1.5">
            {t.enterShopCode}
          </label>
          <div className="relative max-w-sm">
            <KeyRound className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37] absolute start-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={shopCode}
              onChange={(e) => {
                setShopCode(e.target.value.toUpperCase());
                setErrorMsg(null);
              }}
              placeholder="FDL-402"
              className="w-full min-h-[46px] ps-10 pe-4 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] font-mono-num text-sm font-semibold text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#B5891E] dark:focus:border-[#D4AF37]"
            />
          </div>
          {errorMsg && (
            <p className="mt-2 text-xs font-semibold text-[#DC2626] dark:text-[#EF4444]">
              {errorMsg}
            </p>
          )}
          {pendingNotice && (
            <div className="mt-3 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0" />
              <span>{pendingNotice}</span>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Existing Team Profiles */}
        <section className="rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 sm:p-6">
          <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.existingProfiles}
          </h2>
          <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-1 mb-4">
            {t.selectProfileHint}
          </p>

          {approvedBarbers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] p-6 text-center text-xs text-[#4B5563] dark:text-[#9CA3AF]">
              لا يوجد حلاقون معتمدون بعد. ابدأ بإنشاء حساب الحلاق الرئيسي من النموذج المجاور.
            </div>
          ) : (
            <div className="space-y-2.5">
              {approvedBarbers.map((barber) => {
                const role = getBarberRole(barber.id);
                const qCount = getBarberQueue(barber.id).length;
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
                    onClick={() => handleSelectProfile(barber.id)}
                    className="w-full min-h-[64px] p-3 rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] hover:border-[#B5891E] dark:hover:border-[#D4AF37] transition-colors flex items-center justify-between gap-3 text-start cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={barber.photoUrl} alt={barber.name} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6] truncate">
                          {barber.name}
                        </p>
                        <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] mt-0.5 flex items-center gap-1.5">
                          <span
                            className={
                              role === 'lead'
                                ? 'font-semibold text-[#B5891E] dark:text-[#D4AF37]'
                                : ''
                            }
                          >
                            {roleLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            {qCount} {t.waitingCount}
                          </span>
                        </p>
                      </div>
                    </div>

                    {role === 'lead' && (
                      <ShieldCheck className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Register New Barber */}
        <section className="rounded-3xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-3">
            <UserPlus className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37]" />
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
              {t.orRegisterNew}
            </h2>
          </div>

          {isLeadLocked ? (
            <div className="mb-4 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] p-3 flex items-start gap-2.5 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
              <Lock className="w-4 h-4 text-[#B5891E] dark:text-[#D4AF37] shrink-0 mt-0.5" />
              <span>{t.leadRoleLockedNote}</span>
            </div>
          ) : (
            <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setClaimLead(true)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold text-start cursor-pointer ${
                  claimLead
                    ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/15 text-[#B5891E] dark:text-[#D4AF37]'
                    : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-[#4B5563] dark:text-[#9CA3AF]'
                }`}
              >
                {t.claimLeadOption}
              </button>
              <button
                type="button"
                onClick={() => setClaimLead(false)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold text-start cursor-pointer ${
                  !claimLead
                    ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/15 text-[#B5891E] dark:text-[#D4AF37]'
                    : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-[#4B5563] dark:text-[#9CA3AF]'
                }`}
              >
                {t.claimTeamOption}
              </button>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1.5">
                {t.barberCardTitle}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.barberNamePlaceholder}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm text-[#111827] dark:text-[#F3F4F6] focus:outline-none focus:border-[#B5891E] dark:focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
                  {t.choosePhoto}
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B5891E] dark:text-[#D4AF37] cursor-pointer hover:underline">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t.uploadPhoto}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                {BARBER_AVATAR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPhotoUrl(preset)}
                    className={`relative rounded-full p-0.5 border-2 transition-colors cursor-pointer ${
                      photoUrl === preset
                        ? 'border-[#B5891E] dark:border-[#D4AF37]'
                        : 'border-transparent'
                    }`}
                  >
                    <Avatar src={preset} alt="Preset" size="md" />
                    {photoUrl === preset && (
                      <span className="absolute -bottom-0.5 -end-0.5 w-4 h-4 rounded-full bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </button>
                ))}
                {!BARBER_AVATAR_PRESETS.includes(photoUrl) && (
                  <div className="rounded-full p-0.5 border-2 border-[#B5891E] dark:border-[#D4AF37]">
                    <Avatar src={photoUrl} alt="Uploaded" size="md" />
                  </div>
                )}
              </div>
            </div>

            {!isLeadLocked && claimLead && (
              <div className="pt-2 border-t border-[#E5E7EB] dark:border-[#262A33] space-y-3">
                <p className="text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
                  {t.setupShopOptionTitle}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUseDefaultSetup(true)}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      useDefaultSetup
                        ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/15 text-[#B5891E] dark:text-[#D4AF37]'
                        : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-[#4B5563] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {t.useDefaultSetup}
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseDefaultSetup(false)}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                      !useDefaultSetup
                        ? 'border-[#B5891E] dark:border-[#D4AF37] bg-[#B5891E]/10 dark:bg-[#D4AF37]/15 text-[#B5891E] dark:text-[#D4AF37]'
                        : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-[#4B5563] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {t.customizeInitialSetup}
                  </button>
                </div>

                {(!useDefaultSetup || isFreshShopSetup) && (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={customShopName}
                      onChange={(e) => setCustomShopName(e.target.value)}
                      placeholder={t.shopNameLabel}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm"
                    />
                    <input
                      type="tel"
                      value={customLeadPhone}
                      onChange={(e) => setCustomLeadPhone(e.target.value)}
                      placeholder={t.leadPhoneLabel}
                      className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm font-mono-num"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="time"
                        value={customOpenTime}
                        onChange={(e) => setCustomOpenTime(e.target.value)}
                        className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm font-mono-num"
                      />
                      <input
                        type="time"
                        value={customCloseTime}
                        onChange={(e) => setCustomCloseTime(e.target.value)}
                        className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A37] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm font-mono-num"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] font-semibold text-sm hover:opacity-95 transition-opacity cursor-pointer"
            >
              {t.joinShopBtn}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
};
