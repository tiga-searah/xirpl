<script lang="ts">
	import type { Snippet } from 'svelte';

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
</script>

<header
	class="elevation-1 border-brand/30 bg-brand-soft/80 relative overflow-hidden rounded-3xl p-6 [--ledge-color:color-mix(in_srgb,var(--brand)_28%,var(--ledge))] sm:p-8"
>
	<div
		class="page-hero-stripes pointer-events-none absolute inset-0"
		aria-hidden="true"
	></div>

	<svg
		class="text-brand/15 pointer-events-none absolute -top-24 -right-24 size-72"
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
		<div class="min-w-0 flex-1">
			<span
				class="elevation-1 border-brand-ledge bg-brand text-brand-fg inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold [--ledge-color:var(--brand-ledge)]"
			>
				<span class="font-mono" aria-hidden="true">&gt;_</span>
				{pill}
			</span>
			<h1
				class="font-display text-foreground mt-3 text-3xl font-bold sm:text-4xl"
			>
				{title}
			</h1>
			<p
				class="text-muted-foreground mt-2 max-w-xl text-sm leading-relaxed font-medium sm:text-base"
			>
				{desc}
			</p>
		</div>

		{#if children}
			<div
				class="flex w-full shrink-0 items-end justify-center gap-3 sm:w-auto sm:justify-end"
			>
				{@render children()}
			</div>
		{/if}
	</div>
</header>
