<script lang="ts">
	import { cn } from '#lib/utils/cn.js';
	import { getBadgeArtwork } from './badges/index.js';
	import {
		resolveBadgeShapeTier,
		resolveBadgeTier,
		TIER_PALETTES,
	} from './badges/types.js';

	const ARTWORK_TRANSFORMS = {
		bronze: 'translate(32 31.5) scale(0.84) translate(-32 -32)',
		silver: 'translate(32 29.5) scale(0.8) translate(-32 -32)',
		gold: 'translate(32 31.5) scale(0.76) translate(-32 -32)',
	} as const;

	const SUNBURST_PATH = (() => {
		const cx = 32;
		const cy = 31.5;
		const points = 12;
		const outerR = 23;
		const innerR = 19.2;
		const parts: string[] = [];
		for (let i = 0; i < points * 2; i++) {
			const angle = (Math.PI * i) / points - Math.PI / 2;
			const r = i % 2 === 0 ? outerR : innerR;
			const x = (cx + Math.cos(angle) * r).toFixed(2);
			const y = (cy + Math.sin(angle) * r).toFixed(2);
			parts.push(`${i === 0 ? 'M' : 'L'}${x} ${y}`);
		}
		return `${parts.join(' ')}Z`;
	})();

	let {
		family = null,
		tier = null,
		locked = false,
		class: className = '',
		title,
	}: {
		family?: string | null;
		tier?: string | null;
		locked?: boolean;
		class?: string;
		title?: string;
	} = $props();

	const uid = $props.id();

	let shapeTier = $derived(resolveBadgeShapeTier(tier));
	let visualTier = $derived(resolveBadgeTier(tier, locked));
	let palette = $derived(TIER_PALETTES[visualTier]);
	let artworkMarkup = $derived(getBadgeArtwork(family).render(palette));
	let artworkTransform = $derived(ARTWORK_TRANSFORMS[shapeTier]);
	let isDecorative = $derived(!title);

	let rimGradId = `${uid}-rim`;
	let bevelGradId = `${uid}-bevel`;
	let wellGradId = `${uid}-well`;
	let sheenGradId = `${uid}-sheen`;
	let ribbonGradId = `${uid}-ribbon`;
</script>

<svg
	viewBox="0 0 64 64"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
	role={isDecorative ? undefined : 'img'}
	aria-hidden={isDecorative ? true : undefined}
	aria-label={isDecorative ? undefined : title}
	class={cn('size-10 shrink-0 select-none', className)}
>
	{#if title}
		<title>{title}</title>
	{/if}

	<defs>
		{#if visualTier === 'bronze'}
			<linearGradient
				id={rimGradId}
				x1="10"
				y1="8"
				x2="54"
				y2="56"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#f7c48c" />
				<stop offset="32%" stop-color="#d47834" />
				<stop offset="70%" stop-color="#963f12" />
				<stop offset="100%" stop-color="#5e2308" />
			</linearGradient>
			<linearGradient
				id={bevelGradId}
				x1="52"
				y1="10"
				x2="12"
				y2="54"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#e8a164" />
				<stop offset="50%" stop-color="#a64b1c" />
				<stop offset="100%" stop-color="#f3bc82" />
			</linearGradient>
			<radialGradient
				id={wellGradId}
				cx="32"
				cy="24"
				r="22"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#8f3e14" />
				<stop offset="62%" stop-color="#61250a" />
				<stop offset="100%" stop-color="#3d1604" />
			</radialGradient>
			<linearGradient
				id={sheenGradId}
				x1="14"
				y1="13"
				x2="44"
				y2="36"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#fff3db" stop-opacity="0.34" />
				<stop offset="100%" stop-color="#fff3db" stop-opacity="0" />
			</linearGradient>
		{:else if visualTier === 'silver'}
			<linearGradient
				id={rimGradId}
				x1="8"
				y1="6"
				x2="56"
				y2="58"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#ffffff" />
				<stop offset="28%" stop-color="#d1dbe8" />
				<stop offset="66%" stop-color="#6b7f99" />
				<stop offset="100%" stop-color="#334155" />
			</linearGradient>
			<linearGradient
				id={bevelGradId}
				x1="52"
				y1="8"
				x2="12"
				y2="56"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#eef2f6" />
				<stop offset="48%" stop-color="#4e6076" />
				<stop offset="100%" stop-color="#f8fafc" />
			</linearGradient>
			<radialGradient
				id={wellGradId}
				cx="32"
				cy="22"
				r="24"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#4c627d" />
				<stop offset="62%" stop-color="#2c3a4d" />
				<stop offset="100%" stop-color="#172130" />
			</radialGradient>
			<linearGradient
				id={sheenGradId}
				x1="12"
				y1="10"
				x2="46"
				y2="38"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#ffffff" stop-opacity="0.38" />
				<stop offset="100%" stop-color="#f8fafc" stop-opacity="0" />
			</linearGradient>
		{:else if visualTier === 'gold'}
			<linearGradient
				id={rimGradId}
				x1="10"
				y1="4"
				x2="54"
				y2="56"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#fefce8" />
				<stop offset="26%" stop-color="#facc15" />
				<stop offset="66%" stop-color="#d97706" />
				<stop offset="100%" stop-color="#854d0e" />
			</linearGradient>
			<linearGradient
				id={bevelGradId}
				x1="52"
				y1="10"
				x2="12"
				y2="54"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#fef08a" />
				<stop offset="48%" stop-color="#b45309" />
				<stop offset="100%" stop-color="#fde047" />
			</linearGradient>
			<radialGradient
				id={wellGradId}
				cx="32"
				cy="22"
				r="21"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#a85a06" />
				<stop offset="62%" stop-color="#6e3603" />
				<stop offset="100%" stop-color="#401c02" />
			</radialGradient>
			<linearGradient
				id={sheenGradId}
				x1="15"
				y1="13"
				x2="46"
				y2="36"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#fefce8" stop-opacity="0.45" />
				<stop offset="100%" stop-color="#fefce8" stop-opacity="0" />
			</linearGradient>
			<linearGradient
				id={ribbonGradId}
				x1="32"
				y1="42"
				x2="32"
				y2="61"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#dc2626" />
				<stop offset="55%" stop-color="#b91c1c" />
				<stop offset="100%" stop-color="#7f1d1d" />
			</linearGradient>
		{:else}
			<linearGradient
				id={rimGradId}
				x1="10"
				y1="6"
				x2="54"
				y2="58"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#b8c4d1" />
				<stop offset="55%" stop-color="#8493a6" />
				<stop offset="100%" stop-color="#586678" />
			</linearGradient>
			<linearGradient
				id={bevelGradId}
				x1="52"
				y1="10"
				x2="12"
				y2="54"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#9aa8ba" />
				<stop offset="50%" stop-color="#5c6a7c" />
				<stop offset="100%" stop-color="#8b99ab" />
			</linearGradient>
			<radialGradient
				id={wellGradId}
				cx="32"
				cy="24"
				r="22"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#526071" />
				<stop offset="100%" stop-color="#334155" />
			</radialGradient>
			<linearGradient
				id={ribbonGradId}
				x1="32"
				y1="42"
				x2="32"
				y2="61"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" stop-color="#64748b" />
				<stop offset="100%" stop-color="#475569" />
			</linearGradient>
		{/if}
	</defs>

	{#if shapeTier === 'bronze'}
		<path
			d="M19.8 8.5h24.4a3 3 0 0 1 2.6 1.5l11.2 19.5a3 3 0 0 1 0 3L46.8 52a3 3 0 0 1-2.6 1.5H19.8a3 3 0 0 1-2.6-1.5L6 32.5a3 3 0 0 1 0-3L17.2 10a3 3 0 0 1 2.6-1.5Z"
			transform="translate(0 2.5)"
			fill={palette.dark}
			fill-opacity={locked ? 0.25 : 0.42}
		/>
		<path
			d="M19.8 8.5h24.4a3 3 0 0 1 2.6 1.5l11.2 19.5a3 3 0 0 1 0 3L46.8 52a3 3 0 0 1-2.6 1.5H19.8a3 3 0 0 1-2.6-1.5L6 32.5a3 3 0 0 1 0-3L17.2 10a3 3 0 0 1 2.6-1.5Z"
			fill="url(#{rimGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.5 : 0.85}
			stroke-width="1.5"
			stroke-linejoin="round"
		/>
		<path
			d="M21.8 12.2h20.4l10.6 18.8-10.6 18.8H21.8L11.2 31l10.6-18.8Z"
			fill="url(#{bevelGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.35 : 0.65}
			stroke-width="0.9"
			stroke-linejoin="round"
		/>
		<path
			d="M23.5 15h17l8.8 16-8.8 16h-17l-8.8-16 8.8-16Z"
			fill="url(#{wellGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.45 : 0.85}
			stroke-width="1.1"
			stroke-linejoin="round"
		/>
		{#if !locked}
			<path
				d="M23.9 15.8h16.2l8.1 14.8-34 5.4-2.1-3.8 11.8-16.4Z"
				fill="url(#{sheenGradId})"
			/>
			<circle cx="20.4" cy="10.8" r="1.25" fill="#fff0d1" fill-opacity="0.9" />
			<circle cx="43.6" cy="10.8" r="1.25" fill="#fff0d1" fill-opacity="0.9" />
			<circle cx="54.2" cy="31" r="1.25" fill="#f7c48c" fill-opacity="0.8" />
			<circle cx="9.8" cy="31" r="1.25" fill="#f7c48c" fill-opacity="0.8" />
			<circle cx="20.4" cy="51.2" r="1.25" fill="#e6a265" fill-opacity="0.75" />
			<circle cx="43.6" cy="51.2" r="1.25" fill="#e6a265" fill-opacity="0.75" />
		{:else}
			<path
				d="M23.5 15h17l8.8 16-8.8 16h-17l-8.8-16 8.8-16Z"
				stroke="#cbd5e1"
				stroke-opacity="0.3"
				stroke-width="0.9"
				stroke-dasharray="2.5 2.5"
			/>
		{/if}
	{:else if shapeTier === 'silver'}
		<path
			d="M32 4.5C37.5 8 44.5 9.6 51.5 9.8l2 4.5 4.2 1.8-1.6 6.2-3.4 2.4c-.6 13.8-7.4 25.4-20.7 32.8C18.7 50.1 11.9 38.5 11.3 24.7l-3.4-2.4-1.6-6.2 4.2-1.8 2-4.5c7-.2 14-1.8 19.5-5.3Z"
			transform="translate(0 2.5)"
			fill={palette.dark}
			fill-opacity={locked ? 0.25 : 0.42}
		/>
		<path
			d="M32 4.5C37.5 8 44.5 9.6 51.5 9.8l2 4.5 4.2 1.8-1.6 6.2-3.4 2.4c-.6 13.8-7.4 25.4-20.7 32.8C18.7 50.1 11.9 38.5 11.3 24.7l-3.4-2.4-1.6-6.2 4.2-1.8 2-4.5c7-.2 14-1.8 19.5-5.3Z"
			fill="url(#{rimGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.5 : 0.85}
			stroke-width="1.45"
			stroke-linejoin="round"
		/>
		<path
			d="M32 8.4c4.9 3.1 11.2 4.5 17.3 4.8l1.2 10.2c-.5 12.2-6.5 22.3-18.5 29.2C20 45.7 14 35.6 13.5 23.4l1.2-10.2c6.1-.3 12.4-1.7 17.3-4.8Z"
			fill="url(#{bevelGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.35 : 0.6}
			stroke-width="0.9"
			stroke-linejoin="round"
		/>
		<path
			d="M32 11.8c4.2 2.5 9.6 3.7 14.6 4l.8 8.3c-.4 10.3-5.3 18.8-15.4 24.8C21.9 42.9 17 34.4 16.6 24.1l.8-8.3c5-.3 10.4-1.5 14.6-4Z"
			fill="url(#{wellGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.45 : 0.85}
			stroke-width="1.1"
			stroke-linejoin="round"
		/>
		{#if !locked}
			<path
				d="M32 12.6c-4 2.4-9.1 3.5-13.9 3.8l-.7 7.6c.2 5.1 1.6 9.8 4 13.9L38.2 15.2c-2.2-.5-4.3-1.4-6.2-2.6Z"
				fill="url(#{sheenGradId})"
			/>
			<path d="M32 6.8l1.7 2.1L32 11l-1.7-2.1L32 6.8Z" fill="#ffffff" />
			<path d="M9.6 17.1l1.8-1.4 1.3 1.8-1.8 1.4-1.3-1.8Z" fill="#e2e8f0" />
			<path d="M54.4 17.1l-1.8-1.4-1.3 1.8 1.8 1.4 1.3-1.8Z" fill="#e2e8f0" />
			<path d="M32 51.3l1.4 1.6L32 54.6l-1.4-1.7L32 51.3Z" fill="#cbd5e1" />
		{:else}
			<path
				d="M32 11.8c4.2 2.5 9.6 3.7 14.6 4l.8 8.3c-.4 10.3-5.3 18.8-15.4 24.8C21.9 42.9 17 34.4 16.6 24.1l.8-8.3c5-.3 10.4-1.5 14.6-4Z"
				stroke="#cbd5e1"
				stroke-opacity="0.3"
				stroke-width="0.9"
				stroke-dasharray="2.5 2.5"
			/>
		{/if}
	{:else}
		<path
			d="M19.2 42.5L13 58.6l7.8-2.8 4.4 5.2 6.2-15.8L19.2 42.5Z"
			fill="url(#{ribbonGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.45 : 0.85}
			stroke-width="1.2"
			stroke-linejoin="round"
		/>
		<path
			d="M44.8 42.5L51 58.6l-7.8-2.8-4.4 5.2-6.2-15.8L44.8 42.5Z"
			fill="url(#{ribbonGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.45 : 0.85}
			stroke-width="1.2"
			stroke-linejoin="round"
		/>
		{#if !locked}
			<path
				d="M21 44.5l-4.2 10.7 2.8-1 2.2-10.1"
				stroke="#fde047"
				stroke-opacity="0.7"
				stroke-width="0.9"
			/>
			<path
				d="M43 44.5l4.2 10.7-2.8-1-2.2-10.1"
				stroke="#fde047"
				stroke-opacity="0.7"
				stroke-width="0.9"
			/>
		{/if}
		<path
			d={SUNBURST_PATH}
			transform="translate(0 2.2)"
			fill={palette.dark}
			fill-opacity={locked ? 0.25 : 0.42}
		/>
		<path
			d={SUNBURST_PATH}
			fill="url(#{rimGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.5 : 0.88}
			stroke-width="1.35"
			stroke-linejoin="round"
		/>
		<path
			d="M24.2 11.4l2.1-5.6 3.7 3L32 3.5l2 5.3 3.7-3 2.1 5.6Z"
			fill="url(#{rimGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.5 : 0.88}
			stroke-width="1.2"
			stroke-linejoin="round"
		/>
		{#if !locked}
			<path d="M32 6.8l1.2 1.6L32 10l-1.2-1.6L32 6.8Z" fill="#fefce8" />
		{/if}
		<circle
			cx="32"
			cy="31.5"
			r="18.2"
			fill="url(#{bevelGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.35 : 0.65}
			stroke-width="0.95"
		/>
		<circle
			cx="32"
			cy="31.5"
			r="15.8"
			fill="url(#{wellGradId})"
			stroke={palette.dark}
			stroke-opacity={locked ? 0.45 : 0.85}
			stroke-width="1.1"
		/>
		{#if !locked}
			<circle
				cx="32"
				cy="31.5"
				r="14.1"
				stroke="#fef08a"
				stroke-opacity="0.58"
				stroke-width="0.9"
				stroke-dasharray="1.8 2.4"
			/>
			<path
				d="M19.5 26.2a13.6 13.6 0 0 1 25 0 17.5 17.5 0 0 0-25 0Z"
				fill="url(#{sheenGradId})"
			/>
			<path
				d="M9.5 13.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z"
				fill="#fef9c3"
			/>
			<path
				d="M54.5 15l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7.7-1.7Z"
				fill="#fde047"
			/>
		{:else}
			<circle
				cx="32"
				cy="31.5"
				r="14"
				stroke="#cbd5e1"
				stroke-opacity="0.3"
				stroke-width="0.9"
				stroke-dasharray="2.5 2.5"
			/>
		{/if}
	{/if}

	<g transform={artworkTransform} opacity={locked ? 0.68 : 1}>
		{@html artworkMarkup}
	</g>
</svg>
