<script lang="ts">
	import { Progress as ProgressPrimitive } from "bits-ui";
	import { cn, type WithoutChildrenOrChild } from "#lib/utils/cn.js";

	let {
		ref = $bindable(null),
		class: className,
		max = 100,
		value,
		...restProps
	}: WithoutChildrenOrChild<ProgressPrimitive.RootProps> = $props();
</script>

<ProgressPrimitive.Root
	bind:ref
	data-slot="progress"
	class={cn("bg-muted border-2 border-border h-4 rounded-full relative flex w-full items-center overflow-hidden", className)}
	{value}
	{max}
	{...restProps}
>
	<div
		data-slot="progress-indicator"
		class="relative bg-brand h-full w-full flex-1 rounded-full transition-transform duration-300 ease-out"
		style="transform: translateX(-{100 - (100 * (value ?? 0)) / (max ?? 1)}%)"
	>
		<span class="pointer-events-none absolute inset-x-2 top-0.5 h-1 rounded-full bg-white/30"></span>
	</div>
</ProgressPrimitive.Root>
