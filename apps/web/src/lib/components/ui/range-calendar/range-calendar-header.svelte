<script lang="ts">
	import { RangeCalendar as RangeCalendarPrimitive } from "bits-ui";
	import { cn } from "#lib/utils/cn.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: RangeCalendarPrimitive.HeaderProps = $props();
</script>

<RangeCalendarPrimitive.Header
	bind:ref
	class={cn(
		"relative z-10 flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-semibold",
		className,
	)}
	{...restProps}
/>
