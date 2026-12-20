import { app } from './app';

const port = Number(process.env.PORT) || 3000;
const hostname = process.env.HOST || '127.0.0.1';

app.listen({ port, hostname }, (server) =>
	console.log(`API running at http://${server.hostname}:${server.port}`),
);
