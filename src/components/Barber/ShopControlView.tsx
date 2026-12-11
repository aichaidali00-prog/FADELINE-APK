import React, { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  PauseCircle,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { SHOP_PHOTO_DEFAULT, resizeImageFileToDataUrl } from '../../services/shopSyncService';
import { useFadeline } from '../../store/useFadelineStore';
import type { ShopStatus } from '../../types/shop';
import { Avatar } from '../shared/Avatar';

export const ShopControlView: React.FC = () => {
  const {
    state,
    prefs,
    currentBarber,
    t,
    localize,
    canEditShop,
    getBarberRole,
    updateShopStatus,
    updateShopConfig,
    addShopService,
    updateShopService,
    deleteShopService,
  } = useFadeline();

  const [newNameEn, setNewNameEn] = useState('');
  const [newNameAr, setNewNameAr] = useState('');
  const [newNameFr, setNewNameFr] = useState('');
  const [newPrice, setNewPrice] = useState('25');

  if (!currentBarber) return null;

  const editable = canEditShop(currentBarber.id);
  const role = getBarberRole(currentBarber.id);

  const handleShopPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editable) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const resized = await resizeImageFileToDataUrl(file);
    if (resized) {
      updateShopConfig({ photoUrl: resized });
    }
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editable) return;
    const fallbackName = newNameEn.trim() || newNameAr.trim() || newNameFr.trim();
    if (!fallbackName) return;
    const parsedPrice = Math.max(1, Number(newPrice) || 20);
    addShopService({
      name: {
        en: newNameEn.trim() || fallbackName,
        ar: newNameAr.trim() || fallbackName,
        fr: newNameFr.trim() || fallbackName,
      },
      price: parsedPrice,
      active: true,
    });
    setNewNameEn('');
    setNewNameAr('');
    setNewNameFr('');
    setNewPrice('25');
  };

  const statusCards: {
    key: ShopStatus;
    label: string;
    icon: React.ReactNode;
    activeClass: string;
  }[] = [
    {
      key: 'open',
      label: t.statusOpen,
      icon: <CheckCircle2 className="w-4 h-4" />,
      activeClass: 'border-[#10B981] bg-[#10B981]/14 text-[#059669] dark:text-[#10B981]',
    },
    {
      key: 'temp_closed',
      label: t.statusTempClosed,
      icon: <PauseCircle className="w-4 h-4" />,
      activeClass: 'border-[#F59E0B] bg-[#F59E0B]/14 text-[#D97706] dark:text-[#F59E0B]',
    },
    {
      key: 'closed',
      label: t.statusClosed,
      icon: <XCircle className="w-4 h-4" />,
      activeClass: 'border-[#EF4444] bg-[#EF4444]/14 text-[#DC2626] dark:text-[#EF4444]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Permission Notice */}
      <section>
        <h1 className="font-display text-xl font-bold text-[#111827] dark:text-[#F3F4F6]">
          {t.shopControlTitle}
        </h1>
        <div
          className={`mt-2.5 rounded-2xl border p-3.5 flex items-center gap-2.5 text-xs font-medium ${
            editable
              ? 'border-[#B5891E]/35 dark:border-[#D4AF37]/35 bg-[#B5891E]/8 dark:bg-[#D4AF37]/10 text-[#B5891E] dark:text-[#D4AF37]'
              : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] text-[#4B5563] dark:text-[#9CA3AF]'
          }`}
        >
          {editable ? (
            <ShieldCheck className="w-4 h-4 shrink-0" />
          ) : (
            <Lock className="w-4 h-4 shrink-0" />
          )}
          <span>
            {role === 'lead'
              ? t.shopControlLeadNote
              : role === 'acting_lead'
              ? t.shopControlActingNote
              : t.shopControlReadOnlyNote}
          </span>
        </div>
      </section>

      {/* 1. Shop Status & Hours */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
          {t.shopStatusSection}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {statusCards.map((st) => {
            const selected = state.shop.status === st.key;
            return (
              <button
                key={st.key}
                type="button"
                disabled={!editable}
                onClick={() => updateShopStatus(st.key)}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                  selected
                    ? st.activeClass
                    : 'border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-[#4B5563] dark:text-[#9CA3AF]'
                } ${editable ? 'cursor-pointer' : 'cursor-not-allowed opacity-75'}`}
              >
                {st.icon}
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
              {t.openingTime}
            </label>
            <input
              type="time"
              disabled={!editable}
              value={state.shop.openTime}
              onChange={(e) => updateShopConfig({ openTime: e.target.value })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] font-mono-num text-sm disabled:opacity-70"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
              {t.closingTime}
            </label>
            <input
              type="time"
              disabled={!editable}
              value={state.shop.closeTime}
              onChange={(e) => updateShopConfig({ closeTime: e.target.value })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] font-mono-num text-sm disabled:opacity-70"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
              {t.workingDaysLabel}
            </label>
            <input
              type="text"
              disabled={!editable}
              value={localize(state.shop.workingDays)}
              onChange={(e) =>
                updateShopConfig({
                  workingDays: {
                    ...state.shop.workingDays,
                    [prefs.language]: e.target.value,
                  },
                })
              }
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm disabled:opacity-70"
            />
          </div>
        </div>
      </section>

      {/* 2. Services & Prices */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
          {t.servicesSection}
        </h2>

        <div className="space-y-2.5">
          {state.services.map((svc) => (
            <div
              key={svc.id}
              className="rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
                <input
                  type="text"
                  disabled={!editable}
                  value={localize(svc.name)}
                  onChange={(e) =>
                    updateShopService(svc.id, {
                      name: { ...svc.name, [prefs.language]: e.target.value },
                    })
                  }
                  className="sm:col-span-3 min-h-[40px] px-3 rounded-lg border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] text-sm font-medium text-[#111827] dark:text-[#F3F4F6] disabled:opacity-80"
                />
                <div className="relative">
                  <span className="absolute start-3 top-1/2 -translate-y-1/2 font-mono-num text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                    {state.shop.currency}
                  </span>
                  <input
                    type="number"
                    min={1}
                    disabled={!editable}
                    value={svc.price}
                    onChange={(e) =>
                      updateShopService(svc.id, {
                        price: Math.max(1, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full min-h-[40px] ps-7 pe-3 rounded-lg border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] font-mono-num text-sm font-bold text-[#B5891E] dark:text-[#D4AF37] disabled:opacity-80"
                  />
                </div>
              </div>

              {editable && (
                <div className="flex items-center justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateShopService(svc.id, { active: !svc.active })}
                    className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                      svc.active
                        ? 'border-[#10B981]/35 bg-[#10B981]/12 text-[#059669] dark:text-[#10B981]'
                        : 'border-[#E5E7EB] dark:border-[#262A33] text-[#4B5563] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {t.activeLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteShopService(svc.id)}
                    aria-label={t.deleteLabel}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#EF4444]/30 text-[#DC2626] dark:text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {editable && (
          <form
            onSubmit={handleAddService}
            className="pt-3 border-t border-[#E5E7EB] dark:border-[#262A33] grid grid-cols-1 sm:grid-cols-12 gap-2.5"
          >
            <input
              type="text"
              value={newNameEn}
              onChange={(e) => setNewNameEn(e.target.value)}
              placeholder={t.serviceNameEn}
              className="sm:col-span-4 min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-xs"
            />
            <input
              type="text"
              value={newNameAr}
              onChange={(e) => setNewNameAr(e.target.value)}
              placeholder={t.serviceNameAr}
              className="sm:col-span-3 min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-xs"
            />
            <input
              type="text"
              value={newNameFr}
              onChange={(e) => setNewNameFr(e.target.value)}
              placeholder={t.serviceNameFr}
              className="sm:col-span-2 min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-xs"
            />
            <input
              type="number"
              min={1}
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder={t.priceLabel}
              className="sm:col-span-1 min-h-[42px] px-2.5 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] font-mono-num text-xs"
            />
            <button
              type="submit"
              className="sm:col-span-2 min-h-[42px] px-3 rounded-xl bg-[#B5891E] dark:bg-[#D4AF37] text-white dark:text-[#0F1115] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addService}</span>
            </button>
          </form>
        )}
      </section>

      {/* 3. Shop Profile & Identity */}
      <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#181B20] p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F3F4F6]">
          {t.shopIdentitySection}
        </h2>

        <div className="flex flex-wrap items-center gap-4">
          <Avatar src={state.shop.photoUrl} alt={state.shop.name} size="xl" rounded="2xl" />
          {editable && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="min-h-[40px] px-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:border-[#B5891E] dark:hover:border-[#D4AF37]">
                <Upload className="w-3.5 h-3.5 text-[#B5891E] dark:text-[#D4AF37]" />
                <span>{t.uploadPhoto}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleShopPhotoUpload}
                  className="hidden"
                />
              </label>
              {state.shop.photoUrl !== SHOP_PHOTO_DEFAULT && (
                <button
                  type="button"
                  onClick={() => updateShopConfig({ photoUrl: SHOP_PHOTO_DEFAULT })}
                  className="min-h-[40px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] text-xs text-[#4B5563] dark:text-[#9CA3AF] cursor-pointer"
                >
                  Default
                </button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
              {t.shopNameLabel}
            </label>
            <input
              type="text"
              disabled={!editable}
              value={state.shop.name}
              onChange={(e) => updateShopConfig({ name: e.target.value })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm disabled:opacity-75"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
              {t.shopCode}
            </label>
            <input
              type="text"
              disabled={!editable}
              value={state.shop.code}
              onChange={(e) => updateShopConfig({ code: e.target.value.toUpperCase() })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] font-mono-num text-sm font-semibold disabled:opacity-75"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
              {t.leadPhoneLabel}
            </label>
            <input
              type="tel"
              disabled={!editable}
              value={state.shop.leadPhone}
              onChange={(e) => updateShopConfig({ leadPhone: e.target.value })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] font-mono-num text-sm disabled:opacity-75"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
              {t.shopAddressLabel}
            </label>
            <input
              type="text"
              disabled={!editable}
              value={localize(state.shop.address)}
              onChange={(e) =>
                updateShopConfig({
                  address: { ...state.shop.address, [prefs.language]: e.target.value },
                })
              }
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm disabled:opacity-75"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
              {t.mapLinkLabel}
            </label>
            <input
              type="url"
              disabled={!editable}
              value={state.shop.mapUrl}
              onChange={(e) => updateShopConfig({ mapUrl: e.target.value })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm disabled:opacity-75"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF] mb-1">
            {t.shopDetailsLabel}
          </label>
          <textarea
            rows={2}
            disabled={!editable}
            value={localize(state.shop.details)}
            onChange={(e) =>
              updateShopConfig({
                details: { ...state.shop.details, [prefs.language]: e.target.value },
              })
            }
            className="w-full p-3 rounded-xl border border-[#E5E7EB] dark:border-[#262A33] bg-[#F6F7F9] dark:bg-[#0F1115] text-sm disabled:opacity-75"
          />
        </div>
      </section>
    </div>
  );
};
