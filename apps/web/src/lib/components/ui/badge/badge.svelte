<script lang="ts" module>
	import { tv, type VariantProps } from 'tailwind-variants';

	export const badgeVariants = tv({
		base: 'h-6 gap-1 rounded-full border-2 px-2.5 py-0.5 text-xs font-semibold tabular-nums transition-colors [&>svg]:size-3.5! group/badge inline-flex w-fit shrink-0 items-center justify-center overflow-hidden whitespace-nowrap focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:pointer-events-none',
		variants: {
			variant: {
				default: 'border-brand-ledge bg-brand text-brand-fg',
				soft: 'border-brand/30 bg-brand-soft text-brand-ink',
				secondary: 'border-border bg-secondary text-secondary-foreground',
				success: 'border-success-ledge/40 bg-success-soft text-success-ink',
				warning: 'border-warning-ledge/40 bg-warning-soft text-warning-ink',
				destructive: 'border-danger-ledge/40 bg-danger-soft text-danger-ink',
				outline: 'border-border bg-card text-foreground',
				ghost: 'border-transparent hover:bg-muted hover:text-muted-foreground',
				link: 'border-transparent text-brand-ink underline-offset-4 hover:underline',
			},
		},
		defaultVariants: {
			variant: 'default',
		},
	});

	export type BadgeVariant = VariantProps<typeof badgeVariants>['variant'];
</script>

<script lang="ts">
	import type { HTMLAnchorAttributes } from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		href,
		class: className,
		variant = 'default',
		children,
		...restProps
	}: WithElementRef<HTMLAnchorAttributes> & {
		variant?: BadgeVariant;
	} = $props();
</script>

<svelte:element
	this={href ? 'a' : 'span'}
	bind:this={ref}
	data-slot="badge"
	{href}
	class={cn(badgeVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
</svelte:element>
