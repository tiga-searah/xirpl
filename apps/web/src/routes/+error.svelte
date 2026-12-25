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
	<Card.Root
		class="anim-enter elevation-2 w-[min(92vw,26rem)] rounded-3xl [--duo-depth:4px] text-center"
	>
		<Card.Header class="justify-items-center gap-2 pt-2">
			<XiRplMascot
				pose={page.status === 404 ? 'search' : 'cold'}
				size={168}
				class="h-auto w-36 shrink-0 sm:w-44"
			/>
			<p
				class="font-display text-brand-ink text-7xl font-semibold leading-none tabular-nums"
			>
				{page.status}
			</p>
			<Card.Title
				class="font-display mt-1 text-2xl font-semibold tracking-tight"
			>
				<h1>
					{page.status === 404
						? 'Halaman tidak ditemukan'
						: 'Terjadi kesalahan'}
				</h1>
			</Card.Title>
			<Card.Description class="leading-relaxed">
				{page.error?.message || 'Halaman ini tidak dapat dimuat.'}
			</Card.Description>
		</Card.Header>
		<Card.Footer>
			<Button href="/" size="lg" class="w-full">
				<IconArrowLeft data-icon="inline-start" stroke={2.25} />
				Kembali ke beranda
			</Button>
		</Card.Footer>
	</Card.Root>
</main>
