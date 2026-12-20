import cors from '@elysia/cors';
import openapi from '@elysia/openapi';
import Elysia from 'elysia';

const version = (await Bun.file('package.json').json()).version;
const startTime = Date.now();

export const app = new Elysia({ prefix: '/api' })
	.use(cors())
	.use(
		openapi({
			path: '/docs',
		}),
	)

	.get('/health', () => ({
		success: true,
		data: {
			status: 'ok',
			version,
			uptime: Date.now() - startTime
		},
	}));

export type App = typeof app;
