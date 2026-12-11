import type {
  BarberProfile,
  CompletedCutRecord,
  DevicePreferences,
  ShopService,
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

const STATE_STORAGE_KEY = 'fadeline_shop_state_v1';
const DEVICE_PREFS_KEY = 'fadeline_device_prefs_v1';
const SYNC_CHANNEL_NAME = 'fadeline_shop_sync_channel_v1';

export interface ShopSyncAdapter {
  loadState: () => ShopState;
  saveState: (state: ShopState) => void;
  subscribe: (onChange: (state: ShopState) => void) => () => void;
  resetState: () => ShopState;
}

export function createSeedState(): ShopState {
  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;

  const services: ShopService[] = [
    {
      id: 'svc_haircut',
      name: {
        en: 'Signature Haircut & Fade',
        ar: 'قص شعر وتدريج احترافي',
        fr: 'Coupe Signature & Dégradé',
      },
      price: 25,
      active: true,
    },
    {
      id: 'svc_combo',
      name: {
        en: 'Haircut & Beard Sculpt',
        ar: 'قص شعر وتحديد اللحية',
        fr: 'Coupe & Taille de Barbe',
      },
      price: 38,
      active: true,
    },
    {
      id: 'svc_beard',
      name: {
        en: 'Beard Trim & Hot Towel',
        ar: 'تحديد اللحية ومنشفة ساخنة',
        fr: 'Barbe & Serviette Chaude',
      },
      price: 18,
      active: true,
    },
    {
      id: 'svc_buzz',
      name: {
        en: 'Buzz Cut & Line-Up',
        ar: 'تخفيف سريع وتحديد',
        fr: 'Coupe Tondeuse & Contours',
      },
      price: 18,
      active: true,
    },
    {
      id: 'svc_kids',
      name: {
        en: 'Junior Cut (Under 12)',
        ar: 'قص أطفال (أقل من 12)',
        fr: 'Coupe Enfant (-12 ans)',
      },
      price: 18,
      active: true,
    },
  ];

  const barbers: BarberProfile[] = [
    {
      id: 'barber_tariq',
      name: 'Tariq Al-Mansoor',
      photoUrl: BARBER_AVATAR_PRESETS[0],
      availability: 'busy',
      joinedAt: now - 30 * day,
    },
    {
      id: 'barber_kareem',
      name: 'Kareem Haddad',
      photoUrl: BARBER_AVATAR_PRESETS[1],
      availability: 'available',
      joinedAt: now - 28 * day,
    },
    {
      id: 'barber_sami',
      name: 'Sami Benali',
      photoUrl: BARBER_AVATAR_PRESETS[2],
      availability: 'available',
      joinedAt: now - 25 * day,
    },
    {
      id: 'barber_youssef',
      name: 'Youssef Nassar',
      photoUrl: BARBER_AVATAR_PRESETS[3],
      availability: 'on_break',
      joinedAt: now - 20 * day,
    },
    {
      id: 'barber_adam',
      name: 'Adam Cherif',
      photoUrl: BARBER_AVATAR_PRESETS[4],
      availability: 'available',
      joinedAt: now - 15 * day,
    },
  ];

  // Realistic initial queues so barbers & clients experience live state immediately
  const liveQueue: ShopState['liveQueue'] = [
    {
      id: 'tkt_101',
      clientId: 'demo_c_1',
      clientName: 'Zaid Khalil',
      barberId: 'barber_tariq',
      serviceIds: ['svc_combo'],
      serviceSnapshot: [
        { id: 'svc_combo', name: services[1].name, price: 38 },
      ],
      totalPrice: 38,
      createdAt: now - 34 * 60 * 1000,
      arrivalStatus: 'arrived',
    },
    {
      id: 'tkt_102',
      clientId: 'demo_c_2',
      clientName: 'Rami Farouk',
      barberId: 'barber_tariq',
      serviceIds: ['svc_haircut'],
      serviceSnapshot: [
        { id: 'svc_haircut', name: services[0].name, price: 25 },
      ],
      totalPrice: 25,
      createdAt: now - 19 * 60 * 1000,
      arrivalStatus: 'on_the_way',
    },
    {
      id: 'tkt_103',
      clientId: 'demo_c_3',
      clientName: 'Nabil Mansour',
      barberId: 'barber_tariq',
      serviceIds: ['svc_beard'],
      serviceSnapshot: [
        { id: 'svc_beard', name: services[2].name, price: 18 },
      ],
      totalPrice: 18,
      createdAt: now - 9 * 60 * 1000,
      arrivalStatus: 'waiting',
    },
    {
      id: 'tkt_104',
      clientId: 'demo_c_4',
      clientName: 'Fares Obeid',
      barberId: 'barber_kareem',
      serviceIds: ['svc_haircut'],
      serviceSnapshot: [
        { id: 'svc_haircut', name: services[0].name, price: 25 },
      ],
      totalPrice: 25,
      createdAt: now - 14 * 60 * 1000,
      arrivalStatus: 'arrived',
    },
    {
      id: 'tkt_105',
      clientId: 'demo_c_5',
      clientName: 'Bilal Hamdi',
      barberId: 'barber_sami',
      serviceIds: ['svc_combo'],
      serviceSnapshot: [
        { id: 'svc_combo', name: services[1].name, price: 38 },
      ],
      totalPrice: 38,
      createdAt: now - 11 * 60 * 1000,
      arrivalStatus: 'waiting',
    },
    {
      id: 'tkt_106',
      clientId: 'demo_c_6',
      clientName: 'Marwan Taha',
      barberId: 'barber_sami',
      serviceIds: ['svc_buzz'],
      serviceSnapshot: [
        { id: 'svc_buzz', name: services[3].name, price: 18 },
      ],
      totalPrice: 18,
      createdAt: now - 5 * 60 * 1000,
      arrivalStatus: 'on_the_way',
    },
  ];

  // Seed completed cuts across Today, Last 7 Days, Last 30 Days
  const completedHistory: CompletedCutRecord[] = [
    // Today
    {
      id: 'cmp_1',
      barberId: 'barber_tariq',
      clientName: 'Hassan Darwish',
      totalPrice: 38,
      completedAt: now - 3 * hour,
      serviceNames: [services[1].name],
    },
    {
      id: 'cmp_2',
      barberId: 'barber_tariq',
      clientName: 'Imad Salameh',
      totalPrice: 25,
      completedAt: now - 2 * hour,
      serviceNames: [services[0].name],
    },
    {
      id: 'cmp_3',
      barberId: 'barber_tariq',
      clientName: 'Tamer Awda',
      totalPrice: 38,
      completedAt: now - 1 * hour,
      serviceNames: [services[1].name],
    },
    {
      id: 'cmp_4',
      barberId: 'barber_kareem',
      clientName: 'Waleed Karam',
      totalPrice: 25,
      completedAt: now - 2.5 * hour,
      serviceNames: [services[0].name],
    },
    {
      id: 'cmp_5',
      barberId: 'barber_kareem',
      clientName: 'Amr Zaki',
      totalPrice: 18,
      completedAt: now - 1.2 * hour,
      serviceNames: [services[2].name],
    },
    {
      id: 'cmp_6',
      barberId: 'barber_sami',
      clientName: 'Salim Nour',
      totalPrice: 38,
      completedAt: now - 1.8 * hour,
      serviceNames: [services[1].name],
    },
    // Last 7 days
    {
      id: 'cmp_7',
      barberId: 'barber_tariq',
      clientName: 'Yasser Qadi',
      totalPrice: 38,
      completedAt: now - 2 * day,
      serviceNames: [services[1].name],
    },
    {
      id: 'cmp_8',
      barberId: 'barber_tariq',
      clientName: 'Adel Mourad',
      totalPrice: 25,
      completedAt: now - 3 * day,
      serviceNames: [services[0].name],
    },
    {
      id: 'cmp_9',
      barberId: 'barber_tariq',
      clientName: 'Othman Rashed',
      totalPrice: 38,
      completedAt: now - 5 * day,
      serviceNames: [services[1].name],
    },
    {
      id: 'cmp_10',
      barberId: 'barber_kareem',
      clientName: 'Majed Sami',
      totalPrice: 25,
      completedAt: now - 2 * day,
      serviceNames: [services[0].name],
    },
    {
      id: 'cmp_11',
      barberId: 'barber_sami',
      clientName: 'Rayan Harbi',
      totalPrice: 38,
      completedAt: now - 4 * day,
      serviceNames: [services[1].name],
    },
    {
      id: 'cmp_12',
      barberId: 'barber_adam',
      clientName: 'Anas Jabri',
      totalPrice: 25,
      completedAt: now - 3 * day,
      serviceNames: [services[0].name],
    },
    // Last 30 days
    {
      id: 'cmp_13',
      barberId: 'barber_tariq',
      clientName: 'Badr Alami',
      totalPrice: 38,
      completedAt: now - 12 * day,
      serviceNames: [services[1].name],
    },
    {
      id: 'cmp_14',
      barberId: 'barber_tariq',
      clientName: 'Hisham Barakat',
      totalPrice: 25,
      completedAt: now - 18 * day,
      serviceNames: [services[0].name],
    },
    {
      id: 'cmp_15',
      barberId: 'barber_kareem',
      clientName: 'Loay Issa',
      totalPrice: 38,
      completedAt: now - 14 * day,
      serviceNames: [services[1].name],
    },
    {
      id: 'cmp_16',
      barberId: 'barber_youssef',
      clientName: 'Ziyad Sabri',
      totalPrice: 25,
      completedAt: now - 11 * day,
      serviceNames: [services[0].name],
    },
  ];

  return {
    version: 1,
    updatedAt: now,
    shop: {
      name: 'Fadeline',
      code: 'FDL-402',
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
        en: '48 Boulevard Al-Amir, Downtown District',
        ar: '48 شارع الأمير، وسط المدينة',
        fr: '48 Boulevard Al-Amir, Centre-Ville',
      },
      details: {
        en: 'Modern men’s grooming studio focused on clean fades, classic scissor work, and precision beard sculpting with zero wait confusion.',
        ar: 'استوديو حلاقة رجالي عصري متخصص في التدريج الدقيق وقص الشعر وتحديد اللحية مع تنظيم فوري للدور.',
        fr: 'Studio de coiffure moderne dédié aux dégradés précis, coupes classiques et taille de barbe sans attente confuse.',
      },
      mapUrl: 'https://maps.google.com/?q=Fadeline+Barbershop',
      leadPhone: '+1 555 019 4820',
      currency: '$',
      leadBarberId: 'barber_tariq',
      actingLeadBarberId: null,
    },
    barbers,
    services,
    liveQueue,
    scheduledBookings: [],
    completedHistory,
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
    if (typeof window === 'undefined') return createSeedState();
    try {
      const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ShopState;
        if (parsed && parsed.shop && Array.isArray(parsed.barbers)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to seed
    }
    const seed = createSeedState();
    this.saveState(seed);
    return seed;
  }

  saveState(state: ShopState): void {
    if (typeof window === 'undefined') return;
    try {
      const payload = JSON.stringify(state);
      window.localStorage.setItem(STATE_STORAGE_KEY, payload);
      this.channel?.postMessage({ type: 'STATE_UPDATE', state });
    } catch {
      // Ignore quota errors in private mode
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
          // Ignore malformed JSON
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
    const fresh = createSeedState();
    this.saveState(fresh);
    return fresh;
  }
}

export const shopSyncAdapter: ShopSyncAdapter = new LocalBroadcastSyncAdapter();

export function loadDevicePreferences(): DevicePreferences {
  const defaultClientId = `client_${Math.random().toString(36).slice(2, 9)}`;
  const defaults: DevicePreferences = {
    theme: 'dark',
    language: 'en',
    soundAlerts: true,
    clientId: defaultClientId,
    clientName: 'Karim',
    signedInBarberId: null,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(DEVICE_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DevicePreferences>;
      return {
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        language: parsed.language === 'ar' || parsed.language === 'fr' ? parsed.language : 'en',
        soundAlerts: parsed.soundAlerts !== false,
        clientId: parsed.clientId || defaultClientId,
        clientName: parsed.clientName || 'Karim',
        signedInBarberId: parsed.signedInBarberId ?? null,
      };
    }
  } catch {
    // Ignore
  }
  saveDevicePreferences(defaults);
  return defaults;
}

export function saveDevicePreferences(prefs: DevicePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEVICE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}

export function playAlertBeep(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    // Ignore audio context autoplay blocks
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
