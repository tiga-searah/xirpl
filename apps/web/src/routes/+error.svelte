<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { page } from '$app/state';
</script>

<svelte:head>
	<title>{page.status} · XI RPL</title>
</svelte:head>

<main class="flex min-h-svh items-center justify-center p-4">
	<Card.Root class="w-full max-w-md text-center">
		<Card.Header class="justify-items-center">
			<XiRplMascot
				pose={page.status === 404 ? 'search' : 'cold'}
				size={128}
				class="shrink-0"
			/>
			<p class="font-display text-brand-ink text-7xl font-bold tabular-nums">
				{page.status}
			</p>
			<Card.Title class="font-display text-2xl font-bold">
				<h1>
					{page.status === 404
						? 'Halaman tidak ditemukan'
						: 'Terjadi kesalahan'}
				</h1>
			</Card.Title>
			<Card.Description>
				{page.error?.message || 'Halaman ini tidak dapat dimuat.'}
			</Card.Description>
		</Card.Header>
		<Card.Footer>
			<Button href="/" class="w-full">
				<IconArrowLeft data-icon="inline-start" stroke={2.25} />
				Kembali ke beranda
			</Button>
		</Card.Footer>
	</Card.Root>
</main>
