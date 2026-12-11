import { getApps, initializeApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type {
  AppNotification,
  BarberProfile,
  CompletedCutRecord,
  QueueTicket,
  ScheduledBooking,
  ShopConfig,
  ShopService,
  ShopState,
} from '../types/shop';
import { FIREBASE_CONFIG, FIRESTORE_SHOP_ID, isFirebaseConfigured } from './firebaseConfig';

export enum FirestoreOperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: FirestoreOperationType;
  path: string;
}

function handleFirestoreError(
  error: unknown,
  operationType: FirestoreOperationType,
  path: string
): void {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
  };
  console.error('Fadeline Firestore Error:', JSON.stringify(errInfo));
}

let cachedDb: Firestore | null = null;

export function getFirestoreDb(): Firestore | null {
  if (!isFirebaseConfigured()) return null;
  if (cachedDb) return cachedDb;

  try {
    const app = getApps().length > 0 ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
    cachedDb = getFirestore(app);
    return cachedDb;
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.GET, 'app/init');
    return null;
  }
}

export function getShopPath(shopId = FIRESTORE_SHOP_ID) {
  return {
    shopDoc: `shops/${shopId}`,
    servicesCol: `shops/${shopId}/services`,
    barbersCol: `shops/${shopId}/barbers`,
    queueCol: `shops/${shopId}/queue`,
    scheduledCol: `shops/${shopId}/scheduled`,
    completedCol: `shops/${shopId}/completed`,
    notificationsCol: `shops/${shopId}/notifications`,
  };
}

export async function testAndSeedFirestoreIfNeeded(
  seedFactory: () => ShopState,
  shopId = FIRESTORE_SHOP_ID
): Promise<{ connected: boolean; error?: string }> {
  const db = getFirestoreDb();
  if (!db) return { connected: false };

  const paths = getShopPath(shopId);
  try {
    const shopRef = doc(db, 'shops', shopId);
    const snap = await getDocFromServer(shopRef);

    if (!snap.exists()) {
      const seed = seedFactory();
      const batch = writeBatch(db);
      batch.set(shopRef, { ...seed.shop, updatedAt: Date.now() });

      seed.services.forEach((svc) => {
        batch.set(doc(db, paths.servicesCol, svc.id), svc);
      });
      seed.barbers.forEach((barber) => {
        batch.set(doc(db, paths.barbersCol, barber.id), barber);
      });
      seed.liveQueue.forEach((ticket) => {
        batch.set(doc(db, paths.queueCol, ticket.id), ticket);
      });
      seed.completedHistory.forEach((rec) => {
        batch.set(doc(db, paths.completedCol, rec.id), rec);
      });
      await batch.commit();
    }

    return { connected: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    handleFirestoreError(error, FirestoreOperationType.GET, paths.shopDoc);
    return { connected: false, error: msg };
  }
}

export function subscribeToFirestoreShop(
  initialState: ShopState,
  onStatePatch: (updater: (prev: ShopState) => ShopState) => void,
  onStatusChange: (status: { connected: boolean; error?: string }) => void,
  shopId = FIRESTORE_SHOP_ID
): () => void {
  const db = getFirestoreDb();
  if (!db) {
    onStatusChange({ connected: false });
    return () => {};
  }

  const paths = getShopPath(shopId);
  let active = true;
  void initialState;

  const unsubscribers: (() => void)[] = [];

  // 1. Shop document listener: shops/{shopId}
  unsubscribers.push(
    onSnapshot(
      doc(db, 'shops', shopId),
      (snap) => {
        if (!active) return;
        onStatusChange({ connected: true });
        if (snap.exists()) {
          const shopData = snap.data() as ShopConfig;
          onStatePatch((prev) => ({
            ...prev,
            shop: shopData,
            updatedAt: Date.now(),
          }));
        }
      },
      (error) => {
        handleFirestoreError(error, FirestoreOperationType.GET, paths.shopDoc);
        if (active) onStatusChange({ connected: false, error: error.message });
      }
    )
  );

  // 2. Services subcollection: shops/{shopId}/services/{serviceId}
  unsubscribers.push(
    onSnapshot(
      query(collection(db, paths.servicesCol), limit(50)),
      (snap) => {
        if (!active) return;
        const services = snap.docs.map((d) => ({ ...(d.data() as ShopService), id: d.id }));
        onStatePatch((prev) => ({ ...prev, services, updatedAt: Date.now() }));
      },
      (error) => handleFirestoreError(error, FirestoreOperationType.LIST, paths.servicesCol)
    )
  );

  // 3. Barbers subcollection: shops/{shopId}/barbers/{barberId}
  unsubscribers.push(
    onSnapshot(
      query(collection(db, paths.barbersCol), orderBy('joinedAt', 'asc'), limit(30)),
      (snap) => {
        if (!active) return;
        const barbers = snap.docs.map((d) => ({ ...(d.data() as BarberProfile), id: d.id }));
        onStatePatch((prev) => ({ ...prev, barbers, updatedAt: Date.now() }));
      },
      (error) => handleFirestoreError(error, FirestoreOperationType.LIST, paths.barbersCol)
    )
  );

  // 4. Live queue subcollection: shops/{shopId}/queue/{ticketId}
  unsubscribers.push(
    onSnapshot(
      query(collection(db, paths.queueCol), orderBy('createdAt', 'asc'), limit(150)),
      (snap) => {
        if (!active) return;
        const liveQueue = snap.docs.map((d) => ({ ...(d.data() as QueueTicket), id: d.id }));
        onStatePatch((prev) => ({ ...prev, liveQueue, updatedAt: Date.now() }));
      },
      (error) => handleFirestoreError(error, FirestoreOperationType.LIST, paths.queueCol)
    )
  );

  // 5. Scheduled bookings subcollection
  unsubscribers.push(
    onSnapshot(
      query(collection(db, paths.scheduledCol), orderBy('scheduledTimestamp', 'asc'), limit(100)),
      (snap) => {
        if (!active) return;
        const scheduledBookings = snap.docs.map((d) => ({
          ...(d.data() as ScheduledBooking),
          id: d.id,
        }));
        onStatePatch((prev) => ({ ...prev, scheduledBookings, updatedAt: Date.now() }));
      },
      (error) => handleFirestoreError(error, FirestoreOperationType.LIST, paths.scheduledCol)
    )
  );

  // 6. Completed history subcollection
  unsubscribers.push(
    onSnapshot(
      query(collection(db, paths.completedCol), orderBy('completedAt', 'desc'), limit(150)),
      (snap) => {
        if (!active) return;
        const completedHistory = snap.docs.map((d) => ({
          ...(d.data() as CompletedCutRecord),
          id: d.id,
        }));
        onStatePatch((prev) => ({ ...prev, completedHistory, updatedAt: Date.now() }));
      },
      (error) => handleFirestoreError(error, FirestoreOperationType.LIST, paths.completedCol)
    )
  );

  // 7. Isolated notifications subcollection
  unsubscribers.push(
    onSnapshot(
      query(collection(db, paths.notificationsCol), orderBy('createdAt', 'desc'), limit(80)),
      (snap) => {
        if (!active) return;
        const notifications = snap.docs.map((d) => ({
          ...(d.data() as AppNotification),
          id: d.id,
        }));
        onStatePatch((prev) => ({ ...prev, notifications, updatedAt: Date.now() }));
      },
      (error) => handleFirestoreError(error, FirestoreOperationType.LIST, paths.notificationsCol)
    )
  );

  return () => {
    active = false;
    unsubscribers.forEach((u) => u());
  };
}

// ============================================================================
// ATOMIC FIRESTORE MUTATIONS & TRANSACTIONS
// ============================================================================

export async function fsRegisterBarberTx(
  newBarber: BarberProfile,
  claimLead: boolean,
  customShopSetup?: Partial<ShopConfig>,
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  const paths = getShopPath(shopId);

  try {
    await runTransaction(db, async (tx) => {
      const shopRef = doc(db, 'shops', shopId);
      const shopSnap = await tx.get(shopRef);
      if (!shopSnap.exists()) return;
      const shop = shopSnap.data() as ShopConfig;

      const canClaimLead = shop.leadBarberId === null && claimLead;
      if (canClaimLead) {
        tx.update(shopRef, {
          ...(customShopSetup || {}),
          leadBarberId: newBarber.id,
        });
      }
      tx.set(doc(db, paths.barbersCol, newBarber.id), newBarber);
    });
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.WRITE, paths.barbersCol);
  }
}

export async function fsUpdateBarber(
  barberId: string,
  patch: Partial<BarberProfile>,
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  const path = `${getShopPath(shopId).barbersCol}/${barberId}`;
  try {
    await updateDoc(doc(db, getShopPath(shopId).barbersCol, barberId), patch);
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.UPDATE, path);
  }
}

export async function fsUpdateShopAuthorizedTx(
  actingBarberId: string | null,
  patch: Partial<ShopConfig>,
  notifications: AppNotification[] = [],
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db || !actingBarberId) return;
  const paths = getShopPath(shopId);

  try {
    await runTransaction(db, async (tx) => {
      const shopRef = doc(db, 'shops', shopId);
      const snap = await tx.get(shopRef);
      if (!snap.exists()) return;
      const shop = snap.data() as ShopConfig;

      const isAuthorized =
        shop.leadBarberId === actingBarberId || shop.actingLeadBarberId === actingBarberId;
      if (!isAuthorized) return;

      tx.update(shopRef, patch);
      notifications.forEach((n) => {
        tx.set(doc(db, paths.notificationsCol, n.id), n);
      });
    });
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.UPDATE, paths.shopDoc);
  }
}

export async function fsDelegateActingLeadTx(
  leadBarberId: string | null,
  targetActingLeadId: string | null,
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db || !leadBarberId) return;
  const paths = getShopPath(shopId);

  try {
    await runTransaction(db, async (tx) => {
      const shopRef = doc(db, 'shops', shopId);
      const snap = await tx.get(shopRef);
      if (!snap.exists()) return;
      const shop = snap.data() as ShopConfig;
      if (shop.leadBarberId !== leadBarberId) return;
      if (targetActingLeadId && targetActingLeadId === shop.leadBarberId) return;

      tx.update(shopRef, { actingLeadBarberId: targetActingLeadId });
    });
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.UPDATE, paths.shopDoc);
  }
}

export async function fsUpsertServiceAuthorizedTx(
  actingBarberId: string | null,
  service: ShopService,
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db || !actingBarberId) return;
  const paths = getShopPath(shopId);

  try {
    await runTransaction(db, async (tx) => {
      const shopSnap = await tx.get(doc(db, 'shops', shopId));
      if (!shopSnap.exists()) return;
      const shop = shopSnap.data() as ShopConfig;
      if (shop.leadBarberId !== actingBarberId && shop.actingLeadBarberId !== actingBarberId) {
        return;
      }
      tx.set(doc(db, paths.servicesCol, service.id), service);
    });
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.WRITE, `${paths.servicesCol}/${service.id}`);
  }
}

export async function fsDeleteServiceAuthorizedTx(
  actingBarberId: string | null,
  serviceId: string,
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db || !actingBarberId) return;
  const paths = getShopPath(shopId);

  try {
    await runTransaction(db, async (tx) => {
      const shopSnap = await tx.get(doc(db, 'shops', shopId));
      if (!shopSnap.exists()) return;
      const shop = shopSnap.data() as ShopConfig;
      if (shop.leadBarberId !== actingBarberId && shop.actingLeadBarberId !== actingBarberId) {
        return;
      }
      tx.delete(doc(db, paths.servicesCol, serviceId));
    });
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.DELETE, `${paths.servicesCol}/${serviceId}`);
  }
}

export async function fsWriteQueueTicketAndNotifs(
  ticket: QueueTicket,
  notifications: AppNotification[],
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  const paths = getShopPath(shopId);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, paths.queueCol, ticket.id), ticket);
    notifications.forEach((n) => {
      batch.set(doc(db, paths.notificationsCol, n.id), n);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.WRITE, `${paths.queueCol}/${ticket.id}`);
  }
}

export async function fsUpdateQueueTicketAndNotifs(
  ticketId: string,
  patch: Partial<QueueTicket>,
  notifications: AppNotification[],
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  const paths = getShopPath(shopId);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, paths.queueCol, ticketId), patch);
    notifications.forEach((n) => {
      batch.set(doc(db, paths.notificationsCol, n.id), n);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.UPDATE, `${paths.queueCol}/${ticketId}`);
  }
}

export async function fsDeleteQueueTicketWithEffects(
  ticketId: string,
  completedRecord: CompletedCutRecord | null,
  notifications: AppNotification[],
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  const paths = getShopPath(shopId);

  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, paths.queueCol, ticketId));
    if (completedRecord) {
      batch.set(doc(db, paths.completedCol, completedRecord.id), completedRecord);
    }
    notifications.forEach((n) => {
      batch.set(doc(db, paths.notificationsCol, n.id), n);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.DELETE, `${paths.queueCol}/${ticketId}`);
  }
}

export async function fsWriteScheduledBooking(
  booking: ScheduledBooking,
  notifications: AppNotification[],
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  const paths = getShopPath(shopId);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, paths.scheduledCol, booking.id), booking);
    notifications.forEach((n) => {
      batch.set(doc(db, paths.notificationsCol, n.id), n);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.WRITE, `${paths.scheduledCol}/${booking.id}`);
  }
}

export async function fsActivateScheduledToQueue(
  bookingId: string,
  ticket: QueueTicket,
  notifications: AppNotification[],
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  const paths = getShopPath(shopId);

  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, paths.scheduledCol, bookingId));
    batch.set(doc(db, paths.queueCol, ticket.id), ticket);
    notifications.forEach((n) => {
      batch.set(doc(db, paths.notificationsCol, n.id), n);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.WRITE, `${paths.queueCol}/${ticket.id}`);
  }
}

export async function fsDeleteScheduledBooking(
  bookingId: string,
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  const paths = getShopPath(shopId);

  try {
    await deleteDoc(doc(db, paths.scheduledCol, bookingId));
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.DELETE, `${paths.scheduledCol}/${bookingId}`);
  }
}

export async function fsMarkNotificationsRead(
  notificationIds: string[],
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db || notificationIds.length === 0) return;
  const paths = getShopPath(shopId);

  try {
    const batch = writeBatch(db);
    notificationIds.forEach((id) => {
      batch.update(doc(db, paths.notificationsCol, id), { read: true });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.UPDATE, paths.notificationsCol);
  }
}

export async function fsClearLeadLockForTest(shopId = FIRESTORE_SHOP_ID): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  const paths = getShopPath(shopId);

  try {
    await updateDoc(doc(db, 'shops', shopId), {
      leadBarberId: null,
      actingLeadBarberId: null,
    });
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.UPDATE, paths.shopDoc);
  }
}

export async function fsResetShopState(
  freshState: ShopState,
  shopId = FIRESTORE_SHOP_ID
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;
  const paths = getShopPath(shopId);

  try {
    const subcollections = [
      paths.servicesCol,
      paths.barbersCol,
      paths.queueCol,
      paths.scheduledCol,
      paths.completedCol,
      paths.notificationsCol,
    ];

    const batch = writeBatch(db);
    for (const colPath of subcollections) {
      const snap = await getDocs(collection(db, colPath));
      snap.docs.forEach((d) => batch.delete(d.ref));
    }

    batch.set(doc(db, 'shops', shopId), { ...freshState.shop, updatedAt: Date.now() });
    freshState.services.forEach((s) => batch.set(doc(db, paths.servicesCol, s.id), s));
    freshState.barbers.forEach((b) => batch.set(doc(db, paths.barbersCol, b.id), b));
    freshState.liveQueue.forEach((t) => batch.set(doc(db, paths.queueCol, t.id), t));
    freshState.completedHistory.forEach((c) => batch.set(doc(db, paths.completedCol, c.id), c));

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, FirestoreOperationType.WRITE, paths.shopDoc);
  }
}

// Re-export setDoc cleanly if needed for future extensions
export { setDoc };
