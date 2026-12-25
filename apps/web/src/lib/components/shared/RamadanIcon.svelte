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
	<path d="M11.5 3.5a6.1 6.1 0 0 0 8.5 8.5a8.5 8.5 0 1 1 -8.5 -8.5z" />
	<path
		d="M18.5 3.6q.3 2.1 2.4 2.4q-2.1.3 -2.4 2.4q-.3 -2.1 -2.4 -2.4q2.1 -.3 2.4 -2.4z"
	/>
</svg>
