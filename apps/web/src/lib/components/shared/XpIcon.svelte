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
	<!-- Depth / shadow ledge -->
	<path
		d="M13.6 3.1 5.4 13.4a.8.8 0 0 0 .62 1.3h4.55l-.97 6.3a.7.7 0 0 0 1.25.54l8.15-10.3a.8.8 0 0 0-.62-1.3h-4.55l.97-6.3a.7.7 0 0 0-1.2-.54Z"
		fill="#15803D"
		stroke="#15803D"
		stroke-width="1.2"
		stroke-linejoin="round"
	/>
	<!-- Main green bolt -->
	<path
		d="M13.6 2 5.4 12.3a.8.8 0 0 0 .62 1.3h4.55l-.97 6.3a.7.7 0 0 0 1.25.54l8.15-10.3a.8.8 0 0 0-.62-1.3h-4.55l.97-6.3a.7.7 0 0 0-1.2-.54Z"
		fill="#22C55E"
		stroke="#22C55E"
		stroke-width="1.2"
		stroke-linejoin="round"
	/>
	<!-- Inner bright core highlight -->
	<path
		d="M12.9 4.5 7.4 11.6a.45.45 0 0 0 .35.72h3.4l-.45 3.1 5.3-6.7a.45.45 0 0 0-.35-.72h-3.4l.45-3.1a.2.2 0 0 0-.36-.15Z"
		fill="#4ADE80"
	/>
	<!-- Top sheen -->
	<path
		d="M12.7 4.7 7.6 11.3h2.9l1.9-3.9.3-2.7Z"
		fill="#BBF7D0"
		fill-opacity="0.7"
	/>
</svg>
