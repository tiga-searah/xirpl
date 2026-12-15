import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
  PUBLIC_API_URL: {
    public: true,
    schema: (v) => v ?? '',
  },
  API_URL: {
    public: false,
    schema: (v) => v ?? '',
  },
});
