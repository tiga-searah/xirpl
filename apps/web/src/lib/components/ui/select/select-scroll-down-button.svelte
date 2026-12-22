<script lang="ts">
	import { Select as SelectPrimitive } from "bits-ui";
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
	import { cn, type WithoutChildrenOrChild } from "#lib/utils/cn.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: WithoutChildrenOrChild<SelectPrimitive.ScrollDownButtonProps> = $props();
</script>

<SelectPrimitive.ScrollDownButton
	bind:ref
	data-slot="select-scroll-down-button"
	class={cn("bg-popover z-10 flex cursor-default items-center justify-center py-1 [&_svg:not([class*='size-'])]:size-4", className)}
	{...restProps}
>
	<IconChevronDown  />
</SelectPrimitive.ScrollDownButton>
