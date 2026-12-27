import { app } from './app';
import { startCronJobs } from './lib/cron';

const port = Number(process.env.PORT) || 3000;
const hostname = process.env.HOST || '127.0.0.1';

const cronJobs = startCronJobs();

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
	process.once(signal, () => {
		cronJobs.stop();
		process.exit(0);
	});
}

app.listen(
	{
		port,
		hostname,
		maxRequestBodySize: 2 * 1024 * 1024,
		idleTimeout: 30,
	},
	(server) =>
		console.log(
			`API running at http://${server.hostname}:${server.port} (${cronJobs.count} cron jobs scheduled)`,
		),
);
