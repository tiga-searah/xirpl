import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import {
  DEFAULT_KAS_DAY,
  type KasPayment,
  paymentKey,
} from '#lib/features/kas/types.ts';

interface KasStoreData {
  kasDay: number;
  payments: Record<string, KasPayment>;
}

const STORE_PATH =
  process.env.KAS_DATA_PATH ||
  resolve(process.cwd(), 'data', 'kas-payments.json');

let writeQueue: Promise<void> = Promise.resolve();

async function readStore(): Promise<KasStoreData> {
  try {
    const raw = await readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<KasStoreData>;
    const kasDay =
      typeof parsed.kasDay === 'number' &&
      parsed.kasDay >= 0 &&
      parsed.kasDay <= 6
        ? parsed.kasDay
        : DEFAULT_KAS_DAY;
    const payments =
      parsed && typeof parsed.payments === 'object' && parsed.payments
        ? parsed.payments
        : {};
    return { kasDay, payments };
  } catch {
    return { kasDay: DEFAULT_KAS_DAY, payments: {} };
  }
}

async function writeStore(data: KasStoreData): Promise<void> {
  await mkdir(dirname(STORE_PATH), { recursive: true });
  const tmpPath = `${STORE_PATH}.tmp`;
  await writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  await rename(tmpPath, STORE_PATH);
}

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export async function getKasState(): Promise<{
  kasDay: number;
  payments: KasPayment[];
}> {
  const store = await readStore();
  return {
    kasDay: store.kasDay,
    payments: Object.values(store.payments),
  };
}

export function updateKasDay(kasDay: number): Promise<number> {
  return enqueue(async () => {
    const store = await readStore();
    store.kasDay = kasDay;
    await writeStore(store);
    return kasDay;
  });
}

export function upsertKasPayment(
  payment: Omit<KasPayment, 'updatedAt'>,
): Promise<KasPayment> {
  return enqueue(async () => {
    const store = await readStore();
    const key = paymentKey(
      payment.studentId,
      payment.year,
      payment.month,
      payment.week,
    );
    const entry: KasPayment = {
      ...payment,
      updatedAt: new Date().toISOString(),
    };
    store.payments[key] = entry;
    await writeStore(store);
    return entry;
  });
}

export function deleteKasPayment(
  studentId: string,
  year: number,
  month: number,
  week: number,
): Promise<boolean> {
  return enqueue(async () => {
    const store = await readStore();
    const key = paymentKey(studentId, year, month, week);
    if (!(key in store.payments)) return false;
    delete store.payments[key];
    await writeStore(store);
    return true;
  });
}
