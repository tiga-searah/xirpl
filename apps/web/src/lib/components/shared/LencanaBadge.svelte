<script lang="ts">
	import { cn } from '#lib/utils/cn.js';
	import { getBadgeArtwork } from './badges/index.js';
	import {
		resolveBadgeShapeTier,
		resolveBadgeTier,
		TIER_PALETTES,
	} from './badges/types.js';

	const CREST_THEMES = {
		bronze: {
			outer: '#e08e45',
			inner: '#ffedd5',
			ledge: '#9a4f17',
			pill: '#d97706',
			pillStroke: '#78350f',
		},
		silver: {
			outer: '#7dd3fc',
			inner: '#e0f2fe',
			ledge: '#0284c7',
			pill: '#38bdf8',
			pillStroke: '#075985',
		},
		gold: {
			outer: '#fbbf24',
			inner: '#fef9c3',
			ledge: '#b45309',
			pill: '#f59e0b',
			pillStroke: '#78350f',
		},
		locked: {
			outer: '#3d474b',
			inner: '#2d3538',
			ledge: '#1e2426',
			pill: '#4b5563',
			pillStroke: '#1f2937',
		},
	} as const;

	let {
		family = null,
		tier = null,
		locked = false,
		label = null,
		class: className = '',
		title,
	}: {
		family?: string | null;
		tier?: string | null;
		locked?: boolean;
		label?: string | null;
		class?: string;
		title?: string;
	} = $props();

	const uid = $props.id();

	let shapeTier = $derived(resolveBadgeShapeTier(tier));
	let visualTier = $derived(resolveBadgeTier(tier, locked));
	let theme = $derived(CREST_THEMES[visualTier]);
	let palette = $derived(TIER_PALETTES[visualTier]);
	let artworkMarkup = $derived(getBadgeArtwork(family).render(palette));
	let isDecorative = $derived(!title);
	let clipId = `${uid}-crest-clip`;
	let badgeLabel = $derived(label ? String(label) : null);
	let labelFontSize = $derived(
		badgeLabel && badgeLabel.length >= 4
			? 10.5
			: badgeLabel && badgeLabel.length === 3
				? 12
				: 13.5,
	);
	let artworkTransform = $derived(
		shapeTier === 'gold'
			? 'translate(32 28) scale(0.96) translate(-32 -32)'
			: 'translate(32 28.5) scale(0.92) translate(-32 -32)',
	);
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
			<path
				d="M0 -18H64V33c0 12.2-10.2 19.8-29.8 26.8a6 6 0 0 1-4.4 0C10.2 52.8 0 45.2 0 33V-18Z"
			/>
		</clipPath>
	</defs>

	<path
		d="M11.5 11.5h41a5.5 5.5 0 0 1 5.5 5.5v16c0 10.8-9.2 17.8-23.8 23.4a6.2 6.2 0 0 1-4.4 0C15.2 50.8 6 43.8 6 33V17a5.5 5.5 0 0 1 5.5-5.5Z"
		transform="translate(0 2.6)"
		fill={theme.ledge}
	/>
	<path
		d="M11.5 11.5h41a5.5 5.5 0 0 1 5.5 5.5v16c0 10.8-9.2 17.8-23.8 23.4a6.2 6.2 0 0 1-4.4 0C15.2 50.8 6 43.8 6 33V17a5.5 5.5 0 0 1 5.5-5.5Z"
		fill={theme.outer}
	/>
	<path
		d="M14 15.2h36a3.4 3.4 0 0 1 3.4 3.4v14.2c0 8.9-7.6 14.8-20.1 19.6a3.6 3.6 0 0 1-2.6 0C18.2 47.6 10.6 41.7 10.6 32.8V18.6a3.4 3.4 0 0 1 3.4-3.4Z"
		fill={theme.inner}
	/>

	{#if !locked}
		<path
			d="M14.5 16.5h20L12 37V19a2.5 2.5 0 0 1 2.5-2.5Z"
			fill="#ffffff"
			fill-opacity="0.48"
		/>
		{#if shapeTier === 'gold'}
			<circle cx="14" cy="14" r="1.8" fill="#fef08a" />
			<circle cx="50" cy="14" r="1.8" fill="#fef08a" />
		{/if}
	{/if}

	<g
		clip-path="url(#{clipId})"
		transform={artworkTransform}
		style={locked
			? 'filter: brightness(0.32) saturate(0) contrast(1.1); opacity: 0.72;'
			: undefined}
	>
		{@html artworkMarkup}
	</g>

	{#if badgeLabel}
		<g transform="translate(32 54.5)">
			<text
				x="0"
				y="0"
				text-anchor="middle"
				dominant-baseline="central"
				font-size={labelFontSize}
				font-weight="900"
				font-family="ui-rounded, system-ui, sans-serif"
				fill={locked ? '#cbd5e1' : '#ffffff'}
				stroke={theme.pillStroke}
				stroke-width="5.5"
				stroke-linejoin="round"
				paint-order="stroke fill"
			>
				{badgeLabel}
			</text>
			<text
				x="0"
				y="0"
				text-anchor="middle"
				dominant-baseline="central"
				font-size={labelFontSize}
				font-weight="900"
				font-family="ui-rounded, system-ui, sans-serif"
				fill={locked ? '#e2e8f0' : '#ffffff'}
				stroke={theme.pill}
				stroke-width="2.2"
				stroke-linejoin="round"
				paint-order="stroke fill"
			>
				{badgeLabel}
			</text>
		</g>
	{/if}
</svg>
