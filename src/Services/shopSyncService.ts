import type {
  DevicePreferences,
  ShopState,
} from '../types/shop';

export const SHOP_PHOTO_DEFAULT = '/src/assets/images/shop_profile_1796938076455.jpg';

export const BARBER_AVATAR_PRESETS = [
  '/src/assets/images/barber_lead_1796938076451.jpg',
  '/src/assets/images/barber_team_1_1796938078039.jpg',
  '/src/assets/images/barber_team_2_1796938078103.jpg',
  '/src/assets/images/barber_team_3_1796938077425.jpg',
  '/src/assets/images/barber_team_4_1796938077990.jpg',
];

const STATE_STORAGE_KEY = 'fadeline_shop_state_v2';
const DEVICE_PREFS_KEY = 'fadeline_device_prefs_v2';
const SYNC_CHANNEL_NAME = 'fadeline_shop_sync_channel_v2';

export interface ShopSyncAdapter {
  loadState: () => ShopState;
  saveState: (state: ShopState) => void;
  subscribe: (onChange: (state: ShopState) => void) => () => void;
  resetState: () => ShopState;
}

export function createInitialShopState(customCode = ''): ShopState {
  const now = Date.now();

  return {
    version: 2,
    updatedAt: now,
    shop: {
      name: '',
      code: customCode.trim().toUpperCase(),
      photoUrl: SHOP_PHOTO_DEFAULT,
      status: 'open',
      openTime: '09:30',
      closeTime: '22:30',
      workingDays: {
        en: 'Monday – Sunday',
        ar: 'الإثنين – الأحد',
        fr: 'Lundi – Dimanche',
      },
      address: {
        en: '',
        ar: '',
        fr: '',
      },
      details: {
        en: '',
        ar: '',
        fr: '',
      },
      mapUrl: '',
      leadPhone: '',
      currency: '$',
      leadBarberId: null,
      actingLeadBarberId: null,
    },
    barbers: [],
    services: [],
    liveQueue: [],
    scheduledBookings: [],
    completedHistory: [],
    notifications: [],
  };
}

class LocalBroadcastSyncAdapter implements ShopSyncAdapter {
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    }
  }

  loadState(): ShopState {
    if (typeof window === 'undefined') return createInitialShopState();
    try {
      const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ShopState;
        if (parsed && parsed.shop && Array.isArray(parsed.barbers)) {
          return parsed;
        }
      }
    } catch {
      // تجاهل الأخطاء والرجوع للحالة الأولية
    }
    const initial = createInitialShopState();
    this.saveState(initial);
    return initial;
  }

  saveState(state: ShopState): void {
    if (typeof window === 'undefined') return;
    try {
      const payload = JSON.stringify(state);
      window.localStorage.setItem(STATE_STORAGE_KEY, payload);
      this.channel?.postMessage({ type: 'STATE_UPDATE', state });
    } catch {
      // تجاهل أخطاء التخزين في وضع التصفح الخاص
    }
  }

  subscribe(onChange: (state: ShopState) => void): () => void {
    if (typeof window === 'undefined') return () => {};

    const handleChannel = (event: MessageEvent) => {
      if (event.data?.type === 'STATE_UPDATE' && event.data?.state) {
        onChange(event.data.state as ShopState);
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STATE_STORAGE_KEY && event.newValue) {
        try {
          onChange(JSON.parse(event.newValue) as ShopState);
        } catch {
          // تجاهل JSON غير الصالح
        }
      }
    };

    this.channel?.addEventListener('message', handleChannel);
    window.addEventListener('storage', handleStorage);

    return () => {
      this.channel?.removeEventListener('message', handleChannel);
      window.removeEventListener('storage', handleStorage);
    };
  }

  resetState(): ShopState {
    const fresh = createInitialShopState();
    this.saveState(fresh);
    return fresh;
  }
}

export const shopSyncAdapter: ShopSyncAdapter = new LocalBroadcastSyncAdapter();

export function loadDevicePreferences(): DevicePreferences {
  const defaultClientId = `client_${Math.random().toString(36).slice(2, 9)}`;
  const defaults: DevicePreferences = {
    theme: 'dark',
    language: 'ar',
    soundAlerts: true,
    clientId: defaultClientId,
    clientName: '',
    signedInBarberId: null,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(DEVICE_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DevicePreferences>;
      return {
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        language:
          parsed.language === 'ar' || parsed.language === 'fr' || parsed.language === 'en'
            ? parsed.language
            : 'ar',
        soundAlerts: parsed.soundAlerts !== false,
        clientId: parsed.clientId || defaultClientId,
        clientName: parsed.clientName || '',
        signedInBarberId: parsed.signedInBarberId ?? null,
      };
    }
  } catch {
    // تجاهل الأخطاء
  }
  saveDevicePreferences(defaults);
  return defaults;
}

export function saveDevicePreferences(prefs: DevicePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEVICE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // تجاهل الأخطاء
  }
}

export function playAlertBeep(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // تجاهل قيود التشغيل التلقائي للصوت
  }
}

export function resizeImageFileToDataUrl(file: File, maxDim = 320): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}
