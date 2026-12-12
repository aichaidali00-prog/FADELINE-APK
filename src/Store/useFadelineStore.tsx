import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { TRANSLATIONS, type TranslationKeys, pickLocalized } from '../i18n/translations';
import { FIREBASE_CONFIG, isFirebaseConfigured } from '../services/firebaseConfig';
import {
  fsActivateScheduledToQueue,
  fsDelegateActingLeadTx,
  fsDeleteQueueTicketWithEffects,
  fsDeleteScheduledBooking,
  fsDeleteServiceAuthorizedTx,
  fsMarkNotificationsRead,
  fsRegisterBarberTx,
  fsResolveJoinRequest,
  fsUpdateBarber,
  fsUpdateQueueTicketAndNotifs,
  fsUpdateShopAuthorizedTx,
  fsUpsertServiceAuthorizedTx,
  fsWriteQueueTicketAndNotifs,
  fsWriteScheduledBooking,
  subscribeToFirestoreShop,
} from '../services/firestoreSyncService';
import {
  loadDevicePreferences,
  playAlertBeep,
  saveDevicePreferences,
  shopSyncAdapter,
} from '../services/shopSyncService';
import type {
  AppNotification,
  AppRole,
  BarberProfile,
  BarberRole,
  CompletedCutRecord,
  DevicePreferences,
  Language,
  QueueTicket,
  ScheduledBooking,
  ShopConfig,
  ShopService,
  ShopState,
  ShopStatus,
  ThemeMode,
} from '../types/shop';

export type SyncMode = 'firebase' | 'local' | 'error';

interface PlaceBookingResult {
  ok: boolean;
  reason?: 'ACTIVE_EXISTS' | 'SHOP_NOT_OPEN' | 'INVALID_INPUT';
  ticketNumber?: number;
  barberName?: string;
}

interface FadelineContextValue {
  state: ShopState;
  prefs: DevicePreferences;
  appRole: AppRole;
  setAppRole: (role: AppRole) => void;
  t: Record<TranslationKeys, string>;
  localize: (text: { en: string; ar: string; fr: string }) => string;

  // Sync status (for non-intrusive Settings indicator)
  syncMode: SyncMode;
  firebaseProjectId: string;

  // Preferences
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (lang: Language) => void;
  setSoundAlerts: (enabled: boolean) => void;
  setClientName: (name: string) => void;

  // Helpers
  getBarberRole: (barberId: string) => BarberRole;
  canEditShop: (barberId: string | null) => boolean;
  getBarberQueue: (barberId: string) => QueueTicket[];
  getFastestAvailableBarber: () => BarberProfile | null;
  currentBarber: BarberProfile | null;
  pendingJoinBarbers: BarberProfile[];

  // Client active state
  clientActiveLiveTicket: QueueTicket | null;
  clientActiveScheduled: ScheduledBooking | null;
  hasAnyActiveClientRequest: boolean;

  // Isolated notifications
  visibleNotifications: AppNotification[];
  unreadCount: number;
  activeToast: AppNotification | null;
  dismissToast: () => void;
  markAllNotificationsRead: () => void;

  // Barber Auth & Registration
  signInBarberProfile: (barberId: string) => void;
  signOutBarber: () => void;
  registerNewBarber: (params: {
    shopCode: string;
    name: string;
    photoUrl: string;
    claimLead: boolean;
    customShopSetup?: Partial<Pick<ShopConfig, 'name' | 'leadPhone' | 'openTime' | 'closeTime'>>;
  }) => { ok: boolean; error?: string; barberId?: string; pending?: boolean };
  approveBarberJoinRequest: (barberId: string) => void;
  rejectBarberJoinRequest: (barberId: string) => void;

  // Barber Actions
  updateBarberProfile: (
    barberId: string,
    patch: Partial<Pick<BarberProfile, 'name' | 'photoUrl' | 'availability'>>
  ) => void;
  completeCurrentClient: (barberId: string) => void;
  skipNoShowClient: (barberId: string, ticketId: string) => void;
  markTicketArrived: (barberId: string, ticketId: string) => void;
  addWalkInClient: (barberId: string, clientName: string, serviceIds: string[]) => void;

  // Lead / Acting Lead Controls
  assignActingLead: (targetBarberId: string) => void;
  revokeActingLead: () => void;
  updateShopStatus: (status: ShopStatus) => void;
  updateShopConfig: (patch: Partial<ShopConfig>) => void;
  addShopService: (service: Omit<ShopService, 'id'>) => void;
  updateShopService: (serviceId: string, patch: Partial<ShopService>) => void;
  deleteShopService: (serviceId: string) => void;

  // Client Actions
  placeClientLiveRequest: (barberId: string, serviceIds: string[], clientName: string) => PlaceBookingResult;
  placeClientScheduledBooking: (
    barberId: string,
    serviceIds: string[],
    scheduledTime: string,
    clientName: string
  ) => PlaceBookingResult;
  notifyOnMyWay: (ticketId: string) => void;
  cancelClientTicket: (ticketId: string) => void;
  cancelScheduledBooking: (bookingId: string) => void;
}

const FadelineContext = createContext<FadelineContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function isApprovedBarber(barber: BarberProfile): boolean {
  return barber.approvalStatus !== 'pending';
}

function buildPromotionNotifications(
  barberId: string,
  barberName: string,
  updatedQueueForBarber: QueueTicket[]
): AppNotification[] {
  const list: AppNotification[] = [];
  const first = updatedQueueForBarber[0];
  const second = updatedQueueForBarber[1];

  if (first && !first.isWalkIn) {
    list.push({
      id: makeId('notif'),
      recipientType: 'client',
      recipientClientId: first.clientId,
      title: {
        en: 'Chair Ready — You Are #1',
        ar: 'الكرسي جاهز — دورك الآن #1',
        fr: 'Fauteuil Prêt — Vous êtes #1',
      },
      message: {
        en: `${barberName} is ready for you now.`,
        ar: `${barberName} جاهز لاستقبالك الآن.`,
        fr: `${barberName} est prêt à vous recevoir maintenant.`,
      },
      createdAt: Date.now(),
      read: false,
      category: 'queue_update',
    });
  }

  if (second && !second.isWalkIn) {
    list.push({
      id: makeId('notif'),
      recipientType: 'client',
      recipientClientId: second.clientId,
      title: {
        en: "You're Next (#2)",
        ar: 'أنت التالي (#2)',
        fr: 'Vous êtes le Prochain (#2)',
      },
      message: {
        en: `Only 1 client ahead of you with ${barberName}. Please head to the shop if nearby.`,
        ar: `زبون واحد فقط أمامك مع ${barberName}. يرجى الاستعداد للوصول.`,
        fr: `Plus qu'un client devant vous avec ${barberName}.`,
      },
      createdAt: Date.now(),
      read: false,
      category: 'queue_update',
    });
  }

  void barberId;
  return list;
}

export const FadelineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const firebaseEnabled = isFirebaseConfigured();
  const [state, setState] = useState<ShopState>(() => shopSyncAdapter.loadState());
  const [prefs, setPrefs] = useState<DevicePreferences>(() => loadDevicePreferences());
  const [appRole, setAppRole] = useState<AppRole>('landing');
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);
  const [syncMode, setSyncMode] = useState<SyncMode>(firebaseEnabled ? 'firebase' : 'local');

  const seenNotificationIdsRef = useRef<Set<string>>(new Set());
  const debounceTimersRef = useRef<Record<string, number>>({});

  // Sync HTML theme & language direction
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dir = prefs.language === 'ar' ? 'rtl' : 'ltr';
    root.lang = prefs.language;
  }, [prefs.theme, prefs.language]);

  // Real-time cloud sync via Firebase Firestore OR cross-tab local fallback
  useEffect(() => {
    if (!firebaseEnabled) {
      setSyncMode('local');
      const unsub = shopSyncAdapter.subscribe((incomingState) => {
        setState(incomingState);
      });
      return unsub;
    }

    let cancelled = false;
    const unsubFirestore = subscribeToFirestoreShop(
      state,
      (updater) => {
        setState((prev) => {
          const next = updater(prev);
          shopSyncAdapter.saveState(next);
          return next;
        });
      },
      (status) => {
        if (cancelled) return;
        if (status.connected) setSyncMode('firebase');
        else if (status.error) setSyncMode('error');
      }
    );

    return () => {
      cancelled = true;
      unsubFirestore();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseEnabled]);

  const commitState = useCallback((updater: (prev: ShopState) => ShopState) => {
    setState((prev) => {
      const next = updater(prev);
      const stamped: ShopState = {
        ...next,
        version: prev.version + 1,
        updatedAt: Date.now(),
      };
      shopSyncAdapter.saveState(stamped);
      return stamped;
    });
  }, []);

  const updatePrefs = useCallback((updater: (prev: DevicePreferences) => DevicePreferences) => {
    setPrefs((prev) => {
      const next = updater(prev);
      saveDevicePreferences(next);
      return next;
    });
  }, []);

  const approvedBarbers = useMemo(
    () => state.barbers.filter(isApprovedBarber),
    [state.barbers]
  );

  const pendingJoinBarbers = useMemo(
    () => state.barbers.filter((b) => b.approvalStatus === 'pending'),
    [state.barbers]
  );

  // Scheduled slot auto-activator (checks every 4 seconds)
  const activateScheduledItem = useCallback(
    (bookingId?: string): boolean => {
      const now = Date.now();
      const target = bookingId
        ? state.scheduledBookings.find((b) => b.id === bookingId)
        : state.scheduledBookings.find((b) => now >= b.scheduledTimestamp);

      if (!target) return false;

      const barber = approvedBarbers.find((b) => b.id === target.barberId);
      const barberQueueBefore = state.liveQueue.filter((t) => t.barberId === target.barberId);
      const newPos = barberQueueBefore.length + 1;

      const newTicket: QueueTicket = {
        id: makeId('tkt'),
        clientId: target.clientId,
        clientName: target.clientName,
        barberId: target.barberId,
        serviceIds: target.serviceIds,
        serviceSnapshot: target.serviceSnapshot,
        totalPrice: target.totalPrice,
        createdAt: Date.now(),
        arrivalStatus: 'waiting',
        activatedFromSchedule: true,
      };

      const barberNotif: AppNotification = {
        id: makeId('notif'),
        recipientType: 'barber',
        recipientBarberId: target.barberId,
        title: {
          en: 'Scheduled Client Entered Queue',
          ar: 'دخل حجز مجدول إلى الدور',
          fr: 'Client Planifié Entré en File',
        },
        message: {
          en: `${target.clientName} (${target.scheduledTime}) is now #${newPos} in your queue.`,
          ar: `${target.clientName} (موعد ${target.scheduledTime}) أصبح رقم #${newPos} في دورك.`,
          fr: `${target.clientName} (${target.scheduledTime}) est maintenant #${newPos} dans votre file.`,
        },
        createdAt: Date.now(),
        read: false,
        category: 'schedule',
      };

      const clientNotif: AppNotification = {
        id: makeId('notif'),
        recipientType: 'client',
        recipientClientId: target.clientId,
        title: {
          en: `Scheduled Slot Activated (#${newPos})`,
          ar: `تم تفعيل موعدك المجدول (#${newPos})`,
          fr: `Créneau Planifié Activé (#${newPos})`,
        },
        message: {
          en: `Your ${target.scheduledTime} booking with ${barber?.name || 'your barber'} is now in the live queue at #${newPos}.`,
          ar: `موعدك الساعة ${target.scheduledTime} مع ${barber?.name || 'الحلاق'} دخل الدور المباشر برقم #${newPos}.`,
          fr: `Votre créneau de ${target.scheduledTime} avec ${barber?.name || 'votre barbier'} est entré en file (#${newPos}).`,
        },
        createdAt: Date.now(),
        read: false,
        category: 'schedule',
      };

      commitState((prev) => {
        if (!prev.scheduledBookings.some((b) => b.id === target.id)) return prev;
        return {
          ...prev,
          scheduledBookings: prev.scheduledBookings.filter((b) => b.id !== target.id),
          liveQueue: [...prev.liveQueue, newTicket],
          notifications: [barberNotif, clientNotif, ...prev.notifications].slice(0, 80),
        };
      });

      if (firebaseEnabled) {
        void fsActivateScheduledToQueue(target.id, newTicket, [barberNotif, clientNotif]);
      }

      return true;
    },
    [approvedBarbers, commitState, firebaseEnabled, state.liveQueue, state.scheduledBookings]
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      activateScheduledItem();
    }, 4000);
    return () => window.clearInterval(timer);
  }, [activateScheduledItem]);

  const currentBarber = useMemo(() => {
    if (!prefs.signedInBarberId) return null;
    const found = state.barbers.find((b) => b.id === prefs.signedInBarberId) ?? null;
    if (!found || found.approvalStatus === 'pending') return null;
    return found;
  }, [state.barbers, prefs.signedInBarberId]);

  const getBarberRole = useCallback(
    (barberId: string): BarberRole => {
      if (state.shop.leadBarberId === barberId) return 'lead';
      if (state.shop.actingLeadBarberId === barberId) return 'acting_lead';
      return 'team';
    },
    [state.shop.leadBarberId, state.shop.actingLeadBarberId]
  );

  const canEditShop = useCallback(
    (barberId: string | null): boolean => {
      if (!barberId) return false;
      return (
        state.shop.leadBarberId === barberId ||
        state.shop.actingLeadBarberId === barberId
      );
    },
    [state.shop.leadBarberId, state.shop.actingLeadBarberId]
  );

  const getBarberQueue = useCallback(
    (barberId: string): QueueTicket[] => {
      return state.liveQueue.filter((t) => t.barberId === barberId);
    },
    [state.liveQueue]
  );

  const getFastestAvailableBarber = useCallback((): BarberProfile | null => {
    const candidates = approvedBarbers.filter((b) => b.availability !== 'on_break');
    const pool = candidates.length > 0 ? candidates : approvedBarbers;
    if (pool.length === 0) return null;

    return [...pool].sort((a, b) => {
      const aAvailScore = a.availability === 'available' ? 0 : 1;
      const bAvailScore = b.availability === 'available' ? 0 : 1;
      const aCount = state.liveQueue.filter((t) => t.barberId === a.id).length;
      const bCount = state.liveQueue.filter((t) => t.barberId === b.id).length;
      if (aCount !== bCount) return aCount - bCount;
      return aAvailScore - bAvailScore;
    })[0];
  }, [approvedBarbers, state.liveQueue]);

  // Client active ticket & scheduled booking (strictly single active request check)
  const clientActiveLiveTicket = useMemo(() => {
    return state.liveQueue.find((t) => t.clientId === prefs.clientId) ?? null;
  }, [state.liveQueue, prefs.clientId]);

  const clientActiveScheduled = useMemo(() => {
    return state.scheduledBookings.find((b) => b.clientId === prefs.clientId) ?? null;
  }, [state.scheduledBookings, prefs.clientId]);

  const hasAnyActiveClientRequest = Boolean(clientActiveLiveTicket || clientActiveScheduled);

  // Strictly isolated notifications per role & identity
  const visibleNotifications = useMemo(() => {
    if (appRole === 'barber') {
      if (!prefs.signedInBarberId) return [];
      return state.notifications.filter(
        (n) =>
          n.recipientType === 'barber' &&
          n.recipientBarberId === prefs.signedInBarberId
      );
    }
    if (appRole === 'client') {
      return state.notifications.filter(
        (n) =>
          n.recipientType === 'client' &&
          (!n.recipientClientId || n.recipientClientId === prefs.clientId)
      );
    }
    return state.notifications.filter(
      (n) => n.category === 'shop_status' && n.recipientType === 'client'
    );
  }, [appRole, prefs.signedInBarberId, prefs.clientId, state.notifications]);

  const unreadCount = useMemo(
    () => visibleNotifications.filter((n) => !n.read).length,
    [visibleNotifications]
  );

  // Toast trigger for newly arriving isolated notifications
  useEffect(() => {
    if (visibleNotifications.length === 0) return;
    const latest = visibleNotifications[0];
    if (!latest.read && !seenNotificationIdsRef.current.has(latest.id)) {
      if (Date.now() - latest.createdAt < 12000) {
        seenNotificationIdsRef.current.add(latest.id);
        setActiveToast(latest);
        if (prefs.soundAlerts) {
          playAlertBeep();
        }
      } else {
        seenNotificationIdsRef.current.add(latest.id);
      }
    }
  }, [visibleNotifications, prefs.soundAlerts]);

  useEffect(() => {
    if (!activeToast) return;
    const timer = window.setTimeout(() => setActiveToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [activeToast]);

  const dismissToast = useCallback(() => setActiveToast(null), []);

  const markAllNotificationsRead = useCallback(() => {
    const idsToMark: string[] = [];
    commitState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => {
        if (
          appRole === 'barber' &&
          n.recipientType === 'barber' &&
          n.recipientBarberId === prefs.signedInBarberId &&
          !n.read
        ) {
          idsToMark.push(n.id);
          return { ...n, read: true };
        }
        if (
          appRole === 'client' &&
          n.recipientType === 'client' &&
          (!n.recipientClientId || n.recipientClientId === prefs.clientId) &&
          !n.read
        ) {
          idsToMark.push(n.id);
          return { ...n, read: true };
        }
        return n;
      }),
    }));

    if (firebaseEnabled && idsToMark.length > 0) {
      void fsMarkNotificationsRead(idsToMark);
    }
  }, [appRole, commitState, firebaseEnabled, prefs.clientId, prefs.signedInBarberId]);

  const setTheme = useCallback(
    (theme: ThemeMode) => updatePrefs((p) => ({ ...p, theme })),
    [updatePrefs]
  );

  const setLanguage = useCallback(
    (language: Language) => updatePrefs((p) => ({ ...p, language })),
    [updatePrefs]
  );

  const setSoundAlerts = useCallback(
    (soundAlerts: boolean) => updatePrefs((p) => ({ ...p, soundAlerts })),
    [updatePrefs]
  );

  const setClientName = useCallback(
    (clientName: string) => updatePrefs((p) => ({ ...p, clientName })),
    [updatePrefs]
  );

  // Barber Auth & Join Requests
  const signInBarberProfile = useCallback(
    (barberId: string) => {
      updatePrefs((p) => ({ ...p, signedInBarberId: barberId }));
    },
    [updatePrefs]
  );

  const signOutBarber = useCallback(() => {
    updatePrefs((p) => ({ ...p, signedInBarberId: null }));
  }, [updatePrefs]);

  const registerNewBarber = useCallback(
    (params: {
      shopCode: string;
      name: string;
      photoUrl: string;
      claimLead: boolean;
      customShopSetup?: Partial<Pick<ShopConfig, 'name' | 'leadPhone' | 'openTime' | 'closeTime'>>;
    }) => {
      const cleanedCode = params.shopCode.trim().toUpperCase();
      const storedCode = state.shop.code.trim().toUpperCase();
      const isInitialSetup = !storedCode && state.shop.leadBarberId === null;

      if (!isInitialSetup && cleanedCode !== storedCode) {
        return { ok: false, error: 'INVALID_CODE' };
      }
      if (!cleanedCode) {
        return { ok: false, error: 'INVALID_CODE' };
      }

      const trimmedName = params.name.trim();
      if (!trimmedName) {
        return { ok: false, error: 'NAME_REQUIRED' };
      }

      const newId = makeId('barber');
      const canClaimLead = state.shop.leadBarberId === null && params.claimLead;
      const needsLeadApproval = state.shop.leadBarberId !== null && !canClaimLead;

      const newBarber: BarberProfile = {
        id: newId,
        name: trimmedName,
        photoUrl: params.photoUrl,
        availability: 'available',
        joinedAt: Date.now(),
        approvalStatus: needsLeadApproval ? 'pending' : 'approved',
      };

      const joinRequestNotif: AppNotification | null =
        needsLeadApproval && state.shop.leadBarberId
          ? {
              id: makeId('notif'),
              recipientType: 'barber',
              recipientBarberId: state.shop.leadBarberId,
              relatedBarberId: newId,
              title: {
                en: 'Team Join Request',
                ar: 'طلب انضمام حلاق جديد',
                fr: "Demande d'Ajout à l'Équipe",
              },
              message: {
                en: `${trimmedName} requested to join shop ${cleanedCode}. Approve or reject in Team.`,
                ar: `طلب ${trimmedName} الانضمام إلى الصالون (${cleanedCode}). وافق أو ارفض من قسم الطاقم.`,
                fr: `${trimmedName} a demandé à rejoindre le salon (${cleanedCode}).`,
              },
              createdAt: Date.now(),
              read: false,
              category: 'join_request',
            }
          : null;

      const shopPatch: Partial<ShopConfig> = {
        ...(isInitialSetup ? { code: cleanedCode } : {}),
        ...(canClaimLead && params.customShopSetup ? params.customShopSetup : {}),
        ...(canClaimLead ? { leadBarberId: newId } : {}),
      };

      commitState((prev) => {
        const allowLead = prev.shop.leadBarberId === null && params.claimLead;
        return {
          ...prev,
          shop: {
            ...prev.shop,
            ...(!prev.shop.code.trim() && prev.shop.leadBarberId === null
              ? { code: cleanedCode }
              : {}),
            ...(allowLead && params.customShopSetup ? params.customShopSetup : {}),
            leadBarberId: allowLead ? newId : prev.shop.leadBarberId,
          },
          barbers: [...prev.barbers, newBarber],
          notifications: joinRequestNotif
            ? [joinRequestNotif, ...prev.notifications].slice(0, 80)
            : prev.notifications,
        };
      });

      if (firebaseEnabled) {
        void fsRegisterBarberTx(
          newBarber,
          canClaimLead,
          Object.keys(shopPatch).length > 0 ? shopPatch : undefined,
          joinRequestNotif
        );
      }

      if (!needsLeadApproval) {
        updatePrefs((p) => ({ ...p, signedInBarberId: newId }));
        return { ok: true, barberId: newId, pending: false };
      }

      return { ok: true, barberId: newId, pending: true };
    },
    [commitState, firebaseEnabled, state.shop.code, state.shop.leadBarberId, updatePrefs]
  );

  const approveBarberJoinRequest = useCallback(
    (barberId: string) => {
      if (!canEditShop(prefs.signedInBarberId)) return;
      const target = state.barbers.find((b) => b.id === barberId);
      if (!target) return;

      const barberNotif: AppNotification = {
        id: makeId('notif'),
        recipientType: 'barber',
        recipientBarberId: barberId,
        title: {
          en: 'Join Request Approved',
          ar: 'تمت الموافقة على طلب الانضمام',
          fr: 'Demande Approuvée',
        },
        message: {
          en: `Welcome to ${state.shop.name || 'the shop'}! You can now sign in to your barber account.`,
          ar: `مرحباً بك في ${state.shop.name || 'الصالون'}! يمكنك الآن تسجيل الدخول إلى حسابك.`,
          fr: `Bienvenue dans ${state.shop.name || 'le salon'} ! Vous pouvez maintenant vous connecter.`,
        },
        createdAt: Date.now(),
        read: false,
        category: 'join_request',
      };

      commitState((prev) => ({
        ...prev,
        barbers: prev.barbers.map((b) =>
          b.id === barberId ? { ...b, approvalStatus: 'approved', availability: 'available' } : b
        ),
        notifications: [barberNotif, ...prev.notifications].slice(0, 80),
      }));

      if (firebaseEnabled) {
        void fsResolveJoinRequest(barberId, true, [barberNotif]);
      }
    },
    [canEditShop, commitState, firebaseEnabled, prefs.signedInBarberId, state.barbers, state.shop.name]
  );

  const rejectBarberJoinRequest = useCallback(
    (barberId: string) => {
      if (!canEditShop(prefs.signedInBarberId)) return;
      const target = state.barbers.find((b) => b.id === barberId);
      if (!target) return;

      const barberNotif: AppNotification = {
        id: makeId('notif'),
        recipientType: 'barber',
        recipientBarberId: barberId,
        title: {
          en: 'Join Request Declined',
          ar: 'تم رفض طلب الانضمام',
          fr: 'Demande Refusée',
        },
        message: {
          en: `Your request to join ${state.shop.name || 'the shop'} was not approved.`,
          ar: `لم تتم الموافقة على طلب انضمامك إلى ${state.shop.name || 'الصالون'}.`,
          fr: `Votre demande pour rejoindre ${state.shop.name || 'le salon'} a été refusée.`,
        },
        createdAt: Date.now(),
        read: false,
        category: 'join_request',
      };

      commitState((prev) => ({
        ...prev,
        barbers: prev.barbers.filter((b) => b.id !== barberId),
        notifications: [barberNotif, ...prev.notifications].slice(0, 80),
      }));

      if (firebaseEnabled) {
        void fsResolveJoinRequest(barberId, false, [barberNotif]);
      }
    },
    [canEditShop, commitState, firebaseEnabled, prefs.signedInBarberId, state.barbers, state.shop.name]
  );

  // Barber Operations
  const updateBarberProfile = useCallback(
    (barberId: string, patch: Partial<Pick<BarberProfile, 'name' | 'photoUrl' | 'availability'>>) => {
      commitState((prev) => ({
        ...prev,
        barbers: prev.barbers.map((b) => (b.id === barberId ? { ...b, ...patch } : b)),
      }));
      if (firebaseEnabled) {
        void fsUpdateBarber(barberId, patch);
      }
    },
    [commitState, firebaseEnabled]
  );

  const completeCurrentClient = useCallback(
    (barberId: string) => {
      const barber = approvedBarbers.find((b) => b.id === barberId);
      const barberQueue = state.liveQueue.filter((t) => t.barberId === barberId);
      if (barberQueue.length === 0) return;

      const completedTicket = barberQueue[0];
      const remainingForBarber = barberQueue.slice(1);
      const completedRecord: CompletedCutRecord = {
        id: makeId('cmp'),
        barberId,
        clientName: completedTicket.clientName,
        totalPrice: completedTicket.totalPrice,
        completedAt: Date.now(),
        serviceNames: completedTicket.serviceSnapshot.map((s) => s.name),
      };
      const promoNotifs = buildPromotionNotifications(
        barberId,
        barber?.name || 'Barber',
        remainingForBarber
      );

      commitState((prev) => {
        if (!prev.liveQueue.some((t) => t.id === completedTicket.id)) return prev;
        return {
          ...prev,
          liveQueue: prev.liveQueue.filter((t) => t.id !== completedTicket.id),
          completedHistory: [completedRecord, ...prev.completedHistory],
          notifications: [...promoNotifs, ...prev.notifications].slice(0, 80),
        };
      });

      if (firebaseEnabled) {
        void fsDeleteQueueTicketWithEffects(completedTicket.id, completedRecord, promoNotifs);
      }
    },
    [approvedBarbers, commitState, firebaseEnabled, state.liveQueue]
  );

  const skipNoShowClient = useCallback(
    (barberId: string, ticketId: string) => {
      const barber = approvedBarbers.find((b) => b.id === barberId);
      const target = state.liveQueue.find((t) => t.id === ticketId && t.barberId === barberId);
      if (!target) return;

      const updatedLiveQueue = state.liveQueue.filter((t) => t.id !== ticketId);
      const remainingForBarber = updatedLiveQueue.filter((t) => t.barberId === barberId);

      const skipNotifs: AppNotification[] = [];
      if (!target.isWalkIn) {
        skipNotifs.push({
          id: makeId('notif'),
          recipientType: 'client',
          recipientClientId: target.clientId,
          title: {
            en: 'Ticket Skipped (No-Show)',
            ar: 'تم تخطي التذكرة (عدم الحضور)',
            fr: 'Ticket Passé (Absence)',
          },
          message: {
            en: `${barber?.name || 'Your barber'} marked your spot as skipped because you didn't arrive in time. Any new request will start at the current queue position.`,
            ar: `قام ${barber?.name || 'الحلاق'} بتخطي دورك لعدم الحضور في الوقت. أي طلب جديد سيبدأ حسب ترتيب الدور الحالي.`,
            fr: `${barber?.name || 'Votre barbier'} a passé votre tour pour absence. Toute nouvelle demande repartira selon la file actuelle.`,
          },
          createdAt: Date.now(),
          read: false,
          category: 'queue_skip',
        });
      }

      const promoNotifs = buildPromotionNotifications(
        barberId,
        barber?.name || 'Barber',
        remainingForBarber
      );
      const allNotifs = [...skipNotifs, ...promoNotifs];

      commitState((prev) => {
        if (!prev.liveQueue.some((t) => t.id === ticketId)) return prev;
        return {
          ...prev,
          liveQueue: prev.liveQueue.filter((t) => t.id !== ticketId),
          notifications: [...allNotifs, ...prev.notifications].slice(0, 80),
        };
      });

      if (firebaseEnabled) {
        void fsDeleteQueueTicketWithEffects(ticketId, null, allNotifs);
      }
    },
    [approvedBarbers, commitState, firebaseEnabled, state.liveQueue]
  );

  const markTicketArrived = useCallback(
    (barberId: string, ticketId: string) => {
      commitState((prev) => ({
        ...prev,
        liveQueue: prev.liveQueue.map((t) =>
          t.id === ticketId && t.barberId === barberId ? { ...t, arrivalStatus: 'arrived' } : t
        ),
      }));
      if (firebaseEnabled) {
        void fsUpdateQueueTicketAndNotifs(ticketId, { arrivalStatus: 'arrived' }, []);
      }
    },
    [commitState, firebaseEnabled]
  );

  const addWalkInClient = useCallback(
    (barberId: string, clientName: string, serviceIds: string[]) => {
      const trimmed = clientName.trim() || 'Walk-in Guest';
      const selectedServices = state.services.filter((s) => serviceIds.includes(s.id));
      const fallback = state.services[0];
      const snapshot = (
        selectedServices.length > 0 ? selectedServices : fallback ? [fallback] : []
      ).map((s) => ({
        id: s.id,
        name: s.name,
        price: s.price,
      }));
      const totalPrice = snapshot.reduce((sum, s) => sum + s.price, 0);

      const ticket: QueueTicket = {
        id: makeId('tkt'),
        clientId: `walkin_${Date.now()}`,
        clientName: trimmed,
        barberId,
        serviceIds: snapshot.map((s) => s.id),
        serviceSnapshot: snapshot,
        totalPrice,
        createdAt: Date.now(),
        arrivalStatus: 'arrived',
        isWalkIn: true,
      };

      commitState((prev) => ({
        ...prev,
        liveQueue: [...prev.liveQueue, ticket],
      }));

      if (firebaseEnabled) {
        void fsWriteQueueTicketAndNotifs(ticket, []);
      }
    },
    [commitState, firebaseEnabled, state.services]
  );

  // Lead Barber & Acting Lead Delegation
  const assignActingLead = useCallback(
    (targetBarberId: string) => {
      if (prefs.signedInBarberId !== state.shop.leadBarberId) return;
      if (targetBarberId === state.shop.leadBarberId) return;

      commitState((prev) => {
        if (prefs.signedInBarberId !== prev.shop.leadBarberId) return prev;
        return {
          ...prev,
          shop: {
            ...prev.shop,
            actingLeadBarberId: targetBarberId,
          },
        };
      });

      if (firebaseEnabled) {
        void fsDelegateActingLeadTx(prefs.signedInBarberId, targetBarberId);
      }
    },
    [commitState, firebaseEnabled, prefs.signedInBarberId, state.shop.leadBarberId]
  );

  const revokeActingLead = useCallback(() => {
    if (prefs.signedInBarberId !== state.shop.leadBarberId) return;

    commitState((prev) => {
      if (prefs.signedInBarberId !== prev.shop.leadBarberId) return prev;
      return {
        ...prev,
        shop: {
          ...prev.shop,
          actingLeadBarberId: null,
        },
      };
    });

    if (firebaseEnabled) {
      void fsDelegateActingLeadTx(prefs.signedInBarberId, null);
    }
  }, [commitState, firebaseEnabled, prefs.signedInBarberId, state.shop.leadBarberId]);

  const updateShopStatus = useCallback(
    (status: ShopStatus) => {
      if (!canEditShop(prefs.signedInBarberId)) return;
      if (state.shop.status === status) return;

      const shopLabel = state.shop.name.trim() || 'Fadeline';
      const statusLabel = {
        en: status === 'open' ? 'Open Now' : status === 'temp_closed' ? 'Temporarily Closed' : 'Closed',
        ar: status === 'open' ? 'مفتوح الآن' : status === 'temp_closed' ? 'مغلق مؤقتاً' : 'مغلق',
        fr: status === 'open' ? 'Ouvert' : status === 'temp_closed' ? 'Fermé Temporairement' : 'Fermé',
      };

      const notif: AppNotification = {
        id: makeId('notif'),
        recipientType: 'client',
        title: {
          en: `Shop Status: ${statusLabel.en}`,
          ar: `حالة الصالون: ${statusLabel.ar}`,
          fr: `Statut du Salon : ${statusLabel.fr}`,
        },
        message: {
          en: `${shopLabel} is now ${statusLabel.en}.`,
          ar: `أصبح صالون ${shopLabel} الآن: ${statusLabel.ar}.`,
          fr: `${shopLabel} est maintenant : ${statusLabel.fr}.`,
        },
        createdAt: Date.now(),
        read: false,
        category: 'shop_status',
      };

      commitState((prev) => ({
        ...prev,
        shop: { ...prev.shop, status },
        notifications: [notif, ...prev.notifications].slice(0, 80),
      }));

      if (firebaseEnabled) {
        void fsUpdateShopAuthorizedTx(prefs.signedInBarberId, { status }, [notif]);
      }
    },
    [canEditShop, commitState, firebaseEnabled, prefs.signedInBarberId, state.shop.name, state.shop.status]
  );

  const updateShopConfig = useCallback(
    (patch: Partial<ShopConfig>) => {
      if (!canEditShop(prefs.signedInBarberId)) return;
      const actingId = prefs.signedInBarberId;

      commitState((prev) => {
        if (!canEditShop(actingId)) return prev;
        return {
          ...prev,
          shop: { ...prev.shop, ...patch },
        };
      });

      if (firebaseEnabled) {
        const timerKey = 'shop_config_patch';
        if (debounceTimersRef.current[timerKey]) {
          window.clearTimeout(debounceTimersRef.current[timerKey]);
        }
        debounceTimersRef.current[timerKey] = window.setTimeout(() => {
          void fsUpdateShopAuthorizedTx(actingId, patch);
        }, 350);
      }
    },
    [canEditShop, commitState, firebaseEnabled, prefs.signedInBarberId]
  );

  const addShopService = useCallback(
    (service: Omit<ShopService, 'id'>) => {
      if (!canEditShop(prefs.signedInBarberId)) return;
      const newSvc: ShopService = { ...service, id: makeId('svc') };
      commitState((prev) => ({
        ...prev,
        services: [...prev.services, newSvc],
      }));
      if (firebaseEnabled) {
        void fsUpsertServiceAuthorizedTx(prefs.signedInBarberId, newSvc);
      }
    },
    [canEditShop, commitState, firebaseEnabled, prefs.signedInBarberId]
  );

  const updateShopService = useCallback(
    (serviceId: string, patch: Partial<ShopService>) => {
      if (!canEditShop(prefs.signedInBarberId)) return;
      const actingId = prefs.signedInBarberId;
      const existing = state.services.find((s) => s.id === serviceId);
      if (!existing) return;
      const updatedService: ShopService = { ...existing, ...patch };

      commitState((prev) => ({
        ...prev,
        services: prev.services.map((s) => (s.id === serviceId ? updatedService : s)),
      }));

      if (firebaseEnabled) {
        const timerKey = `svc_${serviceId}`;
        if (debounceTimersRef.current[timerKey]) {
          window.clearTimeout(debounceTimersRef.current[timerKey]);
        }
        debounceTimersRef.current[timerKey] = window.setTimeout(() => {
          void fsUpsertServiceAuthorizedTx(actingId, updatedService);
        }, 350);
      }
    },
    [canEditShop, commitState, firebaseEnabled, prefs.signedInBarberId, state.services]
  );

  const deleteShopService = useCallback(
    (serviceId: string) => {
      if (!canEditShop(prefs.signedInBarberId)) return;
      commitState((prev) => ({
        ...prev,
        services: prev.services.filter((s) => s.id !== serviceId),
      }));
      if (firebaseEnabled) {
        void fsDeleteServiceAuthorizedTx(prefs.signedInBarberId, serviceId);
      }
    },
    [canEditShop, commitState, firebaseEnabled, prefs.signedInBarberId]
  );

  // Client Actions
  const placeClientLiveRequest = useCallback(
    (barberId: string, serviceIds: string[], clientName: string): PlaceBookingResult => {
      if (state.shop.status !== 'open') {
        return { ok: false, reason: 'SHOP_NOT_OPEN' };
      }
      if (hasAnyActiveClientRequest) {
        return { ok: false, reason: 'ACTIVE_EXISTS' };
      }
      const trimmedName = clientName.trim() || prefs.clientName || 'Guest';
      if (serviceIds.length === 0) {
        return { ok: false, reason: 'INVALID_INPUT' };
      }

      const targetBarber = approvedBarbers.find((b) => b.id === barberId) ?? approvedBarbers[0];
      if (!targetBarber) {
        return { ok: false, reason: 'INVALID_INPUT' };
      }

      const selectedServices = state.services.filter((s) => serviceIds.includes(s.id) && s.active);
      const snapshot = selectedServices.map((s) => ({
        id: s.id,
        name: s.name,
        price: s.price,
      }));
      const totalPrice = snapshot.reduce((sum, s) => sum + s.price, 0);

      const assignedBarberName = targetBarber.name;
      const assignedPos =
        state.liveQueue.filter((t) => t.barberId === targetBarber.id).length + 1;

      const ticket: QueueTicket = {
        id: makeId('tkt'),
        clientId: prefs.clientId,
        clientName: trimmedName,
        barberId: targetBarber.id,
        serviceIds: snapshot.map((s) => s.id),
        serviceSnapshot: snapshot,
        totalPrice,
        createdAt: Date.now(),
        arrivalStatus: 'waiting',
      };

      const barberNotif: AppNotification = {
        id: makeId('notif'),
        recipientType: 'barber',
        recipientBarberId: targetBarber.id,
        title: {
          en: `New Client #${assignedPos} in Your Queue`,
          ar: `زبون جديد رقم #${assignedPos} في دورك`,
          fr: `Nouveau Client #${assignedPos} dans Votre File`,
        },
        message: {
          en: `${trimmedName} requested ${snapshot.map((s) => s.name.en).join(', ')}.`,
          ar: `${trimmedName} طلب: ${snapshot.map((s) => s.name.ar).join('، ')}.`,
          fr: `${trimmedName} a demandé : ${snapshot.map((s) => s.name.fr).join(', ')}.`,
        },
        createdAt: Date.now(),
        read: false,
        category: 'queue_new',
      };

      const clientNotif: AppNotification = {
        id: makeId('notif'),
        recipientType: 'client',
        recipientClientId: prefs.clientId,
        title: {
          en: `Ticket #${assignedPos} Confirmed`,
          ar: `تم تأكيد التذكرة #${assignedPos}`,
          fr: `Ticket #${assignedPos} Confirmé`,
        },
        message: {
          en: `You are #${assignedPos} in ${targetBarber.name}'s queue (${assignedPos - 1} ahead). Pay at shop.`,
          ar: `دورك رقم #${assignedPos} لدى ${targetBarber.name} (${assignedPos - 1} أمامك). الدفع في الصالون.`,
          fr: `Vous êtes #${assignedPos} chez ${targetBarber.name} (${assignedPos - 1} devant vous). Paiement au salon.`,
        },
        createdAt: Date.now(),
        read: false,
        category: 'queue_new',
      };

      updatePrefs((p) => ({ ...p, clientName: trimmedName }));

      commitState((prev) => {
        const alreadyActive =
          prev.liveQueue.some((t) => t.clientId === prefs.clientId) ||
          prev.scheduledBookings.some((b) => b.clientId === prefs.clientId);
        if (alreadyActive) return prev;

        return {
          ...prev,
          liveQueue: [...prev.liveQueue, ticket],
          notifications: [barberNotif, clientNotif, ...prev.notifications].slice(0, 80),
        };
      });

      if (firebaseEnabled) {
        void fsWriteQueueTicketAndNotifs(ticket, [barberNotif, clientNotif]);
      }

      return { ok: true, ticketNumber: assignedPos, barberName: assignedBarberName };
    },
    [
      approvedBarbers,
      commitState,
      firebaseEnabled,
      hasAnyActiveClientRequest,
      prefs.clientId,
      prefs.clientName,
      state.liveQueue,
      state.services,
      state.shop.status,
      updatePrefs,
    ]
  );

  const placeClientScheduledBooking = useCallback(
    (
      barberId: string,
      serviceIds: string[],
      scheduledTime: string,
      clientName: string
    ): PlaceBookingResult => {
      if (hasAnyActiveClientRequest) {
        return { ok: false, reason: 'ACTIVE_EXISTS' };
      }
      const trimmedName = clientName.trim() || prefs.clientName || 'Guest';
      if (!scheduledTime || serviceIds.length === 0) {
        return { ok: false, reason: 'INVALID_INPUT' };
      }

      const targetBarber = approvedBarbers.find((b) => b.id === barberId) ?? approvedBarbers[0];
      if (!targetBarber) {
        return { ok: false, reason: 'INVALID_INPUT' };
      }
      const assignedBarberName = targetBarber.name;

      updatePrefs((p) => ({ ...p, clientName: trimmedName }));

      const [hh, mm] = scheduledTime.split(':').map(Number);
      const targetDate = new Date();
      targetDate.setHours(hh || 12, mm || 0, 0, 0);
      if (targetDate.getTime() <= Date.now()) {
        targetDate.setDate(targetDate.getDate() + 1);
      }

      const selectedServices = state.services.filter((s) => serviceIds.includes(s.id) && s.active);
      const snapshot = selectedServices.map((s) => ({
        id: s.id,
        name: s.name,
        price: s.price,
      }));
      const totalPrice = snapshot.reduce((sum, s) => sum + s.price, 0);

      const scheduled: ScheduledBooking = {
        id: makeId('sch'),
        clientId: prefs.clientId,
        clientName: trimmedName,
        barberId: targetBarber.id,
        serviceIds: snapshot.map((s) => s.id),
        serviceSnapshot: snapshot,
        totalPrice,
        scheduledTime,
        scheduledTimestamp: targetDate.getTime(),
        createdAt: Date.now(),
      };

      const clientNotif: AppNotification = {
        id: makeId('notif'),
        recipientType: 'client',
        recipientClientId: prefs.clientId,
        title: {
          en: `Scheduled for ${scheduledTime}`,
          ar: `تم جدولة الموعد للساعة ${scheduledTime}`,
          fr: `Planifié pour ${scheduledTime}`,
        },
        message: {
          en: `Holds until ${scheduledTime}, then enters ${targetBarber.name}'s live queue order at that time.`,
          ar: `يبقى الحجز معلقاً حتى ${scheduledTime} ثم يدخل دور ${targetBarber.name} حسب الترتيب حينها.`,
          fr: `Reste en attente jusqu'à ${scheduledTime}, puis entre dans la file de ${targetBarber.name}.`,
        },
        createdAt: Date.now(),
        read: false,
        category: 'schedule',
      };

      commitState((prev) => {
        const alreadyActive =
          prev.liveQueue.some((t) => t.clientId === prefs.clientId) ||
          prev.scheduledBookings.some((b) => b.clientId === prefs.clientId);
        if (alreadyActive) return prev;

        return {
          ...prev,
          scheduledBookings: [...prev.scheduledBookings, scheduled],
          notifications: [clientNotif, ...prev.notifications].slice(0, 80),
        };
      });

      if (firebaseEnabled) {
        void fsWriteScheduledBooking(scheduled, [clientNotif]);
      }

      return { ok: true, barberName: assignedBarberName };
    },
    [
      approvedBarbers,
      commitState,
      firebaseEnabled,
      hasAnyActiveClientRequest,
      prefs.clientId,
      prefs.clientName,
      state.services,
      updatePrefs,
    ]
  );

  const notifyOnMyWay = useCallback(
    (ticketId: string) => {
      const ticket = state.liveQueue.find((t) => t.id === ticketId);
      if (!ticket || ticket.arrivalStatus === 'on_the_way') return;

      const barberNotif: AppNotification = {
        id: makeId('notif'),
        recipientType: 'barber',
        recipientBarberId: ticket.barberId,
        title: {
          en: 'Client Is On the Way',
          ar: 'الزبون في الطريق إليك',
          fr: 'Client en Route',
        },
        message: {
          en: `${ticket.clientName} tapped "I'm On My Way" for your queue.`,
          ar: `أبلغك ${ticket.clientName} أنه في الطريق لدورك.`,
          fr: `${ticket.clientName} a signalé qu'il est en route pour votre file.`,
        },
        createdAt: Date.now(),
        read: false,
        category: 'queue_update',
      };

      commitState((prev) => ({
        ...prev,
        liveQueue: prev.liveQueue.map((t) =>
          t.id === ticketId ? { ...t, arrivalStatus: 'on_the_way' } : t
        ),
        notifications: [barberNotif, ...prev.notifications].slice(0, 80),
      }));

      if (firebaseEnabled) {
        void fsUpdateQueueTicketAndNotifs(ticketId, { arrivalStatus: 'on_the_way' }, [barberNotif]);
      }
    },
    [commitState, firebaseEnabled, state.liveQueue]
  );

  const cancelClientTicket = useCallback(
    (ticketId: string) => {
      const ticket = state.liveQueue.find((t) => t.id === ticketId);
      if (!ticket) return;

      const barber = approvedBarbers.find((b) => b.id === ticket.barberId);
      const updatedLiveQueue = state.liveQueue.filter((t) => t.id !== ticketId);
      const remainingForBarber = updatedLiveQueue.filter((t) => t.barberId === ticket.barberId);

      const barberNotif: AppNotification = {
        id: makeId('notif'),
        recipientType: 'barber',
        recipientBarberId: ticket.barberId,
        title: {
          en: 'Client Cancelled Spot',
          ar: 'ألغى الزبون دوره',
          fr: 'Client a Annulé sa Place',
        },
        message: {
          en: `${ticket.clientName} cancelled their queue spot with you.`,
          ar: `قام ${ticket.clientName} بإلغاء دوره من قائمتك.`,
          fr: `${ticket.clientName} a annulé sa place dans votre file.`,
        },
        createdAt: Date.now(),
        read: false,
        category: 'queue_cancel',
      };

      const promoNotifs = buildPromotionNotifications(
        ticket.barberId,
        barber?.name || 'Barber',
        remainingForBarber
      );
      const allNotifs = [barberNotif, ...promoNotifs];

      commitState((prev) => {
        if (!prev.liveQueue.some((t) => t.id === ticketId)) return prev;
        return {
          ...prev,
          liveQueue: prev.liveQueue.filter((t) => t.id !== ticketId),
          notifications: [...allNotifs, ...prev.notifications].slice(0, 80),
        };
      });

      if (firebaseEnabled) {
        void fsDeleteQueueTicketWithEffects(ticketId, null, allNotifs);
      }
    },
    [approvedBarbers, commitState, firebaseEnabled, state.liveQueue]
  );

  const cancelScheduledBooking = useCallback(
    (bookingId: string) => {
      commitState((prev) => ({
        ...prev,
        scheduledBookings: prev.scheduledBookings.filter((b) => b.id !== bookingId),
      }));
      if (firebaseEnabled) {
        void fsDeleteScheduledBooking(bookingId);
      }
    },
    [commitState, firebaseEnabled]
  );

  const t = TRANSLATIONS[prefs.language];
  const localize = useCallback(
    (text: { en: string; ar: string; fr: string }) => pickLocalized(text, prefs.language),
    [prefs.language]
  );

  const value: FadelineContextValue = {
    state,
    prefs,
    appRole,
    setAppRole,
    t,
    localize,
    syncMode,
    firebaseProjectId: FIREBASE_CONFIG.projectId,
    setTheme,
    setLanguage,
    setSoundAlerts,
    setClientName,
    getBarberRole,
    canEditShop,
    getBarberQueue,
    getFastestAvailableBarber,
    currentBarber,
    pendingJoinBarbers,
    clientActiveLiveTicket,
    clientActiveScheduled,
    hasAnyActiveClientRequest,
    visibleNotifications,
    unreadCount,
    activeToast,
    dismissToast,
    markAllNotificationsRead,
    signInBarberProfile,
    signOutBarber,
    registerNewBarber,
    approveBarberJoinRequest,
    rejectBarberJoinRequest,
    updateBarberProfile,
    completeCurrentClient,
    skipNoShowClient,
    markTicketArrived,
    addWalkInClient,
    assignActingLead,
    revokeActingLead,
    updateShopStatus,
    updateShopConfig,
    addShopService,
    updateShopService,
    deleteShopService,
    placeClientLiveRequest,
    placeClientScheduledBooking,
    notifyOnMyWay,
    cancelClientTicket,
    cancelScheduledBooking,
  };

  return <FadelineContext.Provider value={value}>{children}</FadelineContext.Provider>;
};

export function useFadeline(): FadelineContextValue {
  const ctx = useContext(FadelineContext);
  if (!ctx) {
    throw new Error('useFadeline must be used inside FadelineProvider');
  }
  return ctx;
}
