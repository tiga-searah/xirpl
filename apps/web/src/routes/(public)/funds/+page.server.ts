import { fail, redirect } from '@sveltejs/kit';
import {
  canEditKas,
  DEFAULT_KAS_AMOUNT,
  DEFAULT_KAS_DAY,
  type KasPayment,
  type KasStudent,
  type KasTransaction,
} from '#lib/features/funds/types.ts';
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

  const { students, error: studentsError } = await fetchStudents(fetch);

  return {
    user: locals.user,
    students,
    payments: [] as KasPayment[],
    transactions: [] as KasTransaction[],
    kasDay: DEFAULT_KAS_DAY,
    kasAmount: DEFAULT_KAS_AMOUNT,
    studentsError,
  };
};

const NOT_IMPLEMENTED_MESSAGE = 'Logic kas belum tersedia di backend.';

function backendPendingAction() {
  return async ({ locals }: { locals: App.Locals }) => {
    if (!locals.user) {
      return fail(401, { message: 'Silakan login terlebih dahulu.' });
    }
    if (!canEditKas(locals.user.role)) {
      return fail(403, {
        message: 'Hanya bendahara dan developer yang dapat mengubah data kas.',
      });
    }
    return fail(501, { message: NOT_IMPLEMENTED_MESSAGE });
  };
}

export const actions: Actions = {
  save: backendPendingAction(),
  remove: backendPendingAction(),
  setKasDay: backendPendingAction(),
  setKasAmount: backendPendingAction(),
  addTransaction: backendPendingAction(),
  removeTransaction: backendPendingAction(),
};
