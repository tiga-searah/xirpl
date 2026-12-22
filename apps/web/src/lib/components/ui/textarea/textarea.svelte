<script lang="ts">
	import { cn, type WithElementRef, type WithoutChildren } from "#lib/utils/cn.js";
	import type { HTMLTextareaAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		value = $bindable(),
		class: className,
		"data-slot": dataSlot = "textarea",
		...restProps
	}: WithoutChildren<WithElementRef<HTMLTextareaAttributes>> = $props();
</script>

<textarea
	bind:this={ref}
	data-slot={dataSlot}
	class={cn(
		"elevation-0 border-input bg-card focus-visible:border-brand focus-visible:ring-brand/25 aria-invalid:ring-danger/25 aria-invalid:border-danger disabled:bg-muted rounded-xl px-3 py-2 text-sm transition-colors focus-visible:ring-3 aria-invalid:ring-3 flex field-sizing-content min-h-20 w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
		className
	)}
	bind:value
	{...restProps}></textarea>
