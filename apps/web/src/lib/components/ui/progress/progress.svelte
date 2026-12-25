<script lang="ts">
	import { Progress as ProgressPrimitive } from 'bits-ui';
	import { cn, type WithoutChildrenOrChild } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		max = 100,
		value,
		...restProps
	}: WithoutChildrenOrChild<ProgressPrimitive.RootProps> = $props();

	let percent = $derived.by(() => {
		const safeMax = Math.max(1, max ?? 100);
		return Math.min(100, Math.max(0, ((value ?? 0) / safeMax) * 100));
	});
</script>

<ProgressPrimitive.Root
	bind:ref
	data-slot="progress"
	class={cn(
		'bg-border/75 dark:bg-muted relative flex h-4 w-full items-center overflow-hidden rounded-full',
		className,
	)}
	{value}
	{max}
	{...restProps}
>
	{#if percent > 0}
		<div
			data-slot="progress-indicator"
			class="relative h-full min-w-3 rounded-full bg-brand shadow-[inset_0_-2px_0_0_var(--brand-ledge)] transition-[width] duration-500 ease-[var(--ease-out-expo)]"
			style="width: {percent}%"
		>
			<span
				class="pointer-events-none absolute inset-x-[12%] top-[20%] h-[28%] rounded-full bg-white/30"
			></span>
		</div>
	{/if}
</ProgressPrimitive.Root>
