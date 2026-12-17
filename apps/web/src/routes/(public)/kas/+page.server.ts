import { fail, redirect } from '@sveltejs/kit';
import { canEditKas, type KasStudent } from '#lib/features/kas/types.ts';
import {
  deleteKasPayment,
  getKasState,
  updateKasDay,
  upsertKasPayment,
} from '#lib/server/kas/store.ts';
import { API_URL } from '$app/env/private';
import { PUBLIC_API_URL } from '$app/env/public';
import type { Actions, PageServerLoad } from './$types';

function getApiBaseUrl(): string {
  return API_URL || PUBLIC_API_URL || 'http://localhost:3601';
}

async function fetchStudents(
  fetchFn: typeof fetch,
): Promise<{ students: KasStudent[]; error: string | null }> {
  try {
    const res = await fetchFn(`${getApiBaseUrl()}/users/students`);
    if (!res.ok) {
      return {
        students: [],
        error: `Gagal memuat daftar siswa (HTTP ${res.status}).`,
      };
    }
    const json = (await res.json()) as {
      success?: boolean;
      data?: Array<{
        id: string;
        nis?: number | null;
        name: string;
        avatar_url?: string | null;
        role?: string;
      }>;
    };
    const students: KasStudent[] = (json.data ?? []).map((item) => ({
      id: item.id,
      nis: item.nis ?? null,
      name: item.name,
      avatar_url: item.avatar_url ?? null,
      role: item.role ?? 'member',
    }));
    return { students, error: null };
  } catch {
    return {
      students: [],
      error: 'Tidak dapat terhubung ke server untuk memuat daftar siswa.',
    };
  }
}

export const load: PageServerLoad = async ({ locals, url, fetch }) => {
  if (!locals.user) {
    redirect(302, `/login?r=${encodeURIComponent(url.pathname + url.search)}`);
  }

  const [{ students, error: studentsError }, kasState] = await Promise.all([
    fetchStudents(fetch),
    getKasState(),
  ]);

  return {
    user: locals.user,
    students,
    payments: kasState.payments,
    kasDay: kasState.kasDay,
    studentsError,
  };
};

function parseIntStrict(value: FormDataEntryValue | null): number | null {
  if (typeof value !== 'string') return null;
  const parsed = Number.parseInt(value.trim(), 10);
  if (!Number.isFinite(parsed) || Number.isNaN(parsed)) return null;
  return parsed;
}

export const actions: Actions = {
  save: async ({ locals, request }) => {
    if (!locals.user) {
      return fail(401, { message: 'Silakan login terlebih dahulu.' });
    }
    if (!canEditKas(locals.user.role)) {
      return fail(403, {
        message: 'Hanya bendahara dan developer yang dapat mencatat kas.',
      });
    }

    const form = await request.formData();
    const studentId = String(form.get('studentId') ?? '').trim();
    const year = parseIntStrict(form.get('year'));
    const month = parseIntStrict(form.get('month'));
    const week = parseIntStrict(form.get('week'));
    const amount = parseIntStrict(form.get('amount'));
    const paidAt = String(form.get('paidAt') ?? '').trim();

    if (!studentId) {
      return fail(400, { message: 'Siswa tidak valid.' });
    }
    if (!year || year < 2020 || year > 2100) {
      return fail(400, { message: 'Tahun tidak valid.' });
    }
    if (!month || month < 1 || month > 12) {
      return fail(400, { message: 'Bulan tidak valid.' });
    }
    if (!week || week < 1 || week > 5) {
      return fail(400, { message: 'Minggu tidak valid.' });
    }
    if (!amount || amount <= 0) {
      return fail(400, { message: 'Nominal harus lebih dari Rp0.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paidAt)) {
      return fail(400, { message: 'Tanggal bayar tidak valid.' });
    }

    const payment = await upsertKasPayment({
      studentId,
      year,
      month,
      week,
      amount,
      paidAt,
      recordedBy: locals.user.id,
    });

    return { success: true, payment };
  },

  remove: async ({ locals, request }) => {
    if (!locals.user) {
      return fail(401, { message: 'Silakan login terlebih dahulu.' });
    }
    if (!canEditKas(locals.user.role)) {
      return fail(403, {
        message: 'Hanya bendahara dan developer yang dapat menghapus kas.',
      });
    }

    const form = await request.formData();
    const studentId = String(form.get('studentId') ?? '').trim();
    const year = parseIntStrict(form.get('year'));
    const month = parseIntStrict(form.get('month'));
    const week = parseIntStrict(form.get('week'));

    if (!studentId || !year || !month || !week) {
      return fail(400, { message: 'Data pembayaran tidak lengkap.' });
    }

    await deleteKasPayment(studentId, year, month, week);
    return { success: true };
  },

  setKasDay: async ({ locals, request }) => {
    if (!locals.user) {
      return fail(401, { message: 'Silakan login terlebih dahulu.' });
    }
    if (!canEditKas(locals.user.role)) {
      return fail(403, {
        message: 'Hanya bendahara dan developer yang dapat mengubah hari kas.',
      });
    }

    const form = await request.formData();
    const kasDay = parseIntStrict(form.get('kasDay'));
    if (kasDay === null || kasDay < 0 || kasDay > 6) {
      return fail(400, { message: 'Hari kas tidak valid.' });
    }

    const updated = await updateKasDay(kasDay);
    return { success: true, kasDay: updated };
  },
};
