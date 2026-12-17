import { mock } from 'bun:test';

mock.module('$app/env/public', () => ({
  PUBLIC_API_URL: process.env.PUBLIC_API_URL ?? '',
}));

mock.module('$app/env/private', () => ({
  API_URL: process.env.API_URL ?? '',
}));
