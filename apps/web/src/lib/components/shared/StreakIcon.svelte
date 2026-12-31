<script lang="ts">
	import { cn } from '#lib/utils/cn.js';

	export type StreakIconState = 'active' | 'off' | 'frozen' | 'dead';

	let {
		state = 'active',
		class: className = '',
		'aria-hidden': ariaHidden = true,
	}: {
		state?: StreakIconState;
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
	data-streak-state={state}
>
	{#if state === 'active'}
		<path
			d="M12.3 2.2c.2-.2.6-.1.6.2.1 2.4 1.3 4.2 2.9 5.8 1.8 1.8 3.2 3.7 3.2 6.6A7 7 0 0 1 5 14.8c0-2.6 1.3-4.7 2.8-6.4.2-.2.6-.1.6.2 0 1.2.4 2.1 1.1 2.6.2.1.5 0 .4-.3-.6-2.8.3-6.1 2.4-8.7Z"
			fill="#FF7A00"
		/>
		<path
			d="M12.5 9.2c.1-.2.4-.1.5.1.3 1.4 1.2 2.4 2 3.4.8 1 1.3 2 1.3 3.3a4.3 4.3 0 1 1-8.6 0c0-1.5.7-2.6 1.6-3.7.2-.2.5-.1.5.2 0 .7.2 1.2.6 1.5.2.1.4 0 .4-.2-.2-1.6.4-3.3 1.7-4.6Z"
			fill="#FFC700"
		/>
		<path
			d="M12.3 14.1c.1-.1.3-.1.3.1.2.8.7 1.3 1.1 1.9.3.5.5 1 .5 1.6a2.2 2.2 0 1 1-4.4 0c0-.9.4-1.6 1-2.2.4-.4 1-.9 1.5-1.4Z"
			fill="#FFF4B8"
		/>
	{:else if state === 'frozen'}
		<path
			d="M12.3 2.2c.2-.2.6-.1.6.2.1 2.4 1.3 4.2 2.9 5.8 1.8 1.8 3.2 3.7 3.2 6.6A7 7 0 0 1 5 14.8c0-2.6 1.3-4.7 2.8-6.4.2-.2.6-.1.6.2 0 1.2.4 2.1 1.1 2.6.2.1.5 0 .4-.3-.6-2.8.3-6.1 2.4-8.7Z"
			fill="#38BDF8"
		/>
		<path
			d="M12.5 9.2c.1-.2.4-.1.5.1.3 1.4 1.2 2.4 2 3.4.8 1 1.3 2 1.3 3.3a4.3 4.3 0 1 1-8.6 0c0-1.5.7-2.6 1.6-3.7.2-.2.5-.1.5.2 0 .7.2 1.2.6 1.5.2.1.4 0 .4-.2-.2-1.6.4-3.3 1.7-4.6Z"
			fill="#BAE6FD"
		/>
		<path
			d="M12.3 14.1c.1-.1.3-.1.3.1.2.8.7 1.3 1.1 1.9.3.5.5 1 .5 1.6a2.2 2.2 0 1 1-4.4 0c0-.9.4-1.6 1-2.2.4-.4 1-.9 1.5-1.4Z"
			fill="#F0F9FF"
		/>
		<path
			d="M19.2 3.2v4.6M17.2 4.3l4 2.4M21.2 4.3l-4 2.4"
			stroke="#0EA5E9"
			stroke-width="1.35"
			stroke-linecap="round"
		/>
		<circle cx="19.2" cy="5.5" r="0.9" fill="#E0F2FE" />
	{:else}
		<path
			d="M12.3 2.2c.2-.2.6-.1.6.2.1 2.4 1.3 4.2 2.9 5.8 1.8 1.8 3.2 3.7 3.2 6.6A7 7 0 0 1 5 14.8c0-2.6 1.3-4.7 2.8-6.4.2-.2.6-.1.6.2 0 1.2.4 2.1 1.1 2.6.2.1.5 0 .4-.3-.6-2.8.3-6.1 2.4-8.7Z"
			fill="#94A3B8"
		/>
		<path
			d="M12.5 9.2c.1-.2.4-.1.5.1.3 1.4 1.2 2.4 2 3.4.8 1 1.3 2 1.3 3.3a4.3 4.3 0 1 1-8.6 0c0-1.5.7-2.6 1.6-3.7.2-.2.5-.1.5.2 0 .7.2 1.2.6 1.5.2.1.4 0 .4-.2-.2-1.6.4-3.3 1.7-4.6Z"
			fill="#CBD5E1"
		/>
		<path
			d="M12.3 14.1c.1-.1.3-.1.3.1.2.8.7 1.3 1.1 1.9.3.5.5 1 .5 1.6a2.2 2.2 0 1 1-4.4 0c0-.9.4-1.6 1-2.2.4-.4 1-.9 1.5-1.4Z"
			fill="#E2E8F0"
		/>
	{/if}
</svg>
