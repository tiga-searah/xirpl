<script lang="ts">
	import { cn } from '#lib/utils/cn.js';

	let {
		class: className = '',
		'aria-hidden': ariaHidden = true,
	}: {
		class?: string;
		'aria-hidden'?: boolean | 'true' | 'false';
	} = $props();
</script>

<!-- biome-ignore lint/a11y/noSvgWithoutTitle: decorative nav icon; parent provides label -->
<svg
	viewBox="0 0 24 24"
	fill="currentColor"
	xmlns="http://www.w3.org/2000/svg"
	aria-hidden={ariaHidden}
	class={cn('shrink-0', className)}
>
	<path
		fill-rule="evenodd"
		clip-rule="evenodd"
		d="M5 4.5h14a2.5 2.5 0 0 1 2.5 2.5v2.8a2.2 2.2 0 0 0 0 4.4v2.8a2.5 2.5 0 0 1 -2.5 2.5h-14a2.5 2.5 0 0 1 -2.5 -2.5v-2.8a2.2 2.2 0 0 0 0 -4.4v-2.8a2.5 2.5 0 0 1 2.5 -2.5zm7 3.9q-.45 3.15 -3.6 3.6q3.15.45 3.6 3.6q.45 -3.15 3.6 -3.6q-3.15 -.45 -3.6 -3.6z"
	/>
</svg>
