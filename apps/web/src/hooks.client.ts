import type { HandleClientError } from '@sveltejs/kit/hooks';

export const handleError: HandleClientError = ({ kind, error }) => {
  if (kind === 'framework' && error.status === 404) {
    return { message: error.message };
  }

  console.error('[client error]', { kind, error });

  return {
    message: 'Terjadi kesalahan pada aplikasi. Silakan muat ulang halaman.',
  };
};
