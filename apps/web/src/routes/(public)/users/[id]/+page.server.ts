import type { UserModel } from '@be/modules/user/model';
import { error, redirect } from '@sveltejs/kit';
import { API_URL } from '$app/env/private';
import { PUBLIC_API_URL } from '$app/env/public';
import type { PageServerLoad } from './$types';

type PublicUser = UserModel['User'];

export const load: PageServerLoad = async ({ params, locals, fetch }) => {
  if (locals.user?.id === params.id) {
    redirect(302, '/profile');
  }

  const baseUrl =
    API_URL ||
    PUBLIC_API_URL ||
    (import.meta.env?.DEV ? 'http://localhost:3601' : 'http://localhost:3601');

  const res = await fetch(`${baseUrl}/users/${encodeURIComponent(params.id)}`);
  if (res.status === 404) {
    error(404, 'Pengguna tidak ditemukan');
  }
  if (!res.ok) {
    error(500, 'Gagal memuat profil pengguna');
  }

  const body = (await res.json()) as { data?: PublicUser };
  if (!body.data) {
    error(404, 'Pengguna tidak ditemukan');
  }

  return {
    profileUser: body.data,
  };
};
