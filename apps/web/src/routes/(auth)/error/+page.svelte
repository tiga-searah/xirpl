<script lang="ts">
	import Seo from '#lib/components/shared/Seo.svelte';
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

<Seo title={copy.title} description={copy.body} noindex />

<main class="flex min-h-svh items-center justify-center p-4">
	<Card.Root class="anim-enter w-[min(92vw,24rem)] rounded-3xl text-center">
		<Card.Header class="justify-items-center gap-2.5 pt-2">
			<XiRplMascot
				pose={code === 'NOT_ALLOWED' ? 'search' : 'angry'}
				size={136}
				class="h-auto w-28 shrink-0 sm:w-32"
			/>
			<Card.Title class="font-display text-xl font-semibold tracking-tight">
				<h1>{copy.title}</h1>
			</Card.Title>
			<Card.Description class="leading-relaxed">{copy.body}</Card.Description>
		</Card.Header>
		<Card.Footer>
			<Button href="/login" size="lg" class="w-full">
				Kembali ke halaman masuk
			</Button>
		</Card.Footer>
	</Card.Root>
</main>
