<script lang="ts">
	import type { Snippet } from 'svelte';
	import { animatedImage } from '#lib/assets/images.js';
	import { resolveDayTheme } from '#lib/utils/day-theme.js';
	import { page } from '$app/state';

	const NAILONG_BY_PATH: Record<string, string> = {
		'/albums': '/images/nailong-3.webp',
		'/schedules': '/images/nailong-4.webp',
		'/activities/bazaar': '/images/nailong-6.webp',
		'/leaderboards': '/images/nailong-7.webp',
	};

	let {
		pill,
		title,
		desc,
		children,
	}: {
		pill: string;
		title: string;
		desc: string;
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
</script>

<header
	class="group/hero anim-enter border-brand/25 bg-brand-soft/50 dark:bg-brand-soft/40 relative overflow-hidden rounded-2xl border-2 p-6 sm:p-8"
>
	<svg
		class="pointer-events-none absolute -top-24 -right-24 size-72 text-white/55 transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover/hero:scale-105 group-hover/hero:rotate-3 dark:text-white/10"
		viewBox="0 0 600 600"
		fill="none"
		aria-hidden="true"
	>
		<circle cx="300" cy="300" r="270" stroke="currentColor" stroke-width="36" />
		<circle cx="300" cy="300" r="170" stroke="currentColor" stroke-width="36" />
	</svg>

	<div
		class="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-4"
	>
		<div class="anim-stagger min-w-0 flex-1">
			<span
				class="inline-flex items-center gap-2 rounded-full border-2 border-[#0a2540] bg-[var(--banner-pill-bg)] px-3.5 py-1 text-xs font-medium text-[var(--banner-pill-fg)] shadow-[0_3px_0_0_#0a2540]"
			>
				<span class="font-mono" aria-hidden="true">&gt;_</span>
				{pill}
			</span>
			<h1
				class="font-display text-foreground mt-3 text-3xl font-semibold tracking-tight sm:text-5xl"
			>
				{title}
			</h1>
			<p
				class="text-muted-foreground mt-2 max-w-xl text-sm leading-relaxed font-medium sm:text-base"
			>
				{desc}
			</p>
		</div>

		{#if isYellow && !children}
			<img
				src={animatedImage(nailongSrc)}
				alt=""
				aria-hidden="true"
				class="pointer-events-none hidden h-28 w-28 shrink-0 object-contain sm:block"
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
						class="pointer-events-none hidden h-24 w-24 shrink-0 object-contain sm:block"
					>
				{/if}
				{@render children()}
			</div>
		{/if}
	</div>
</header>
