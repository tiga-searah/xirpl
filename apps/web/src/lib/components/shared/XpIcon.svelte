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

<!-- biome-ignore lint/a11y/noSvgWithoutTitle: decorative icon; parent provides Tooltip/aria-label (avoid native SVG title tooltip) -->
<svg
	viewBox="0 0 24 24"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
	aria-hidden={ariaHidden}
	class={cn('shrink-0', className)}
>
	<path
		d="M10.4 3.6c1-.58 2.2-.58 3.2 0l6.2 3.58a3.2 3.2 0 0 1 1.6 2.77v5.4c0 1.14-.61 2.2-1.6 2.77l-6.2 3.58c-1 .58-2.2.58-3.2 0l-6.2-3.58A3.2 3.2 0 0 1 2.6 15.35v-5.4c0-1.14.61-2.2 1.6-2.77Z"
		fill="#15803D"
	/>
	<path
		d="M10.4 2.2c1-.58 2.2-.58 3.2 0l6.2 3.58a3.2 3.2 0 0 1 1.6 2.77v5.4c0 1.14-.61 2.2-1.6 2.77l-6.2 3.58c-1 .58-2.2.58-3.2 0l-6.2-3.58a3.2 3.2 0 0 1-1.6-2.77v-5.4c0-1.14.61-2.2 1.6-2.77Z"
		fill="#22C55E"
	/>
	<path
		d="M10.8 4.4c.74-.43 1.66-.43 2.4 0l4.6 2.66c.74.43 1.2 1.22 1.2 2.08v4.2c0 .86-.46 1.65-1.2 2.08l-4.6 2.66c-.74.43-1.66.43-2.4 0l-4.6-2.66A2.4 2.4 0 0 1 5 13.34v-4.2c0-.86.46-1.65 1.2-2.08Z"
		fill="#4ADE80"
	/>
	<path
		d="M6.4 7.6 11.4 4.7a1.2 1.2 0 0 1 1.2 0l1.1.64-7.9 6.6V8.6c0-.42.23-.8.6-1Z"
		fill="#BBF7D0"
		fill-opacity="0.75"
	/>
	<path
		d="M8.5 13.1 12 9.6l3.5 3.5"
		stroke="#15803D"
		stroke-width="2.4"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
	<path
		d="M8.5 12.1 12 8.6l3.5 3.5"
		stroke="#F0FDF4"
		stroke-width="2.4"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
	<path d="M12 14.3 13.6 15.9 12 17.5 10.4 15.9Z" fill="#15803D" />
	<path d="M12 13.5 13.6 15.1 12 16.7 10.4 15.1Z" fill="#F0FDF4" />
</svg>
