<script lang="ts">
	import { Select as SelectPrimitive } from "bits-ui";
	import IconSelector from '@tabler/icons-svelte-runes/icons/selector';
	import { cn, type WithoutChild } from "#lib/utils/cn.js";

	let {
		ref = $bindable(null),
		class: className,
		children,
		size = "default",
		...restProps
	}: WithoutChild<SelectPrimitive.TriggerProps> & {
		size?: "sm" | "default";
	} = $props();
</script>

<SelectPrimitive.Trigger
	bind:ref
	data-slot="select-trigger"
	data-size={size}
	class={cn(
		"elevation-0 border-input bg-card data-placeholder:text-muted-foreground focus-visible:border-brand focus-visible:ring-brand/25 aria-invalid:ring-danger/25 aria-invalid:border-danger gap-1.5 rounded-xl py-2 pr-2.5 pl-3 text-sm transition-colors select-none focus-visible:ring-3 aria-invalid:ring-3 data-[size=default]:h-10 data-[size=sm]:h-8.5 data-[size=sm]:rounded-lg *:data-[slot=select-value]:flex *:data-[slot=select-value]:gap-1.5 [&_svg:not([class*='size-'])]:size-4 flex w-fit items-center justify-between whitespace-nowrap outline-none disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:items-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
		className
	)}
	{...restProps}
>
	{@render children?.()}
	<IconSelector class="text-muted-foreground size-4 pointer-events-none" />
</SelectPrimitive.Trigger>
