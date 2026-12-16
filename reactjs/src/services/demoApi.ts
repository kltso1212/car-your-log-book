import type { FuelRecord } from '../types';
import type { NewVehicleInput, Vehicle } from '../types/Vehicle';
import type { CompressedImage } from '../utils/image';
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
import {
  cloneDemo,
  deleteStoredImage,
  ensureDemoReady,
  ensureImageUrl,
  imageInfo,
  imageUrl,
  listStoredImages,
  loadDemoData,
  putStoredImage,
  saveDemoData,
  type DemoData,
  type DemoRow,
  type StoredImage,
} from './demoStore';

// In-browser replacement for the REST API, used only when DEMO_MODE is on.
// Every function mirrors the real backend's request/response shapes so the
// existing pages and dialogs work unchanged.

interface DemoResponse<T> {
  data: T;
}

interface DemoError extends Error {
  response: { status: number; data: { message: string } };
}

function fail(status: number, message: string): never {
  const err = new Error(message) as DemoError;
  err.response = { status, data: { message } };
  throw err;
}

const COLLECTIONS = {
  vehicle: 'vehicles',
  fuel_record: 'fuelRecords',
  charge_record: 'chargeRecords',
  tunnel_record: 'tunnelRecords',
  parking_record: 'parkingRecords',
  fine_record: 'fineRecords',
  service_record: 'serviceRecords',
  insurance_record: 'insuranceRecords',
  licence_record: 'licenceRecords',
} as const;

type EntityType = keyof typeof COLLECTIONS;

const isEntityType = (value: string): value is EntityType =>
  Object.prototype.hasOwnProperty.call(COLLECTIONS, value);

const entityExists = (data: DemoData, entityType: string, entityId: number): boolean => {
  if (!isEntityType(entityType)) return false;
  const rows = data[COLLECTIONS[entityType]] as { id: number }[];
  return rows.some(row => row.id === entityId);
};

const parseId = (value: unknown): number | null => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const requireVehicle = (data: DemoData, vehicleId: number): number => {
  const id = parseId(vehicleId);
  if (id === null || !data.vehicles.some(v => v.id === id)) fail(404, '找不到車輛');
  return id;
};

const byDateDesc = <T extends { date: string; id: number }>(a: T, b: T): number =>
  a.date !== b.date ? (a.date < b.date ? 1 : -1) : b.id - a.id;

const deleteImagesFor = async (entityType: string, entityId: number): Promise<void> => {
  const images = await listStoredImages();
  for (const img of images) {
    if (img.entityType === entityType && img.entityId === entityId) {
      await deleteStoredImage(img.id);
    }
  }
};

// --- Vehicles --------------------------------------------------------------

export const getVehicles = async (): Promise<DemoResponse<Vehicle[]>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  return { data: cloneDemo(data.vehicles).sort((a, b) => a.id - b.id) };
};

const normalizeVehicleInput = (input: NewVehicleInput) => {
  const type = Number(input.type);
  if (![1, 2, 3, 4].includes(type)) fail(400, '車輛類別無效');
  const plate = String(input.plate ?? '').trim().toUpperCase();
  if (!plate) fail(400, '車牌無效');
  const brand = String(input.brand ?? '').trim();
  const model = String(input.model ?? '').trim();
  const rawYear = (input.year === null || input.year === undefined || String(input.year) === '')
    ? null
    : Number(input.year);
  const maxYear = new Date().getFullYear() + 1;
  if (rawYear !== null && (!Number.isInteger(rawYear) || rawYear < 1900 || rawYear > maxYear)) {
    fail(400, '年份無效');
  }
  return { plate, type: type as Vehicle['type'], brand, model, year: rawYear };
};

export const addVehicle = async (
  input: NewVehicleInput,
): Promise<DemoResponse<{ message: string; id: number }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const rec = normalizeVehicleInput(input);
  const id = data.nextIds.vehicle++;
  data.vehicles.push({ id, ...rec });
  saveDemoData(data);
  return { data: { message: '車輛註冊成功', id } };
};

export const updateVehicle = async (
  id: number,
  input: NewVehicleInput,
): Promise<DemoResponse<{ message: string }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vehicleId = requireVehicle(data, id);
  const rec = normalizeVehicleInput(input);
  const index = data.vehicles.findIndex(v => v.id === vehicleId);
  if (index < 0) fail(404, '找不到車輛');
  data.vehicles[index] = { id: vehicleId, ...rec };
  saveDemoData(data);
  return { data: { message: '車輛已更新' } };
};

export const deleteVehicle = async (id: number): Promise<DemoResponse<''>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vehicleId = parseId(id);
  if (vehicleId === null) fail(404, '找不到車輛');

  const recordCollections: Array<[EntityType, Array<{ id: number; vehicleId: number }>]> = [
    ['fuel_record', data.fuelRecords],
    ['charge_record', data.chargeRecords],
    ['tunnel_record', data.tunnelRecords],
    ['parking_record', data.parkingRecords],
    ['fine_record', data.fineRecords],
    ['service_record', data.serviceRecords],
    ['insurance_record', data.insuranceRecords],
    ['licence_record', data.licenceRecords],
  ];
  for (const [entityType, rows] of recordCollections) {
    for (const row of rows.filter(r => r.vehicleId === vehicleId)) {
      await deleteImagesFor(entityType, row.id);
    }
  }
  await deleteImagesFor('vehicle', vehicleId);

  data.vehicles = data.vehicles.filter(v => v.id !== vehicleId);
  data.fuelRecords = data.fuelRecords.filter(r => r.vehicleId !== vehicleId);
  data.chargeRecords = data.chargeRecords.filter(r => r.vehicleId !== vehicleId);
  data.tunnelRecords = data.tunnelRecords.filter(r => r.vehicleId !== vehicleId);
  data.parkingRecords = data.parkingRecords.filter(r => r.vehicleId !== vehicleId);
  data.fineRecords = data.fineRecords.filter(r => r.vehicleId !== vehicleId);
  data.serviceRecords = data.serviceRecords.filter(r => r.vehicleId !== vehicleId);
  data.insuranceRecords = data.insuranceRecords.filter(r => r.vehicleId !== vehicleId);
  data.licenceRecords = data.licenceRecords.filter(r => r.vehicleId !== vehicleId);
  saveDemoData(data);
  return { data: '' };
};

// --- Fuel records ----------------------------------------------------------

const toFuelResponse = (row: DemoRow<FuelRecord>): FuelRecord => ({
  id: row.id,
  date: row.date,
  odm: row.odm,
  vendor: row.vendor,
  fuelType: row.fuelType,
  litre: row.litre,
  price: row.price,
  pricePerLitre: row.litre ? row.price / row.litre : 0,
});

export const getFuelRecords = async (vehicleId: number): Promise<DemoResponse<FuelRecord[]>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  return {
    data: data.fuelRecords
      .filter(r => r.vehicleId === vid)
      .sort((a, b) => a.odm - b.odm)
      .map(toFuelResponse),
  };
};

export const addFuelRecord = async (
  vehicleId: number,
  record: FuelRecord,
): Promise<DemoResponse<{ message: string; id: number }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  if (data.fuelRecords.some(r => r.vehicleId === vid && r.odm === Number(record.odm))) {
    fail(409, '入油記錄已存在');
  }
  const id = data.nextIds.fuel++;
  data.fuelRecords.push({
    id,
    vehicleId: vid,
    date: String(record.date ?? ''),
    odm: Number(record.odm),
    vendor: Number(record.vendor ?? 0),
    fuelType: Number(record.fuelType ?? 0),
    litre: Number(record.litre ?? 0),
    price: Number(record.price ?? 0),
  });
  saveDemoData(data);
  return { data: { message: '入油記錄已新增', id } };
};

export const updateFuelRecord = async (
  vehicleId: number,
  record: FuelRecord,
): Promise<DemoResponse<{ message: string }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const recordId = Number(record.id ?? record.odm);
  const index = data.fuelRecords.findIndex(r => r.vehicleId === vid && r.id === recordId);
  if (index < 0) fail(404, '找不到入油記錄');
  if (data.fuelRecords.some((r, i) => i !== index && r.vehicleId === vid && r.odm === Number(record.odm))) {
    fail(409, '入油記錄已存在');
  }
  data.fuelRecords[index] = {
    id: recordId,
    vehicleId: vid,
    date: String(record.date ?? ''),
    odm: Number(record.odm),
    vendor: Number(record.vendor ?? 0),
    fuelType: Number(record.fuelType ?? 0),
    litre: Number(record.litre ?? 0),
    price: Number(record.price ?? 0),
  };
  saveDemoData(data);
  return { data: { message: '入油記錄已更新' } };
};

export const deleteFuelRecord = async (
  vehicleId: number,
  record: FuelRecord,
): Promise<DemoResponse<''>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  const matches = data.fuelRecords.filter(r => r.vehicleId === vid && r.odm === Number(record.odm));
  for (const row of matches) await deleteImagesFor('fuel_record', row.id);
  data.fuelRecords = data.fuelRecords.filter(r => !(r.vehicleId === vid && r.odm === Number(record.odm)));
  saveDemoData(data);
  return { data: '' };
};

// --- Charge records --------------------------------------------------------

const toChargeResponse = (row: DemoRow<ChargeRecord>): ChargeRecord => ({
  id: row.id,
  date: row.date,
  odm: row.odm,
  kwh: row.kwh,
  price: row.price,
  pricePerKwh: row.kwh ? row.price / row.kwh : 0,
});

export const getChargeRecords = async (vehicleId: number): Promise<DemoResponse<ChargeRecord[]>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  return {
    data: data.chargeRecords
      .filter(r => r.vehicleId === vid)
      .sort((a, b) => a.odm - b.odm)
      .map(toChargeResponse),
  };
};

export const addChargeRecord = async (
  vehicleId: number,
  record: ChargeRecord,
): Promise<DemoResponse<{ message: string; id: number }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  if (data.chargeRecords.some(r => r.vehicleId === vid && r.odm === Number(record.odm))) {
    fail(409, '充電記錄已存在');
  }
  const id = data.nextIds.charge++;
  data.chargeRecords.push({
    id,
    vehicleId: vid,
    date: String(record.date ?? ''),
    odm: Number(record.odm),
    kwh: Number(record.kwh ?? 0),
    price: Number(record.price ?? 0),
  });
  saveDemoData(data);
  return { data: { message: '充電記錄已新增', id } };
};

export const updateChargeRecord = async (
  vehicleId: number,
  record: ChargeRecord,
): Promise<DemoResponse<{ message: string }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const recordId = Number(record.id ?? record.odm);
  const index = data.chargeRecords.findIndex(r => r.vehicleId === vid && r.id === recordId);
  if (index < 0) fail(404, '找不到充電記錄');
  if (data.chargeRecords.some((r, i) => i !== index && r.vehicleId === vid && r.odm === Number(record.odm))) {
    fail(409, '充電記錄已存在');
  }
  data.chargeRecords[index] = {
    id: recordId,
    vehicleId: vid,
    date: String(record.date ?? ''),
    odm: Number(record.odm),
    kwh: Number(record.kwh ?? 0),
    price: Number(record.price ?? 0),
  };
  saveDemoData(data);
  return { data: { message: '充電記錄已更新' } };
};

export const deleteChargeRecord = async (
  vehicleId: number,
  record: ChargeRecord,
): Promise<DemoResponse<''>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  const matches = data.chargeRecords.filter(r => r.vehicleId === vid && r.odm === Number(record.odm));
  for (const row of matches) await deleteImagesFor('charge_record', row.id);
  data.chargeRecords = data.chargeRecords.filter(r => !(r.vehicleId === vid && r.odm === Number(record.odm)));
  saveDemoData(data);
  return { data: '' };
};

// --- Service records -------------------------------------------------------

const toServiceResponse = (row: DemoRow<ServiceRecord>): ServiceRecord => ({
  id: row.id,
  date: row.date,
  odm: row.odm,
  items: [...(row.items ?? [])],
  customItem: row.customItem ?? null,
  price: row.price,
});

export const getServiceRecords = async (vehicleId: number): Promise<DemoResponse<ServiceRecord[]>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  return {
    data: data.serviceRecords
      .filter(r => r.vehicleId === vid)
      .sort((a, b) => a.odm - b.odm)
      .map(toServiceResponse),
  };
};

export const addServiceRecord = async (
  vehicleId: number,
  record: Omit<ServiceRecord, 'id'>,
): Promise<DemoResponse<{ message: string; id: number }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  if (data.serviceRecords.some(r => r.vehicleId === vid && r.odm === Number(record.odm))) {
    fail(409, '保養記錄已存在');
  }
  const id = data.nextIds.service++;
  data.serviceRecords.push({
    id,
    vehicleId: vid,
    date: String(record.date ?? ''),
    odm: Number(record.odm),
    items: [...(record.items ?? [])],
    customItem: record.customItem ?? null,
    price: Number(record.price ?? 0),
  });
  saveDemoData(data);
  return { data: { message: '保養記錄已新增', id } };
};

export const updateServiceRecord = async (
  vehicleId: number,
  record: ServiceRecord,
): Promise<DemoResponse<{ message: string }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const recordId = Number(record.id ?? record.odm);
  const index = data.serviceRecords.findIndex(r => r.vehicleId === vid && r.id === recordId);
  if (index < 0) fail(404, '找不到保養記錄');
  if (data.serviceRecords.some((r, i) => i !== index && r.vehicleId === vid && r.odm === Number(record.odm))) {
    fail(409, '保養記錄已存在');
  }
  data.serviceRecords[index] = {
    id: recordId,
    vehicleId: vid,
    date: String(record.date ?? ''),
    odm: Number(record.odm),
    items: [...(record.items ?? [])],
    customItem: record.customItem ?? null,
    price: Number(record.price ?? 0),
  };
  saveDemoData(data);
  return { data: { message: '保養記錄已更新' } };
};

export const deleteServiceRecord = async (
  vehicleId: number,
  record: ServiceRecord,
): Promise<DemoResponse<''>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  const matches = data.serviceRecords.filter(r => r.vehicleId === vid && r.odm === Number(record.odm));
  for (const row of matches) await deleteImagesFor('service_record', row.id);
  data.serviceRecords = data.serviceRecords.filter(
    r => !(r.vehicleId === vid && r.odm === Number(record.odm)),
  );
  saveDemoData(data);
  return { data: '' };
};

// --- Tunnel records --------------------------------------------------------

const toTunnelResponse = (row: DemoRow<TunnelRecord>): TunnelRecord => ({
  id: row.id,
  date: row.date,
  tunnel: row.tunnel,
  bound: row.bound,
  fee: row.fee,
});

export const getTunnelRecords = async (vehicleId: number): Promise<DemoResponse<TunnelRecord[]>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  return {
    data: data.tunnelRecords
      .filter(r => r.vehicleId === vid)
      .sort(byDateDesc)
      .map(toTunnelResponse),
  };
};

export const addTunnelRecord = async (
  vehicleId: number,
  record: TunnelRecord,
): Promise<DemoResponse<{ message: string; id: number }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const id = data.nextIds.tunnel++;
  data.tunnelRecords.push({
    id,
    vehicleId: vid,
    date: String(record.date ?? ''),
    tunnel: Number(record.tunnel ?? 0),
    bound: Number(record.bound ?? 1),
    fee: Number(record.fee ?? 0),
  });
  saveDemoData(data);
  return { data: { message: '隧道記錄已新增', id } };
};

export const updateTunnelRecord = async (
  vehicleId: number,
  record: TunnelRecord,
): Promise<DemoResponse<{ message: string }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const recordId = Number(record.id ?? 0);
  const index = data.tunnelRecords.findIndex(r => r.vehicleId === vid && r.id === recordId);
  if (index < 0) fail(404, '找不到隧道記錄');
  data.tunnelRecords[index] = {
    id: recordId,
    vehicleId: vid,
    date: String(record.date ?? ''),
    tunnel: Number(record.tunnel ?? 0),
    bound: Number(record.bound ?? 1),
    fee: Number(record.fee ?? 0),
  };
  saveDemoData(data);
  return { data: { message: '隧道記錄已更新' } };
};

export const deleteTunnelRecord = async (
  vehicleId: number,
  record: TunnelRecord,
): Promise<DemoResponse<''>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  const recordId = Number(record.id ?? 0);
  const matches = data.tunnelRecords.filter(r => r.vehicleId === vid && r.id === recordId);
  for (const row of matches) await deleteImagesFor('tunnel_record', row.id);
  data.tunnelRecords = data.tunnelRecords.filter(r => !(r.vehicleId === vid && r.id === recordId));
  saveDemoData(data);
  return { data: '' };
};

// --- Parking records -------------------------------------------------------

const toParkingResponse = (row: DemoRow<ParkingRecord>): ParkingRecord => ({
  id: row.id,
  date: row.date,
  carpark: row.carpark,
  rentalType: row.rentalType,
  fee: row.fee,
});

export const getParkingRecords = async (vehicleId: number): Promise<DemoResponse<ParkingRecord[]>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  return {
    data: data.parkingRecords
      .filter(r => r.vehicleId === vid)
      .sort(byDateDesc)
      .map(toParkingResponse),
  };
};

export const addParkingRecord = async (
  vehicleId: number,
  record: ParkingRecord,
): Promise<DemoResponse<{ message: string; id: number }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const id = data.nextIds.parking++;
  data.parkingRecords.push({
    id,
    vehicleId: vid,
    date: String(record.date ?? ''),
    carpark: String(record.carpark ?? ''),
    rentalType: Number(record.rentalType ?? 1),
    fee: Number(record.fee ?? 0),
  });
  saveDemoData(data);
  return { data: { message: '泊車記錄已新增', id } };
};

export const updateParkingRecord = async (
  vehicleId: number,
  record: ParkingRecord,
): Promise<DemoResponse<{ message: string }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const recordId = Number(record.id ?? 0);
  const index = data.parkingRecords.findIndex(r => r.vehicleId === vid && r.id === recordId);
  if (index < 0) fail(404, '找不到泊車記錄');
  data.parkingRecords[index] = {
    id: recordId,
    vehicleId: vid,
    date: String(record.date ?? ''),
    carpark: String(record.carpark ?? ''),
    rentalType: Number(record.rentalType ?? 1),
    fee: Number(record.fee ?? 0),
  };
  saveDemoData(data);
  return { data: { message: '泊車記錄已更新' } };
};

export const deleteParkingRecord = async (
  vehicleId: number,
  record: ParkingRecord,
): Promise<DemoResponse<''>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  const recordId = Number(record.id ?? 0);
  const matches = data.parkingRecords.filter(r => r.vehicleId === vid && r.id === recordId);
  for (const row of matches) await deleteImagesFor('parking_record', row.id);
  data.parkingRecords = data.parkingRecords.filter(r => !(r.vehicleId === vid && r.id === recordId));
  saveDemoData(data);
  return { data: '' };
};

// --- Fine records ----------------------------------------------------------

const toFineResponse = (row: DemoRow<FineRecord>): FineRecord => ({
  id: row.id,
  date: row.date,
  offences: [...(row.offences ?? [])],
  customOffence: row.customOffence ?? null,
  location: row.location ?? null,
  penalty: row.penalty,
});

export const getFineRecords = async (vehicleId: number): Promise<DemoResponse<FineRecord[]>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  return {
    data: data.fineRecords
      .filter(r => r.vehicleId === vid)
      .sort(byDateDesc)
      .map(toFineResponse),
  };
};

export const addFineRecord = async (
  vehicleId: number,
  record: Omit<FineRecord, 'id'>,
): Promise<DemoResponse<{ message: string; id: number }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const id = data.nextIds.fine++;
  data.fineRecords.push({
    id,
    vehicleId: vid,
    date: String(record.date ?? ''),
    offences: [...(record.offences ?? [])],
    customOffence: record.customOffence ?? null,
    location: record.location ?? null,
    penalty: Number(record.penalty ?? 0),
  });
  saveDemoData(data);
  return { data: { message: '罰款記錄已新增', id } };
};

export const updateFineRecord = async (
  vehicleId: number,
  record: FineRecord,
): Promise<DemoResponse<{ message: string }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const recordId = Number(record.id ?? 0);
  const index = data.fineRecords.findIndex(r => r.vehicleId === vid && r.id === recordId);
  if (index < 0) fail(404, '找不到罰款記錄');
  data.fineRecords[index] = {
    id: recordId,
    vehicleId: vid,
    date: String(record.date ?? ''),
    offences: [...(record.offences ?? [])],
    customOffence: record.customOffence ?? null,
    location: record.location ?? null,
    penalty: Number(record.penalty ?? 0),
  };
  saveDemoData(data);
  return { data: { message: '罰款記錄已更新' } };
};

export const deleteFineRecord = async (
  vehicleId: number,
  record: FineRecord,
): Promise<DemoResponse<''>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  const recordId = Number(record.id ?? 0);
  const matches = data.fineRecords.filter(r => r.vehicleId === vid && r.id === recordId);
  for (const row of matches) await deleteImagesFor('fine_record', row.id);
  data.fineRecords = data.fineRecords.filter(r => !(r.vehicleId === vid && r.id === recordId));
  saveDemoData(data);
  return { data: '' };
};

// --- Insurance records -----------------------------------------------------

const toInsuranceResponse = (row: DemoRow<InsuranceRecord>): InsuranceRecord => ({
  id: row.id,
  date: row.date,
  type: row.type,
  broker: row.broker ?? null,
  fee: row.fee,
});

export const getInsuranceRecords = async (
  vehicleId: number,
): Promise<DemoResponse<InsuranceRecord[]>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  return {
    data: data.insuranceRecords
      .filter(r => r.vehicleId === vid)
      .sort(byDateDesc)
      .map(toInsuranceResponse),
  };
};

export const addInsuranceRecord = async (
  vehicleId: number,
  record: Omit<InsuranceRecord, 'id'>,
): Promise<DemoResponse<{ message: string; id: number }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const date = String(record.date ?? '');
  if (data.insuranceRecords.some(r => r.vehicleId === vid && r.date === date)) {
    fail(409, '記錄已存在');
  }
  const id = data.nextIds.insurance++;
  data.insuranceRecords.push({
    id,
    vehicleId: vid,
    date,
    type: Number(record.type ?? 1),
    broker: record.broker ?? null,
    fee: Number(record.fee ?? 0),
  });
  saveDemoData(data);
  return { data: { message: '保險記錄已新增', id } };
};

export const updateInsuranceRecord = async (
  vehicleId: number,
  record: InsuranceRecord,
): Promise<DemoResponse<{ message: string }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const recordId = Number(record.id ?? 0);
  const index = data.insuranceRecords.findIndex(r => r.vehicleId === vid && r.id === recordId);
  if (index < 0) fail(404, '找不到保險記錄');
  const date = String(record.date ?? '');
  if (data.insuranceRecords.some((r, i) => i !== index && r.vehicleId === vid && r.date === date)) {
    fail(409, '記錄已存在');
  }
  data.insuranceRecords[index] = {
    id: recordId,
    vehicleId: vid,
    date,
    type: Number(record.type ?? 1),
    broker: record.broker ?? null,
    fee: Number(record.fee ?? 0),
  };
  saveDemoData(data);
  return { data: { message: '保險記錄已更新' } };
};

export const deleteInsuranceRecord = async (
  vehicleId: number,
  record: InsuranceRecord,
): Promise<DemoResponse<''>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  const recordId = Number(record.id ?? 0);
  const matches = data.insuranceRecords.filter(r => r.vehicleId === vid && r.id === recordId);
  for (const row of matches) await deleteImagesFor('insurance_record', row.id);
  data.insuranceRecords = data.insuranceRecords.filter(
    r => !(r.vehicleId === vid && r.id === recordId),
  );
  saveDemoData(data);
  return { data: '' };
};

// --- Licence records -------------------------------------------------------

const toLicenceResponse = (row: DemoRow<LicenceRecord>): LicenceRecord => ({
  id: row.id,
  date: row.date,
  type: row.type,
  fee: row.fee,
});

export const getLicenceRecords = async (
  vehicleId: number,
): Promise<DemoResponse<LicenceRecord[]>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  return {
    data: data.licenceRecords
      .filter(r => r.vehicleId === vid)
      .sort(byDateDesc)
      .map(toLicenceResponse),
  };
};

export const addLicenceRecord = async (
  vehicleId: number,
  record: Omit<LicenceRecord, 'id'>,
): Promise<DemoResponse<{ message: string; id: number }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const date = String(record.date ?? '');
  if (data.licenceRecords.some(r => r.vehicleId === vid && r.date === date)) {
    fail(409, '記錄已存在');
  }
  const id = data.nextIds.licence++;
  data.licenceRecords.push({
    id,
    vehicleId: vid,
    date,
    type: Number(record.type ?? 2),
    fee: Number(record.fee ?? 0),
  });
  saveDemoData(data);
  return { data: { message: '牌費記錄已新增', id } };
};

export const updateLicenceRecord = async (
  vehicleId: number,
  record: LicenceRecord,
): Promise<DemoResponse<{ message: string }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = requireVehicle(data, vehicleId);
  const recordId = Number(record.id ?? 0);
  const index = data.licenceRecords.findIndex(r => r.vehicleId === vid && r.id === recordId);
  if (index < 0) fail(404, '找不到牌費記錄');
  const date = String(record.date ?? '');
  if (data.licenceRecords.some((r, i) => i !== index && r.vehicleId === vid && r.date === date)) {
    fail(409, '記錄已存在');
  }
  data.licenceRecords[index] = {
    id: recordId,
    vehicleId: vid,
    date,
    type: Number(record.type ?? 2),
    fee: Number(record.fee ?? 0),
  };
  saveDemoData(data);
  return { data: { message: '牌費記錄已更新' } };
};

export const deleteLicenceRecord = async (
  vehicleId: number,
  record: LicenceRecord,
): Promise<DemoResponse<''>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const vid = Number(vehicleId);
  const recordId = Number(record.id ?? 0);
  const matches = data.licenceRecords.filter(r => r.vehicleId === vid && r.id === recordId);
  for (const row of matches) await deleteImagesFor('licence_record', row.id);
  data.licenceRecords = data.licenceRecords.filter(
    r => !(r.vehicleId === vid && r.id === recordId),
  );
  saveDemoData(data);
  return { data: '' };
};

// --- Images ----------------------------------------------------------------

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const normalizeMime = (blob: Blob): string =>
  String(blob.type || '').split(';')[0]!.trim().toLowerCase();

export const imageFileUrl = (id: number | string): string => imageUrl(Number(id));

export const getImages = async (
  entityType: string,
  entityIds: (number | string)[],
): Promise<DemoResponse<ImageInfo[]>> => {
  await ensureDemoReady();
  if (!isEntityType(entityType)) fail(400, '圖片類型無效');
  const ids = entityIds
    .map(Number)
    .filter(id => Number.isInteger(id) && id > 0);
  if (ids.length === 0) fail(400, '圖片對象無效');
  const images = (await listStoredImages())
    .filter(img => img.entityType === entityType && ids.includes(img.entityId))
    .sort((a, b) => a.id - b.id);
  for (const img of images) ensureImageUrl(img);
  return { data: images.map(imageInfo) };
};

export const uploadImage = async (
  file: { blob: Blob; width: number; height: number },
  opts: {
    entityType: string;
    entityId: number;
    kind: ImageKind;
    source?: CompressedImage;
  },
): Promise<DemoResponse<{ message: string; image: ImageInfo; source: ImageInfo | null }>> => {
  await ensureDemoReady();
  const data = loadDemoData();
  const { entityType, kind } = opts;
  const entityId = parseId(opts.entityId);
  if (!isEntityType(entityType)) fail(400, '圖片類型無效');
  if (entityId === null) fail(400, '圖片對象無效');
  if (kind !== 'avatar' && kind !== 'receipt') fail(400, '圖片用途無效');
  if (!entityExists(data, entityType, entityId)) {
    fail(404, entityType === 'vehicle' ? '找不到車輛' : '找不到記錄');
  }

  const mainMime = normalizeMime(file.blob);
  if (!ALLOWED_MIME.has(mainMime)) fail(400, '圖片格式無效');
  if (file.blob.size > MAX_IMAGE_BYTES) fail(400, '圖片太大 (最大 10MB)');

  const sourceMime = opts.source ? normalizeMime(opts.source.blob) : null;
  if (opts.source) {
    if (!ALLOWED_MIME.has(sourceMime!)) fail(400, '圖片格式無效');
    if (opts.source.blob.size > MAX_IMAGE_BYTES) fail(400, '圖片太大 (最大 10MB)');
  }

  const existing = await listStoredImages();
  const replace = async (replaceKind: string) => {
    for (const img of existing) {
      if (img.entityType === entityType && img.entityId === entityId && img.kind === replaceKind) {
        await deleteStoredImage(img.id);
      }
    }
  };
  await replace(kind);
  if (opts.source) await replace(`${kind}_source`);

  const createdAt = new Date().toISOString();
  const main: StoredImage = {
    id: data.nextImageId++,
    entityType,
    entityId,
    kind,
    mime: mainMime,
    width: file.width,
    height: file.height,
    sizeBytes: file.blob.size,
    url: '',
    createdAt,
    blob: file.blob,
  };
  await putStoredImage(main);
  ensureImageUrl(main);

  let sourceInfo: ImageInfo | null = null;
  if (opts.source) {
    const source: StoredImage = {
      id: data.nextImageId++,
      entityType,
      entityId,
      kind: `${kind}_source`,
      mime: sourceMime!,
      width: opts.source.width,
      height: opts.source.height,
      sizeBytes: opts.source.blob.size,
      url: '',
      createdAt,
      blob: opts.source.blob,
    };
    await putStoredImage(source);
    ensureImageUrl(source);
    sourceInfo = imageInfo(source);
  }
  saveDemoData(data);
  return {
    data: { message: '圖片已上載', image: imageInfo(main), source: sourceInfo },
  };
};

export const deleteImage = async (id: number | string): Promise<DemoResponse<''>> => {
  await ensureDemoReady();
  const imageId = parseId(id);
  if (imageId === null) fail(404, '找不到圖片');
  const images = await listStoredImages();
  if (!images.some(img => img.id === imageId)) fail(404, '找不到圖片');
  await deleteStoredImage(imageId);
  return { data: '' };
};
