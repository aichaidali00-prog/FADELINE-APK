export type Language = 'en' | 'ar' | 'fr';
export type ThemeMode = 'dark' | 'light';
export type AppRole = 'landing' | 'client' | 'barber';

export type ShopStatus = 'open' | 'temp_closed' | 'closed';
export type BarberAvailability = 'available' | 'busy' | 'on_break';
export type BarberRole = 'lead' | 'acting_lead' | 'team';
export type BarberApprovalStatus = 'approved' | 'pending';

export interface LocalizedText {
  en: string;
  ar: string;
  fr: string;
}

export interface ShopService {
  id: string;
  name: LocalizedText;
  price: number;
  active: boolean;
}

export interface BarberProfile {
  id: string;
  name: string;
  photoUrl: string;
  availability: BarberAvailability;
  joinedAt: number;
  approvalStatus?: BarberApprovalStatus;
}

export interface ServiceSnapshotItem {
  id: string;
  name: LocalizedText;
  price: number;
}

export interface QueueTicket {
  id: string;
  clientId: string;
  clientName: string;
  barberId: string;
  serviceIds: string[];
  serviceSnapshot: ServiceSnapshotItem[];
  totalPrice: number;
  createdAt: number;
  arrivalStatus: 'waiting' | 'on_the_way' | 'arrived';
  isWalkIn?: boolean;
  activatedFromSchedule?: boolean;
}

export interface ScheduledBooking {
  id: string;
  clientId: string;
  clientName: string;
  barberId: string;
  serviceIds: string[];
  serviceSnapshot: ServiceSnapshotItem[];
  totalPrice: number;
  scheduledTime: string; // HH:mm
  scheduledTimestamp: number;
  createdAt: number;
}

export interface CompletedCutRecord {
  id: string;
  barberId: string;
  clientName: string;
  totalPrice: number;
  completedAt: number;
  serviceNames: LocalizedText[];
}

export interface AppNotification {
  id: string;
  recipientType: 'barber' | 'client';
  recipientBarberId?: string;
  recipientClientId?: string;
  relatedBarberId?: string;
  title: LocalizedText;
  message: LocalizedText;
  createdAt: number;
  read: boolean;
  category:
    | 'queue_new'
    | 'queue_update'
    | 'queue_cancel'
    | 'queue_skip'
    | 'shop_status'
    | 'schedule'
    | 'join_request';
}

export interface ShopConfig {
  name: string;
  code: string;
  photoUrl: string;
  status: ShopStatus;
  openTime: string;
  closeTime: string;
  workingDays: LocalizedText;
  address: LocalizedText;
  details: LocalizedText;
  mapUrl: string;
  leadPhone: string;
  currency: string;
  leadBarberId: string | null;
  actingLeadBarberId: string | null;
}

export interface ShopState {
  version: number;
  updatedAt: number;
  shop: ShopConfig;
  barbers: BarberProfile[];
  services: ShopService[];
  liveQueue: QueueTicket[];
  scheduledBookings: ScheduledBooking[];
  completedHistory: CompletedCutRecord[];
  notifications: AppNotification[];
}

export interface DevicePreferences {
  theme: ThemeMode;
  language: Language;
  soundAlerts: boolean;
  clientId: string;
  clientName: string;
  signedInBarberId: string | null;
}
