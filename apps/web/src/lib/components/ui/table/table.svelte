<script lang="ts">
	import { cn, type WithElementRef } from "#lib/utils/cn.js";
	import type { HTMLTableAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLTableAttributes> = $props();
</script>

<div data-slot="table-container" class="border border-border bg-card shadow-sm dark:shadow-none relative w-full overflow-x-auto rounded-2xl">
	<table bind:this={ref} data-slot="table" class={cn("w-full caption-bottom text-sm [&_th]:border-b [&_th]:border-border [&_td]:border-b [&_td]:border-border/70 [&_tr:last-child_td]:border-b-0", className)} {...restProps}>
		{@render children?.()}
	</table>
</div>
