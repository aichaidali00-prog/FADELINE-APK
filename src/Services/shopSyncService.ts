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
