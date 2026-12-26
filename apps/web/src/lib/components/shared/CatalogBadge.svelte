<script lang="ts">
	import { cn } from '#lib/utils/cn.js';
	import {
		CATALOG_CATEGORY_PALETTES,
		getCatalogArtwork,
		resolveCatalogCategory,
	} from './badges/catalog.js';

	const STICKER_PALETTES = [
		{ ring: '#22c55e', inner: '#dcfce7', ledge: '#15803d' },
		{ ring: '#38bdf8', inner: '#e0f2fe', ledge: '#0284c7' },
		{ ring: '#f472b6', inner: '#fce7f3', ledge: '#be185d' },
		{ ring: '#f59e0b', inner: '#fef3c7', ledge: '#b45309' },
		{ ring: '#8b5cf6', inner: '#ede9fe', ledge: '#6d28d9' },
	] as const;

	const SPECIAL_STICKER_PALETTES: Record<
		string,
		{ ring: string; inner: string; ledge: string; accent?: string }
	> = {
		'pelari-kalcer': {
			ring: '#0ea5e9',
			inner: '#38bdf8',
			ledge: '#0369a1',
			accent: '#ef4444',
		},
	};

	function pickStickerPalette(slug: string | null | undefined) {
		if (!slug) return STICKER_PALETTES[0];
		if (slug in SPECIAL_STICKER_PALETTES) {
			return SPECIAL_STICKER_PALETTES[slug];
		}
		let hash = 0;
		for (let i = 0; i < slug.length; i++) {
			hash = (hash * 31 + slug.charCodeAt(i)) % 997;
		}
		return STICKER_PALETTES[hash % STICKER_PALETTES.length];
	}

	let {
		slug = null,
		category = null,
		locked = false,
		class: className = '',
		title,
	}: {
		slug?: string | null;
		category?: string | null;
		locked?: boolean;
		class?: string;
		title?: string;
	} = $props();

	const uid = $props.id();

	let resolvedCategory = $derived(resolveCatalogCategory(slug, category));
	let stickerPalette = $derived(pickStickerPalette(slug));
	let artworkPalette = $derived(
		locked
			? CATALOG_CATEGORY_PALETTES.locked
			: CATALOG_CATEGORY_PALETTES[resolvedCategory],
	);
	let artworkMarkup = $derived(getCatalogArtwork(slug).render(artworkPalette));
	let isDecorative = $derived(!title);
	let clipId = `${uid}-pop-clip`;
</script>

<svg
	viewBox="0 0 64 64"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
	role={isDecorative ? undefined : 'img'}
	aria-hidden={isDecorative ? true : undefined}
	aria-label={isDecorative ? undefined : title}
	class={cn('size-12 shrink-0 overflow-visible select-none', className)}
>
	{#if title}
		<title>{title}</title>
	{/if}

	<defs>
		<clipPath id={clipId}>
			<rect x="0" y="-16" width="64" height="51" />
			<circle cx="32" cy="35" r="21.5" />
		</clipPath>
	</defs>

	<circle
		cx="32"
		cy="37"
		r="24.5"
		fill={locked ? '#1e2426' : stickerPalette.ledge}
	/>
	<circle
		cx="32"
		cy="35"
		r="24.5"
		fill={locked ? '#3d474b' : stickerPalette.ring}
	/>
	<circle
		cx="32"
		cy="35"
		r="20.6"
		fill={locked ? '#2d3538' : stickerPalette.inner}
	/>
	{#if !locked}
		<path
			d="M17.5 24.5a17 17 0 0 1 24.5-6.2 14.5 14.5 0 0 0-21.5 12.2 16 16 0 0 1-3-6Z"
			fill="#ffffff"
			fill-opacity="0.55"
		/>
		{#if slug === 'pelari-kalcer'}
			<circle
				cx="32"
				cy="35"
				r="22.8"
				stroke="#ef4444"
				stroke-opacity="0.9"
				stroke-width="1.6"
				stroke-dasharray="14 26 8 40"
			/>
		{/if}
	{/if}

	<g
		clip-path="url(#{clipId})"
		style={locked
			? 'filter: brightness(0.32) saturate(0) contrast(1.1); opacity: 0.72;'
			: undefined}
	>
		{@html artworkMarkup}
	</g>
</svg>
