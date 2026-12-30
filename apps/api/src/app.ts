import cors from '@elysia/cors';
import openapi from '@elysia/openapi';
import Elysia, { t } from 'elysia';
import { resolveApiUrl, resolveCorsOrigin } from '#lib/utils/http';
import { authGuard } from './plugins/auth';
import { errorHandler } from './plugins/error-handler';
import { hardening } from './plugins/hardening';
import { rateLimit } from './plugins/rate-limit';
import { activities } from './routes/activities';
import { albums } from './routes/albums';
import { announcements } from './routes/announcements';
import { auth } from './routes/auth';
import { checkins } from './routes/checkins';
import { events } from './routes/events';
import { gamification } from './routes/gamification';
import { holidays } from './routes/holidays';
import { journals } from './routes/journals';
import { leaderboards } from './routes/leaderboards';
import { notifications } from './routes/notifications';
import { schedules } from './routes/schedules';
import { storage } from './routes/storage';
import { treasury } from './routes/treasury';
import { users } from './routes/users';
import { works } from './routes/works';

const version = (await Bun.file('package.json').json()).version;
const startTime = Date.now();

export const app = new Elysia()
	.use(hardening())
	.use(
		cors({
			credentials: true,
			origin: resolveCorsOrigin(),
		}),
	)
	.use(
		openapi({
			path: '/docs',
			scalar: {
				showDeveloperTools:
					process.env.NODE_ENV !== 'production' ? 'always' : 'never',
				customCss: '',
				theme: 'kepler',
			},
			documentation: {
				info: {
					title: 'XI RPL API',
					version,
					description: 'Backend API for the XI RPL Class Management System.',
				},
				servers: [{ url: resolveApiUrl() }],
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
					{
						name: 'Check-ins',
						description:
							'Daily attendance / early wake-up check-ins, RFID taps, streaks, and history.',
					},
					{
						name: 'Holidays',
						description:
							'Holiday calendar management and Indonesian national holiday syncing.',
					},
					{
						name: 'Journals',
						description:
							'Daily Habit Journals, module scoring, date-range recaps, and XLSX export.',
					},
					{
						name: 'Assignments',
						description:
							'Classwork management, internal completions with XP, and one-way Google Classroom sync.',
					},
					{
						name: 'Announcements',
						description:
							'Class announcements, personal checklists, "Ikut" RSVPs, and dispatch summaries.',
					},
					{
						name: 'Notifications',
						description: 'Flutter FCM push token registration and removal.',
					},
					{
						name: 'Treasury',
						description:
							'Transparent class ledger, weekly dues tracking with XP, settings, and XLSX export.',
					},
					{
						name: 'Gamification',
						description:
							'Decorations, badges, tiered achievements, adaptive quests, and XP audit logs.',
					},
					{
						name: 'Leaderboards',
						description:
							'Live monthly rankings and archived monthly snapshots across 4 categories.',
					},
					{
						name: 'Events',
						description:
							'Time-bounded multiplier events with non-blocking overlap warnings.',
					},
					{
						name: 'Albums',
						description:
							'Shared class gallery albums and public RustFS photo/video media.',
					},
					{
						name: 'Schedules',
						description:
							'Public weekly bell slots, lesson timetables, and duty rosters.',
					},
					{
						name: 'Activities',
						description: 'Seasonal class activities and Bazaar order tracking.',
					},
					{
						name: 'Storage',
						description:
							'RustFS object storage presigned uploads, protected reads, and deletions.',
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
						apiKeyAuth: {
							type: 'apiKey',
							in: 'header',
							name: 'x-api-key',
							description: 'ESP32 RFID device API key (RFID_API_KEY).',
						},
					},
				},
			},
		}),
	)
	.use(errorHandler())
	.use(rateLimit())
	.use(authGuard())
	.use(auth)
	.use(users)
	.use(checkins)
	.use(holidays)
	.use(journals)
	.use(works)
	.use(announcements)
	.use(notifications)
	.use(treasury)
	.use(gamification)
	.use(leaderboards)
	.use(events)
	.use(albums)
	.use(schedules)
	.use(activities)
	.use(storage)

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
