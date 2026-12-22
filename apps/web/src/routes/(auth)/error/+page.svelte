<script lang="ts">
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { page } from '$app/state';

	let code = $derived(page.url.searchParams.get('code') ?? 'UNKNOWN');
	let copy = $derived.by(() => {
		if (code === 'NOT_ALLOWED') {
			return {
				title: 'Akun belum terdaftar',
				body: 'Akun Google kamu belum terdaftar di XI RPL. Minta admin kelas untuk menambahkannya.',
			};
		}
		if (code === 'OAUTH_FAILED') {
			return {
				title: 'Masuk dengan Google gagal',
				body: 'Tidak bisa memverifikasi akun Google. Coba lagi atau masuk dengan kata sandi.',
			};
		}
		return {
			title: 'Gagal masuk',
			body: 'Proses autentikasi terputus. Silakan masuk kembali.',
		};
	});
</script>

<svelte:head>
	<title>{copy.title} · XI RPL</title>
</svelte:head>

<main class="flex min-h-svh items-center justify-center p-4">
	<Card.Root class="w-full max-w-sm text-center">
		<Card.Header class="justify-items-center">
			<XiRplMascot
				pose={code === 'NOT_ALLOWED' ? 'search' : 'angry'}
				size={120}
				class="shrink-0"
			/>
			<Card.Title class="font-display text-xl font-bold">
				<h1>{copy.title}</h1>
			</Card.Title>
			<Card.Description>{copy.body}</Card.Description>
		</Card.Header>
		<Card.Footer>
			<Button href="/login" class="w-full">Kembali ke halaman masuk</Button>
		</Card.Footer>
	</Card.Root>
</main>
