<script lang="ts" module>
	import type {
		HTMLAnchorAttributes,
		HTMLButtonAttributes,
	} from 'svelte/elements';
	import { tv, type VariantProps } from 'tailwind-variants';
	import { cn, type WithElementRef } from '#lib/utils/cn.js';

	export const buttonVariants = tv({
		base: "group/button font-sans relative inline-flex shrink-0 items-center justify-center rounded-xl border-2 text-sm font-semibold whitespace-nowrap outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
		variants: {
			variant: {
				default:
					'elevation-2 border-brand-ledge bg-brand text-brand-fg uppercase [--ledge-color:var(--brand-ledge)] hover:brightness-105',
				success:
					'elevation-2 border-success-ledge bg-success text-success-fg [--ledge-color:var(--success-ledge)] hover:brightness-105',
				warning:
					'elevation-2 border-warning-ledge bg-warning text-warning-fg [--ledge-color:var(--warning-ledge)] hover:brightness-105',
				destructive:
					'elevation-2 border-danger-ledge bg-danger text-danger-fg [--ledge-color:var(--danger-ledge)] hover:brightness-105',
				secondary:
					'elevation-2 border-border bg-secondary text-secondary-foreground [--ledge-color:var(--ledge)] hover:bg-muted',
				outline:
					'elevation-2 border-border bg-card text-foreground [--ledge-color:var(--ledge)] hover:bg-muted',
				ghost:
					'border-transparent bg-transparent text-foreground transition-colors hover:bg-muted active:translate-y-px',
				link: 'border-transparent bg-transparent text-brand-ink underline-offset-4 hover:underline',
			},
			size: {
				default:
					'h-10 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
				xs: "h-7 gap-1 rounded-lg px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3",
				sm: "h-8.5 gap-1.5 rounded-lg px-3 text-[13px] [&_svg:not([class*='size-'])]:size-3.5",
				lg: 'h-11 gap-2 rounded-2xl px-5 text-[15px]',
				icon: 'size-10',
				'icon-xs': 'size-7 rounded-lg',
				'icon-sm': 'size-8.5 rounded-lg',
				'icon-lg': 'size-11 rounded-2xl',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	});

	export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
	export type ButtonSize = VariantProps<typeof buttonVariants>['size'];

	export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
		WithElementRef<HTMLAnchorAttributes> & {
			variant?: ButtonVariant;
			size?: ButtonSize;
		};
</script>

<script lang="ts">
	let {
		class: className,
		variant = 'default',
		size = 'default',
		ref = $bindable(null),
		href = undefined,
		type = 'button',
		disabled,
		children,
		...restProps
	}: ButtonProps = $props();
</script>

{#if href}
	<a
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		href={disabled ? undefined : href}
		aria-disabled={disabled}
		role={disabled ? 'link' : undefined}
		tabindex={disabled ? -1 : undefined}
		{...restProps}
	>
		{@render children?.()}
	</a>
{:else}
	<button
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		{type}
		{disabled}
		{...restProps}
	>
		{@render children?.()}
	</button>
{/if}
