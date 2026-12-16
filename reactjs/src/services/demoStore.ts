import type { Vehicle } from '../types/Vehicle';
import type { FuelRecord } from '../types';
import type {
  ChargeRecord,
  FineRecord,
  ImageInfo,
  ImageKind,
  InsuranceRecord,
  LicenceRecord,
  ParkingRecord,
  ServiceRecord,
  TunnelRecord,
} from './api';

// Browser-only persistence for the static demo:
// - vehicles + records live in localStorage (small JSON)
// - images live in IndexedDB as Blobs (object URLs are cheap to render)
// Nothing here talks to a server; each visitor has their own isolated demo data.

export type DemoTable =
  | 'vehicle'
  | 'fuel'
  | 'charge'
  | 'tunnel'
  | 'parking'
  | 'fine'
  | 'service'
  | 'insurance'
  | 'licence';

export type DemoRow<T> = Omit<T, 'id'> & { id: number; vehicleId: number };

export interface DemoData {
  version: number;
  vehicles: Vehicle[];
  fuelRecords: DemoRow<FuelRecord>[];
  chargeRecords: DemoRow<ChargeRecord>[];
  tunnelRecords: DemoRow<TunnelRecord>[];
  parkingRecords: DemoRow<ParkingRecord>[];
  fineRecords: DemoRow<FineRecord>[];
  serviceRecords: DemoRow<ServiceRecord>[];
  insuranceRecords: DemoRow<InsuranceRecord>[];
  licenceRecords: DemoRow<LicenceRecord>[];
  nextIds: Record<DemoTable, number>;
  nextImageId: number;
  imagesSeeded: boolean;
}

export interface StoredImage extends ImageInfo {
  blob: Blob;
}

const DATA_VERSION = 1;
const STORAGE_KEY = 'car-your-log-book:demo-data:v1';
const IMAGE_DB_NAME = 'car-your-log-book-demo-images';
const IMAGE_STORE = 'images';
const EMPTY_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';

type NewRow<T> = Omit<DemoRow<T>, 'id'>;

const numbered = <T>(rows: NewRow<T>[]): DemoRow<T>[] =>
  rows.map((row, index) => ({ ...row, id: index + 1 })) as DemoRow<T>[];

const maxId = (rows: { id: number }[]): number =>
  rows.reduce((max, row) => Math.max(max, row.id), 0);

const nextId = (rows: { id: number }[]): number => maxId(rows) + 1;

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

// --- Seed data -------------------------------------------------------------
// Three default vehicles (petrol / electric / hybrid) with a handful of
// records so every tab and the summary page have something meaningful to show.

function createSeedData(): DemoData {
  const vehicles: Vehicle[] = [
    { id: 1, plate: 'ABC 1234', type: 1, brand: 'Toyota', model: 'Corolla', year: 2021 },
    { id: 2, plate: 'EV 8888', type: 3, brand: 'Tesla', model: 'Model 3', year: 2023 },
    { id: 3, plate: 'HY 5678', type: 2, brand: 'Honda', model: 'Stepwgn', year: 2020 },
  ];

  const fuelRecords = numbered<FuelRecord>([
    { vehicleId: 1, date: '2026-09-12', odm: 42100, vendor: 4, fuelType: 1, litre: 36.2, price: 826.56 },
    { vehicleId: 1, date: '2026-10-18', odm: 42580, vendor: 0, fuelType: 0, litre: 34.8, price: 760.38 },
    { vehicleId: 1, date: '2026-11-22', odm: 43030, vendor: 3, fuelType: 1, litre: 35.4, price: 817.74 },
    { vehicleId: 3, date: '2026-10-05', odm: 61200, vendor: 2, fuelType: 0, litre: 42.1, price: 1005.32 },
    { vehicleId: 3, date: '2026-11-28', odm: 61750, vendor: 4, fuelType: 0, litre: 44.3, price: 1058.77 },
  ]);

  const chargeRecords = numbered<ChargeRecord>([
    { vehicleId: 2, date: '2026-09-08', odm: 28500, kwh: 42.5, price: 178.5 },
    { vehicleId: 2, date: '2026-10-12', odm: 29120, kwh: 48.0, price: 201.6 },
    { vehicleId: 2, date: '2026-11-16', odm: 29750, kwh: 45.2, price: 189.84 },
  ]);

  const serviceRecords = numbered<ServiceRecord>([
    {
      vehicleId: 1, date: '2026-10-20', odm: 42580,
      items: [211, 212, 231, 232], customItem: null, price: 2680,
    },
    {
      vehicleId: 2, date: '2026-09-08', odm: 28500,
      items: [253, 262, 272], customItem: null, price: 650,
    },
    {
      vehicleId: 3, date: '2026-10-06', odm: 61200,
      items: [211, 212, 221, 251, 272], customItem: null, price: 3200,
    },
  ]);

  const insuranceRecords = numbered<InsuranceRecord>([
    { vehicleId: 1, date: '2026-03-15', type: 2, broker: '大新保險', fee: 7800 },
    { vehicleId: 2, date: '2026-06-20', type: 2, broker: '安盛保險', fee: 9200 },
    { vehicleId: 3, date: '2026-01-05', type: 1, broker: '藍十字', fee: 4300 },
  ]);

  const licenceRecords = numbered<LicenceRecord>([
    { vehicleId: 1, date: '2026-04-01', type: 2, fee: 7498 },
    { vehicleId: 2, date: '2026-07-01', type: 2, fee: 7498 },
    { vehicleId: 3, date: '2026-08-15', type: 2, fee: 7498 },
  ]);

  const tunnelRecords = numbered<TunnelRecord>([
    { vehicleId: 1, date: '2026-11-22', tunnel: 104, bound: 1, fee: 30 },
    { vehicleId: 1, date: '2026-12-01', tunnel: 112, bound: 1, fee: 8 },
    { vehicleId: 2, date: '2026-10-12', tunnel: 103, bound: 2, fee: 30 },
    { vehicleId: 3, date: '2026-12-01', tunnel: 102, bound: 1, fee: 25 },
  ]);

  const parkingRecords = numbered<ParkingRecord>([
    { vehicleId: 1, date: '2026-11-22', carpark: '海港城', rentalType: 1, fee: 60 },
    { vehicleId: 2, date: '2026-11-16', carpark: '又一城', rentalType: 1, fee: 45 },
    { vehicleId: 3, date: '2026-11-28', carpark: '沙田新城市廣場', rentalType: 1, fee: 80 },
  ]);

  const fineRecords = numbered<FineRecord>([
    {
      vehicleId: 1, date: '2026-10-02', offences: [301],
      customOffence: null, location: '中環皇后大道中', penalty: 352,
    },
  ]);

  return {
    version: DATA_VERSION,
    vehicles,
    fuelRecords,
    chargeRecords,
    tunnelRecords,
    parkingRecords,
    fineRecords,
    serviceRecords,
    insuranceRecords,
    licenceRecords,
    nextIds: {
      vehicle: nextId(vehicles),
      fuel: nextId(fuelRecords),
      charge: nextId(chargeRecords),
      tunnel: nextId(tunnelRecords),
      parking: nextId(parkingRecords),
      fine: nextId(fineRecords),
      service: nextId(serviceRecords),
      insurance: nextId(insuranceRecords),
      licence: nextId(licenceRecords),
    },
    nextImageId: 1,
    imagesSeeded: false,
  };
}

// --- Demo image assets -----------------------------------------------------
// Inline SVG receipts/avatars are turned into Blobs in IndexedDB so seeded
// images behave exactly like user-uploaded images (same getImages/delete flow).

interface SeedImage {
  entityType: string;
  entityId: number;
  kind: ImageKind;
  width: number;
  height: number;
  createdAt: string;
  svg: string;
}

const svgAvatar = (from: string, to: string, emoji: string, label: string): string => `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" fill="url(#g)"/>
  <circle cx="256" cy="220" r="132" fill="rgba(255,255,255,0.18)"/>
  <text x="256" y="270" font-size="150" text-anchor="middle">${emoji}</text>
  <text x="256" y="410" font-size="52" font-family="Arial, Helvetica, sans-serif" font-weight="700" fill="#ffffff" text-anchor="middle">${label}</text>
</svg>`;

const svgReceipt = (title: string, line1: string, line2: string, total: string): string => `
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
  <rect width="640" height="420" fill="#fffdf7"/>
  <rect x="24" y="24" width="592" height="372" rx="18" fill="#ffffff" stroke="#d9d2c3" stroke-width="3" stroke-dasharray="12 8"/>
  <rect x="24" y="24" width="592" height="78" rx="18" fill="#2f6f4e"/>
  <text x="320" y="75" font-size="30" font-family="Arial, Helvetica, sans-serif" font-weight="700" fill="#ffffff" text-anchor="middle">${title}</text>
  <text x="70" y="165" font-size="24" font-family="Arial, Helvetica, sans-serif" fill="#3a3a3a">${line1}</text>
  <text x="70" y="215" font-size="24" font-family="Arial, Helvetica, sans-serif" fill="#3a3a3a">${line2}</text>
  <line x1="70" y1="255" x2="570" y2="255" stroke="#c9c1b0" stroke-width="2"/>
  <text x="70" y="315" font-size="28" font-family="Arial, Helvetica, sans-serif" font-weight="700" fill="#1f1f1f">TOTAL</text>
  <text x="570" y="315" font-size="32" font-family="Arial, Helvetica, sans-serif" font-weight="700" fill="#2f6f4e" text-anchor="end">${total}</text>
  <text x="320" y="372" font-size="18" font-family="Arial, Helvetica, sans-serif" fill="#8a8170" text-anchor="middle">Demo receipt - Car Your Log Book</text>
</svg>`;

const seedImages: SeedImage[] = [
  {
    entityType: 'vehicle', entityId: 1, kind: 'avatar', width: 512, height: 512,
    createdAt: '2026-01-01T00:00:01.000Z',
    svg: svgAvatar('#3b82f6', '#1e3a8a', '🚗', 'ABC 1234'),
  },
  {
    entityType: 'vehicle', entityId: 2, kind: 'avatar', width: 512, height: 512,
    createdAt: '2026-01-01T00:00:02.000Z',
    svg: svgAvatar('#10b981', '#065f46', '⚡', 'EV 8888'),
  },
  {
    entityType: 'vehicle', entityId: 3, kind: 'avatar', width: 512, height: 512,
    createdAt: '2026-01-01T00:00:03.000Z',
    svg: svgAvatar('#8b5cf6', '#4c1d95', '🚙', 'HY 5678'),
  },
  {
    entityType: 'fuel_record', entityId: 1, kind: 'receipt', width: 640, height: 420,
    createdAt: '2026-09-12T09:30:00.000Z',
    svg: svgReceipt('FUEL RECEIPT', '2026-09-12 · 42,100 km', 'Shell · 36.2 L', '$826.56'),
  },
  {
    entityType: 'charge_record', entityId: 1, kind: 'receipt', width: 640, height: 420,
    createdAt: '2026-09-08T11:20:00.000Z',
    svg: svgReceipt('EV CHARGING RECEIPT', '2026-09-08 · 28,500 km', 'Quick charge · 42.5 kWh', '$178.50'),
  },
  {
    entityType: 'service_record', entityId: 1, kind: 'receipt', width: 640, height: 420,
    createdAt: '2026-10-20T15:00:00.000Z',
    svg: svgReceipt('SERVICE INVOICE', '2026-10-20 · 42,580 km', 'Engine oil + filters', '$2,680.00'),
  },
  {
    entityType: 'tunnel_record', entityId: 1, kind: 'receipt', width: 640, height: 420,
    createdAt: '2026-11-22T18:05:00.000Z',
    svg: svgReceipt('TUNNEL TOLL RECEIPT', '2026-11-22 · Western Harbour', 'Toll · Direction 1', '$30.00'),
  },
];

// --- localStorage (vehicles + records) ------------------------------------

let memoryDataFallback: DemoData | null = null;

function readStoredData(): DemoData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoData;
    if (!parsed || parsed.version !== DATA_VERSION || !Array.isArray(parsed.vehicles)) {
      return null;
    }
    return parsed;
  } catch {
    return memoryDataFallback;
  }
}

function writeStoredData(data: DemoData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Private mode / storage blocked: still make the current page session work.
    memoryDataFallback = data;
  }
}

export function loadDemoData(): DemoData {
  const stored = readStoredData();
  if (stored) return stored;
  const seeded = createSeedData();
  writeStoredData(seeded);
  return seeded;
}

export function saveDemoData(data: DemoData): void {
  writeStoredData(data);
}

export function cloneDemo<T>(value: T): T {
  return clone(value);
}

// --- IndexedDB (images) ----------------------------------------------------

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memoryImages = new Map<number, StoredImage>();
const urlCache = new Map<number, string>();

function openImageDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise(resolve => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(IMAGE_DB_NAME, 1);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IMAGE_STORE)) {
        db.createObjectStore(IMAGE_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
  return dbPromise;
}

async function listStoredImagesRaw(): Promise<StoredImage[]> {
  const db = await openImageDb();
  if (!db) return Array.from(memoryImages.values());
  return new Promise(resolve => {
    try {
      const tx = db.transaction(IMAGE_STORE, 'readonly');
      const req = tx.objectStore(IMAGE_STORE).getAll();
      req.onsuccess = () => resolve((req.result ?? []) as StoredImage[]);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function listStoredImages(): Promise<StoredImage[]> {
  return listStoredImagesRaw();
}

export async function putStoredImage(image: StoredImage): Promise<void> {
  const db = await openImageDb();
  if (!db) {
    memoryImages.set(image.id, image);
    return;
  }
  await new Promise<void>((resolve, reject) => {
    try {
      const tx = db.transaction(IMAGE_STORE, 'readwrite');
      tx.objectStore(IMAGE_STORE).put(image);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('圖片儲存失敗'));
      tx.onabort = () => reject(tx.error ?? new Error('圖片儲存失敗'));
    } catch (err) {
      reject(err);
    }
  });
}

export async function deleteStoredImage(id: number): Promise<void> {
  revokeImageUrl(id);
  const db = await openImageDb();
  if (!db) {
    memoryImages.delete(id);
    return;
  }
  await new Promise<void>(resolve => {
    try {
      const tx = db.transaction(IMAGE_STORE, 'readwrite');
      tx.objectStore(IMAGE_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function clearStoredImages(): Promise<void> {
  revokeAllImageUrls();
  memoryImages.clear();
  const db = await openImageDb();
  if (!db) return;
  await new Promise<void>(resolve => {
    try {
      const tx = db.transaction(IMAGE_STORE, 'readwrite');
      tx.objectStore(IMAGE_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

function revokeImageUrl(id: number): void {
  const url = urlCache.get(id);
  if (!url) return;
  urlCache.delete(id);
  try {
    URL.revokeObjectURL(url);
  } catch {
    // ignore
  }
}

export function revokeAllImageUrls(): void {
  for (const id of Array.from(urlCache.keys())) revokeImageUrl(id);
}

export function imageUrl(id: number): string {
  return urlCache.get(id) ?? EMPTY_PIXEL;
}

export function ensureImageUrl(image: StoredImage): string {
  const cached = urlCache.get(image.id);
  if (cached) return cached;
  if (
    image.blob &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  ) {
    const url = URL.createObjectURL(image.blob);
    urlCache.set(image.id, url);
    return url;
  }
  return EMPTY_PIXEL;
}

export function imageInfo(image: StoredImage): ImageInfo {
  return {
    id: image.id,
    entityType: image.entityType,
    entityId: image.entityId,
    kind: image.kind,
    mime: image.mime,
    width: image.width,
    height: image.height,
    sizeBytes: image.sizeBytes,
    url: imageUrl(image.id),
    createdAt: image.createdAt,
  };
}

// --- Ready / reset ---------------------------------------------------------

let readyPromise: Promise<void> | null = null;

async function seedImagesIfNeeded(data: DemoData): Promise<void> {
  if (data.imagesSeeded) return;
  for (const seed of seedImages) {
    const blob = new Blob([seed.svg], { type: 'image/svg+xml' });
    const image: StoredImage = {
      id: data.nextImageId++,
      entityType: seed.entityType,
      entityId: seed.entityId,
      kind: seed.kind,
      mime: 'image/svg+xml',
      width: seed.width,
      height: seed.height,
      sizeBytes: blob.size,
      url: '',
      createdAt: seed.createdAt,
      blob,
    };
    await putStoredImage(image);
  }
  data.imagesSeeded = true;
  saveDemoData(data);
}

export function ensureDemoReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = (async () => {
      const data = loadDemoData();
      await seedImagesIfNeeded(data);
    })().catch(err => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

export async function resetDemoData(): Promise<void> {
  readyPromise = null;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    memoryDataFallback = null;
  }
  await clearStoredImages();
  await ensureDemoReady();
}
