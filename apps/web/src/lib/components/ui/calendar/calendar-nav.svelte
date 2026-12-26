<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLElement>> = $props();
</script>

<nav
	{...restProps}
	bind:this={ref}
	class={cn(
		'pointer-events-none absolute inset-x-0 top-0 z-20 flex w-full items-center justify-between gap-1 [&_button]:pointer-events-auto',
		className,
	)}
>
	{@render children?.()}
</nav>
