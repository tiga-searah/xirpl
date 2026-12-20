import cors from '@elysia/cors';
import openapi from '@elysia/openapi';
import Elysia, { t } from 'elysia';
import { authGuard } from './plugins/auth';
import { errorHandler } from './plugins/error-handler';
import { auth } from './routes/auth';
import { users } from './routes/users';

const version = (await Bun.file('package.json').json()).version;
const startTime = Date.now();

export const app = new Elysia({ prefix: '/api' })
	.use(cors({ credentials: true }))
	.use(
		openapi({
			path: '/docs',
			scalar: {
				showDeveloperTools:
					process.env.NODE_ENV !== 'production' ? 'always' : 'never',
				customCss: '',
				theme: "kepler",

			},
			documentation: {
				info: {
					title: 'XI RPL API',
					version,
					description: 'Backend API for the XI RPL Class Management System.',
				},
				tags: [
					{
						name: 'System',
						description: 'Service health and status endpoints.',
					},
					{
						name: 'Auth',
						description:
							'Authentication, Google OAuth, token rotation, and session management.',
					},
					{
						name: 'Users',
						description:
							'User profiles, administration, and granular permission management.',
					},
				],
				components: {
					securitySchemes: {
						bearerAuth: {
							type: 'http',
							scheme: 'bearer',
							bearerFormat: 'JWT',
							description:
								'Access token JWT passed via Authorization: Bearer <token>.',
						},
						cookieAuth: {
							type: 'apiKey',
							in: 'cookie',
							name: 'access_token',
							description: 'HttpOnly access_token cookie set by login/OAuth.',
						},
					},
				},
			},
		}),
	)
	.use(errorHandler())
	.use(authGuard())
	.use(auth)
	.use(users)

	// GET /api/health - Check service status and uptime
	.get(
		'/health',
		{
			response: {
				200: t.Object({
					success: t.Literal(true),
					data: t.Object({
						status: t.Literal('ok'),
						version: t.String(),
						uptime: t.Number(),
					}),
				}),
			},
			detail: {
				tags: ['System'],
				summary: 'Health check',
				description:
					'Returns service status, API version, and uptime in milliseconds.',
			},
		},
		() => ({
			success: true as const,
			data: {
				status: 'ok' as const,
				version,
				uptime: Date.now() - startTime,
			},
		}),
	);

export type App = typeof app;
