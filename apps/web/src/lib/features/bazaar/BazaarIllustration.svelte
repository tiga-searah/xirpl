<script lang="ts">
	let { tone = 'warning' }: { tone?: 'brand' | 'warning' } = $props();
</script>

<svg
	viewBox="0 0 220 140"
	fill="none"
	aria-hidden="true"
	class="pointer-events-none absolute -right-2 -bottom-3 h-[84%] w-auto opacity-65 transition-transform duration-300 ease-out [mask-image:linear-gradient(245deg,black_22%,transparent_84%)] group-hover:-translate-y-0.5 group-hover:scale-105 dark:opacity-55 {tone ===
	'brand'
		? 'text-brand'
		: 'text-warning-ink dark:text-warning'}"
>
	<defs>
		<linearGradient id="activity-bazaar-card" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="currentColor" stop-opacity="0.28" />
			<stop offset="100%" stop-color="currentColor" stop-opacity="0.06" />
		</linearGradient>
	</defs>
	<g transform="rotate(8 148 72)">
		<rect
			x="98"
			y="14"
			width="88"
			height="110"
			rx="12"
			fill="currentColor"
			fill-opacity="0.09"
			stroke="currentColor"
			stroke-opacity="0.2"
			stroke-width="1.5"
		/>
		<rect
			x="112"
			y="28"
			width="38"
			height="5"
			rx="2.5"
			fill="currentColor"
			fill-opacity="0.22"
		/>
		<rect
			x="112"
			y="40"
			width="54"
			height="4"
			rx="2"
			fill="currentColor"
			fill-opacity="0.14"
		/>
	</g>
	<g transform="rotate(-6 156 78)">
		<rect
			x="104"
			y="24"
			width="104"
			height="108"
			rx="14"
			fill="url(#activity-bazaar-card)"
			stroke="currentColor"
			stroke-opacity="0.32"
			stroke-width="1.5"
		/>
		<!-- Market awning scallops -->
		<path
			d="M114 34h84a6 6 0 0 1 6 6v8c0 5-4 8-8.5 8s-7.5-2.5-8.5-5.5c-1 3-4 5.5-8.5 5.5s-7.5-2.5-8.5-5.5c-1 3-4 5.5-8.5 5.5s-7.5-2.5-8.5-5.5c-1 3-4 5.5-8.5 5.5s-7.5-2.5-8.5-5.5c-1 3-4 5.5-8.5 5.5S108 53 108 48v-8a6 6 0 0 1 6-6Z"
			fill="currentColor"
			fill-opacity="0.3"
		/>
		<rect
			x="123"
			y="34"
			width="14"
			height="20"
			rx="3"
			fill="currentColor"
			fill-opacity="0.16"
		/>
		<rect
			x="151"
			y="34"
			width="14"
			height="20"
			rx="3"
			fill="currentColor"
			fill-opacity="0.16"
		/>
		<rect
			x="179"
			y="34"
			width="14"
			height="20"
			rx="3"
			fill="currentColor"
			fill-opacity="0.16"
		/>
		<!-- Order item rows -->
		<rect
			x="116"
			y="68"
			width="78"
			height="16"
			rx="6"
			fill="currentColor"
			fill-opacity="0.14"
		/>
		<circle cx="127" cy="76" r="3.5" fill="currentColor" fill-opacity="0.48" />
		<rect
			x="136"
			y="74"
			width="28"
			height="4"
			rx="2"
			fill="currentColor"
			fill-opacity="0.36"
		/>
		<rect
			x="170"
			y="73"
			width="16"
			height="6"
			rx="3"
			fill="currentColor"
			fill-opacity="0.45"
		/>
		<rect
			x="116"
			y="90"
			width="78"
			height="16"
			rx="6"
			fill="currentColor"
			fill-opacity="0.12"
		/>
		<circle cx="127" cy="98" r="3.5" fill="currentColor" fill-opacity="0.38" />
		<rect
			x="136"
			y="96"
			width="34"
			height="4"
			rx="2"
			fill="currentColor"
			fill-opacity="0.28"
		/>
		<rect
			x="174"
			y="95"
			width="12"
			height="6"
			rx="3"
			fill="currentColor"
			fill-opacity="0.35"
		/>
		<!-- Counter shelf -->
		<rect
			x="116"
			y="113"
			width="46"
			height="5"
			rx="2.5"
			fill="currentColor"
			fill-opacity="0.26"
		/>
		<rect
			x="168"
			y="112"
			width="26"
			height="7"
			rx="3.5"
			fill="currentColor"
			fill-opacity="0.42"
		/>
	</g>
</svg>
