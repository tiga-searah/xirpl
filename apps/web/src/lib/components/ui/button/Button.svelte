<script lang="ts" module>
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import { tv, type VariantProps } from 'tailwind-variants';

export const buttonVariants = tv({
  base: "group/button inline-flex shrink-0 items-center justify-center rounded-xl border border-transparent bg-clip-padding text-sm font-bold tracking-wide whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  variants: {
    variant: {
      default:
        'duo-card duo-press border-(--duo-shade) bg-primary text-primary-foreground uppercase [--duo-shade:color-mix(in_srgb,var(--primary)_70%,black)] hover:bg-primary/95 dark:[--duo-shade:color-mix(in_srgb,var(--primary)_55%,black)]',
      outline:
        'duo-card duo-press border-border bg-card hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
      secondary:
        'duo-card duo-press bg-secondary text-secondary-foreground hover:bg-secondary/80 aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
      ghost:
        'hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50',
      destructive:
        'duo-card duo-press bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
      link: 'text-primary underline-offset-4 hover:underline',
      special:
        'duo-card duo-press border-(--duo-shade) bg-brand-blue text-[var(--brand-primary-fg,white)] uppercase [--duo-shade:color-mix(in_srgb,var(--color-brand-blue)_70%,black)]',
    },
    size: {
      default:
        'h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
      xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
      sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
      lg: 'h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3',
      icon: 'size-8',
      'icon-xs':
        "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
      'icon-sm':
        'size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg',
      'icon-lg': 'size-9',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
export type ButtonSize = VariantProps<typeof buttonVariants>['size'];

export type ButtonProps = Omit<HTMLButtonAttributes, 'children'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pointer?: boolean;
  href?: string;
  target?: string;
  rel?: string;
  download?: string | boolean;
  ref?: HTMLElement | null;
  children?: Snippet;
  child?: Snippet<[{ props: Record<string, unknown> }]>;
};
</script>

<script lang="ts">
import { cn } from '#lib/utils.ts';

let {
  class: className,
  variant = 'default',
  size = 'default',
  pointer = false,
  href = undefined,
  type = 'button',
  disabled = false,
  ref = $bindable(null),
  children,
  child,
  ...restProps
}: ButtonProps = $props();

const mergedClass = $derived(
  cn(buttonVariants({ variant, size }), pointer && 'cursor-pointer', className),
);

const sharedProps = $derived({
  'data-slot': 'button',
  'data-variant': variant,
  'data-size': size,
  class: mergedClass,
  ...restProps,
});
</script>

{#if child}
  {@render child({
    props: {
      ...sharedProps,
      ...(href
        ? {
            href: disabled ? undefined : href,
            'aria-disabled': disabled || undefined,
            tabindex: disabled ? -1 : undefined,
          }
        : { type, disabled }),
    },
  })}
{:else if href}
  <a
    bind:this={ref}
    href={disabled ? undefined : href}
    aria-disabled={disabled || undefined}
    tabindex={disabled ? -1 : undefined}
    {...(sharedProps as Record<string, unknown>)}
  >
    {@render children?.()}
  </a>
{:else}
  <button bind:this={ref} {type} {disabled} {...sharedProps}>
    {@render children?.()}
  </button>
{/if}
