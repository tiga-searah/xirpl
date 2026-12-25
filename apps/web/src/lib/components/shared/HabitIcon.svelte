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
	<path d="M12 20v-9" />
	<path d="M12 14c-3.8 0 -6.5 -2.2 -6.5 -5.8c3.6 0 6.5 2 6.5 5.8z" />
	<path d="M12 11c0 -3.8 2.8 -6 6.5 -6c0 3.7 -2.7 6 -6.5 6z" />
	<path d="M9 20h6" />
</svg>
