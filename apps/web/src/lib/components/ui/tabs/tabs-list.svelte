<script lang="ts" module>
	import { tv, type VariantProps } from 'tailwind-variants';

	export const tabsListVariants = tv({
		base: 'rounded-2xl border-2 border-border p-1.5 gap-1 group-data-horizontal/tabs:min-h-12 data-[variant=line]:rounded-none data-[variant=line]:border-0 data-[variant=line]:p-0 group/tabs-list flex w-max min-w-full items-center justify-center sm:inline-flex sm:w-fit sm:min-w-0 text-muted-foreground group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col',
		variants: {
			variant: {
				default: 'bg-secondary/70',
				line: 'gap-1 bg-transparent',
			},
		},
		defaultVariants: {
			variant: 'default',
		},
	});

	export type TabsListVariant = VariantProps<
		typeof tabsListVariants
	>['variant'];
</script>

<script lang="ts">
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import ActiveIndicator from '#lib/components/shared/ActiveIndicator.svelte';
	import { cn } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		variant = 'default',
		class: className,
		children,
		...restProps
	}: TabsPrimitive.ListProps & {
		variant?: TabsListVariant;
	} = $props();
</script>

<TabsPrimitive.List
	bind:ref
	data-slot="tabs-list"
	data-variant={variant}
	class={cn('relative', tabsListVariants({ variant }), className)}
	{...restProps}
>
	{#if variant === 'default'}
		<ActiveIndicator
			container={ref}
			activeSelector='[data-slot="tabs-trigger"][data-state="active"]'
			itemSelector='[data-slot="tabs-trigger"]'
			orientation="horizontal"
			observeAttributes
		/>
	{/if}
	{@render children?.()}
</TabsPrimitive.List>
