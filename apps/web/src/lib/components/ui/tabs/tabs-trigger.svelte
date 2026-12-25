<script lang="ts">
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: TabsPrimitive.TriggerProps = $props();
</script>

<TabsPrimitive.Trigger
	bind:ref
	data-slot="tabs-trigger"
	class={cn(
		"font-display relative z-10 inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-transparent px-4 py-1.5 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors duration-200 outline-none select-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
		'group-data-[variant=default]/tabs-list:data-active:text-brand-ink group-data-[variant=default]/tabs-list:not-group-data-[indicator-ready=true]/tabs-list:data-active:border-brand/45 group-data-[variant=default]/tabs-list:not-group-data-[indicator-ready=true]/tabs-list:data-active:bg-brand-soft group-data-[variant=default]/tabs-list:not-group-data-[indicator-ready=true]/tabs-list:data-active:shadow-[0_2px_0_0_color-mix(in_srgb,var(--brand)_28%,var(--ledge))]',
		'group-data-[variant=line]/tabs-list:rounded-none group-data-[variant=line]/tabs-list:data-active:border-b-brand group-data-[variant=line]/tabs-list:data-active:text-foreground',
		className,
	)}
	{...restProps}
/>
