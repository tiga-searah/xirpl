<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import ErrorReportButton from '#lib/components/shared/ErrorReportButton.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { dev } from '$app/env';
	import { page } from '$app/state';

	let isNotFound = $derived(page.status === 404);
	let errorDetails = $derived(
		page.error as (App.Error & { requestId?: string; stack?: string }) | null,
	);
</script>

<svelte:head>
	<title>{page.status} | XI RPL</title>
</svelte:head>

<main class="flex min-h-svh items-center justify-center p-4">
	<Card.Root class="anim-enter w-[min(92vw,30rem)] rounded-3xl text-center">
		<Card.Header class="justify-items-center gap-2 pt-2">
			<XiRplMascot
				pose={isNotFound ? 'search' : 'cold'}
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
					{isNotFound ? 'Halaman tidak ditemukan' : 'Terjadi kesalahan'}
				</h1>
			</Card.Title>
			<Card.Description class="leading-relaxed">
				{page.error?.message || 'Halaman ini tidak dapat dimuat.'}
			</Card.Description>
			{#if errorDetails?.requestId}
				<p class="text-muted-foreground font-mono text-xs">
					Ref: {errorDetails.requestId}
				</p>
			{/if}
			{#if dev && !isNotFound && errorDetails?.stack}
				<pre
					class="bg-muted text-foreground/90 mt-2 max-h-48 w-full overflow-auto rounded-xl p-3 text-left font-mono text-xs"
				>{errorDetails.stack}</pre>
			{/if}
		</Card.Header>
		<Card.Footer class="flex flex-col gap-2">
			<Button href="/" size="lg" class="w-full">
				<IconArrowLeft data-icon="inline-start" stroke={2.25} />
				Kembali ke beranda
			</Button>
			{#if !isNotFound}
				<ErrorReportButton
					status={page.status}
					message={page.error?.message}
					details={errorDetails}
					variant="outline"
					size="default"
					class="w-full"
				/>
			{/if}
		</Card.Footer>
	</Card.Root>
</main>
