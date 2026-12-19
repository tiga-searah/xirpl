import { Elysia } from 'elysia';

const port = Number(process.env.PORT) || 3000;
const hostname = process.env.HOST || '127.0.0.1';

const app = new Elysia().get('/', () => 'OK').listen({ port, hostname });

console.log(
	`API running at http://${app.server?.hostname}:${app.server?.port}`,
);

export type App = typeof app;
