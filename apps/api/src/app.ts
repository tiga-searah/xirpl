import cors from '@elysia/cors';
import openapi from '@elysia/openapi';
import { and, eq, isNull } from 'drizzle-orm';
import Elysia, { t } from 'elysia';
import { db } from '#lib/db/index';
import { users as usersTable } from '#lib/db/schema/auth';
import { resolveApiUrl, resolveCorsOrigin } from '#lib/utils/http';
import { buildErrorReportEmailHtml } from '#lib/utils/notifications';
import { authGuard } from './plugins/auth';
import { errorHandler, getCapturedServerError } from './plugins/error-handler';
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
import { Notifications } from './routes/notifications/service';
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
						name: 'Works',
						description:
							'Classworks, materials, internal submissions with XP, and optional read-only Google Classroom sync.',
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
	)

	// POST /error-reports - Email admins with diagnostic details for an unexpected error
	.post(
		'/error-reports',
		{
			optionalAuth: true,
			body: t.Object({
				requestId: t.Optional(t.String({ maxLength: 64 })),
				status: t.Optional(t.Number()),
				code: t.Optional(t.String({ maxLength: 100 })),
				message: t.String({ minLength: 1, maxLength: 2_000 }),
				url: t.Optional(t.String({ maxLength: 2_000 })),
				details: t.Optional(t.Unknown()),
				note: t.Optional(t.String({ maxLength: 1_000 })),
			}),
			response: {
				200: t.Object({
					success: t.Literal(true),
					data: t.Object({
						reportId: t.String(),
						delivered: t.Boolean(),
					}),
				}),
			},
			detail: {
				tags: ['System'],
				summary: 'Report an application error',
				description:
					'Sends diagnostic error details (including captured server stack trace when requestId matches) to all active admin emails.',
			},
		},
		async (context) => {
			const reportId = crypto.randomUUID().slice(0, 8);
			const captured = getCapturedServerError(context.body.requestId);
			const reporter = context.authUser
				? `${context.authUser.displayName} (@${context.authUser.username}, ${context.authUser.email})`
				: 'Guest (unauthenticated)';
			const userAgent = context.headers['user-agent'] ?? 'Unknown';
			const detailsJson = (() => {
				try {
					return JSON.stringify(context.body.details ?? null, null, 2);
				} catch {
					return String(context.body.details);
				}
			})();
			const lines = [
				`Report ID: ${reportId}`,
				`Time: ${new Date().toISOString()}`,
				`Reporter: ${reporter}`,
				`Page URL: ${context.body.url ?? 'Unknown'}`,
				`User-Agent: ${userAgent}`,
				`HTTP Status: ${context.body.status ?? 'Unknown'}`,
				`Code: ${context.body.code ?? 'Unknown'}`,
				`Request ID: ${context.body.requestId ?? 'None'}`,
				`Message: ${context.body.message}`,
				context.body.note ? `User Note: ${context.body.note}` : null,
				'',
				'--- Client Details ---',
				detailsJson,
				captured
					? [
							'',
							'--- Captured Server Error ---',
							`${captured.method} ${captured.path} (${captured.timestamp})`,
							`${captured.name}: ${captured.message}`,
							captured.stack ?? '(no stack trace)',
						].join('\n')
					: null,
			]
				.filter((line): line is string => line !== null)
				.join('\n');

			console.error(`[error-report] reportId=${reportId}\n${lines}`);

			const admins = await db
				.select({ email: usersTable.email })
				.from(usersTable)
				.where(and(eq(usersTable.role, 'admin'), isNull(usersTable.deletedAt)));

			const subject =
				`[XI RPL Error #${reportId}] ${context.body.status ?? 'ERR'} ${context.body.code ?? ''} ${context.body.message.slice(0, 60)}`.trim();
			const detailsText = [
				detailsJson,
				captured
					? [
							'',
							'--- Captured Server Error ---',
							`${captured.method} ${captured.path} (${captured.timestamp})`,
							`${captured.name}: ${captured.message}`,
							captured.stack ?? '(no stack trace)',
						].join('\n')
					: null,
			]
				.filter((line): line is string => line !== null)
				.join('\n');
			const html = buildErrorReportEmailHtml({
				reportId,
				title: context.body.message.slice(0, 120),
				contextRows: [
					{ label: 'Time', value: new Date().toISOString() },
					{ label: 'Reporter', value: reporter },
					{ label: 'Page URL', value: context.body.url ?? 'Unknown' },
					{ label: 'User-Agent', value: userAgent },
					...(context.body.note
						? [{ label: 'Note', value: context.body.note }]
						: []),
				],
				errorRows: [
					{
						label: 'HTTP Status',
						value: String(context.body.status ?? 'Unknown'),
					},
					{ label: 'Code', value: context.body.code ?? 'Unknown' },
					{ label: 'Request ID', value: context.body.requestId ?? 'None' },
				],
				detailsText,
			});
			const emailResult = await Notifications.sendEmails(
				admins,
				subject,
				html,
				lines,
			);

			return {
				success: true as const,
				data: {
					reportId,
					delivered: emailResult.sent > 0,
				},
			};
		},
	);

export type App = typeof app;
