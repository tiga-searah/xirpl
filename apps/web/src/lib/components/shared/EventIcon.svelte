<script lang="ts">
	import { cn } from '#lib/utils/cn.js';

	let {
		class: className = '',
		stroke = 2,
		'aria-hidden': ariaHidden = true,
	}: {
		class?: string;
		stroke?: number;
		'aria-hidden'?: boolean | 'true' | 'false';
	} = $props();
</script>

<!-- biome-ignore lint/a11y/noSvgWithoutTitle: decorative nav icon; parent provides label -->
<svg
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width={stroke}
	stroke-linecap="round"
	stroke-linejoin="round"
	xmlns="http://www.w3.org/2000/svg"
	aria-hidden={ariaHidden}
	class={cn('shrink-0', className)}
>
	<path
		d="M5 4.5h14a2.5 2.5 0 0 1 2.5 2.5v2.8a2.2 2.2 0 0 0 0 4.4v2.8a2.5 2.5 0 0 1 -2.5 2.5h-14a2.5 2.5 0 0 1 -2.5 -2.5v-2.8a2.2 2.2 0 0 0 0 -4.4v-2.8a2.5 2.5 0 0 1 2.5 -2.5z"
	/>
	<path
		d="M12 8.4q.45 3.15 3.6 3.6q-3.15.45 -3.6 3.6q-.45 -3.15 -3.6 -3.6q3.15 -.45 3.6 -3.6z"
	/>
</svg>
