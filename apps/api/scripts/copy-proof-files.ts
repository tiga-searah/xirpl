import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const MANIFEST_PATH = process.argv[2] ?? '/tmp/proof_manifest.tsv';
const SRC_PREFIX = process.argv[3] ?? 'xirpl/uploads';
const DST_PREFIX = process.argv[4] ?? 'xirpl-next/private';
const CONCURRENCY = Number(process.env.COPY_CONCURRENCY ?? 12);
const TMP_DIR = '/tmp/xirpl-proof-copy';

async function runRc(args: string[]) {
	const proc = Bun.spawn(['rc', ...args], {
		stdout: 'ignore',
		stderr: 'pipe',
	});
	const code = await proc.exited;
	if (code !== 0) {
		const err = await new Response(proc.stderr).text();
		return { ok: false as const, err: err.trim() };
	}
	return { ok: true as const };
}

async function copyOne(oldName: string, newKey: string) {
	const tmpFile = join(TMP_DIR, oldName);
	try {
		const dl = await runRc(['cp', `${SRC_PREFIX}/${oldName}`, tmpFile]);
		if (!dl.ok) {
			return { ok: false as const, stage: 'download', oldName, newKey, err: dl.err };
		}

		const ul = await runRc(['cp', tmpFile, `${DST_PREFIX}/${newKey}`]);
		if (!ul.ok) {
			return { ok: false as const, stage: 'upload', oldName, newKey, err: ul.err };
		}

		return { ok: true as const };
	} finally {
		rmSync(tmpFile, { force: true });
	}
}

async function main() {
	mkdirSync(TMP_DIR, { recursive: true });

	const lines = readFileSync(MANIFEST_PATH, 'utf8')
		.split('\n')
		.map((l) => l.trim())
		.filter(Boolean);

	const jobs = lines.map((line) => {
		const [oldName, newKey] = line.split('\t');
		if (!oldName || !newKey) {
			throw new Error(`Invalid manifest line: ${line}`);
		}
		return { oldName, newKey };
	});

	console.log(
		`Copying ${jobs.length} files (${SRC_PREFIX} -> tmp -> ${DST_PREFIX}) with concurrency=${CONCURRENCY}...`,
	);

	let nextIdx = 0;
	let okCount = 0;
	const failures: Array<{
		stage: string;
		oldName: string;
		newKey: string;
		err: string;
	}> = [];

	async function worker() {
		while (true) {
			const idx = nextIdx++;
			if (idx >= jobs.length) return;
			const job = jobs[idx];
			if (!job) return;
			const res = await copyOne(job.oldName, job.newKey);
			if (res.ok) {
				okCount += 1;
			} else {
				failures.push({
					stage: res.stage,
					oldName: res.oldName,
					newKey: res.newKey,
					err: res.err,
				});
			}
			const done = okCount + failures.length;
			if (done % 250 === 0 || done === jobs.length) {
				console.log(
					`Progress: ${done}/${jobs.length} (ok=${okCount}, fail=${failures.length})`,
				);
			}
		}
	}

	await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
	rmSync(TMP_DIR, { recursive: true, force: true });

	if (failures.length > 0) {
		console.error(`Finished with ${failures.length} failures:`);
		for (const f of failures.slice(0, 10)) {
			console.error(`  - [${f.stage}] ${f.oldName} -> ${f.newKey}: ${f.err}`);
		}
		process.exit(1);
	}

	console.log(`All ${okCount} proof files copied successfully!`);
}

await main();
