<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import type { Snippet } from 'svelte';
	import { animatedImage } from '#lib/assets/images.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { resolveDayTheme } from '#lib/utils/day-theme.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const NAILONG_BY_PATH: Record<string, string> = {
		'/albums': '/images/nailong-3.webp',
		'/schedules': '/images/nailong-4.webp',
		'/activities/bazaar': '/images/nailong-6.webp',
		'/leaderboards': '/images/nailong-7.webp',
	};

	let {
		title,
		actions,
		children,
	}: {
		pill?: string;
		title: string;
		desc?: string;
		actions?: Snippet;
		children?: Snippet;
	} = $props();

	let isYellow = $state(false);
	$effect(() => {
		const update = () => {
			isYellow = resolveDayTheme() === 'yellow';
		};
		update();
		window.addEventListener('day-theme-change', update);
		window.addEventListener('storage', update);
		return () => {
			window.removeEventListener('day-theme-change', update);
			window.removeEventListener('storage', update);
		};
	});

	const nailongSrc = $derived(
		NAILONG_BY_PATH[page.url.pathname] ?? '/images/nailong-8.webp',
	);

	function handleBack() {
		if (window.history.length > 1) {
			window.history.back();
		} else {
			void goto('/');
		}
	}
</script>

<header
	class="group/hero anim-enter from-brand-soft/65 to-background dark:from-brand-soft/45 dark:to-background relative -mt-8 ml-[calc(50%-50cqi)] w-[100cqi] bg-linear-to-b py-6 sm:py-8"
>
	<svg
		class="pointer-events-none absolute -top-14 -right-14 size-44 text-white/55 transition-transform duration-700 ease-(--ease-out-expo) group-hover/hero:scale-105 group-hover/hero:rotate-3 sm:-top-20 sm:-right-20 sm:size-60 lg:-top-24 lg:-right-24 lg:size-72 dark:text-white/10"
		viewBox="0 0 600 600"
		fill="none"
		aria-hidden="true"
	>
		<circle cx="300" cy="300" r="270" stroke="currentColor" stroke-width="36" />
		<circle cx="300" cy="300" r="170" stroke="currentColor" stroke-width="36" />
	</svg>

	<div
		class="relative mx-auto flex max-w-360 flex-wrap items-start justify-between gap-x-6 gap-y-4 px-4 sm:px-6 lg:px-8"
	>
		<div class="flex min-w-0 flex-1 items-center gap-3">
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="ghost"
							size="icon"
							onclick={handleBack}
							aria-label="Kembali"
							class="group/back size-11 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-7"
						>
							<IconArrowLeft
								stroke={2.25}
								class="transition-transform duration-200 ease-out group-hover/back:-translate-x-1"
							/>
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Kembali</Tooltip.Content>
			</Tooltip.Root>
			<h1
				class="font-display text-foreground min-w-0 truncate text-2xl font-semibold tracking-tight sm:text-3xl"
			>
				{title}
			</h1>
			{#if actions}
				<div class="ml-auto flex shrink-0 items-center gap-2 sm:hidden">
					{@render actions()}
				</div>
			{/if}
		</div>

		{#if isYellow && !children}
			<img
				src={animatedImage(nailongSrc)}
				alt=""
				aria-hidden="true"
				class="pointer-events-none hidden h-20 w-20 shrink-0 object-contain sm:block"
			>
		{:else if children}
			<div
				class="flex w-full shrink-0 items-center justify-center gap-3 sm:w-auto sm:justify-end"
			>
				{#if isYellow}
					<img
						src={animatedImage(nailongSrc)}
						alt=""
						aria-hidden="true"
						class="pointer-events-none hidden h-16 w-16 shrink-0 object-contain sm:block"
					>
				{/if}
				{@render children()}
			</div>
		{/if}
	</div>
</header>
