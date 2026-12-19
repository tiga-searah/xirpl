<script lang="ts" module>
import { tv, type VariantProps } from 'tailwind-variants';

export const sidebarMenuButtonVariants = tv({
  base: 'peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm ring-sidebar-ring outline-hidden transition-[width,height,padding] group-has-data-[sidebar=menu-action]/menu-item:pr-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[state=open]:hover:bg-sidebar-accent data-[state=open]:hover:text-sidebar-accent-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground [&_svg]:size-5 [&_svg]:shrink-0 [&>span:last-child]:truncate',
  variants: {
    variant: {
      default: 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
      outline:
        'bg-background shadow-[0_0_0_1px_hsl(var(--sidebar-border))] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground hover:shadow-[0_0_0_1px_hsl(var(--sidebar-accent))]',
    },
    size: {
      default: 'h-8 text-sm',
      sm: 'h-7 text-xs',
      lg: 'h-12 text-sm group-data-[collapsible=icon]:p-0!',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'default',
  },
});

export type SidebarMenuButtonVariant = VariantProps<
  typeof sidebarMenuButtonVariants
>['variant'];
export type SidebarMenuButtonSize = VariantProps<
  typeof sidebarMenuButtonVariants
>['size'];
</script>

<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#lib/components/ui/tooltip/index.ts';
import { cn, mergeProps } from '#lib/utils.ts';
import { useSidebar } from './context.svelte.ts';

let {
  isActive = false,
  variant = 'default',
  size = 'default',
  tooltip = undefined,
  class: className,
  children,
  child,
  ...restProps
}: Omit<HTMLButtonAttributes, 'children'> & {
  isActive?: boolean;
  variant?: SidebarMenuButtonVariant;
  size?: SidebarMenuButtonSize;
  tooltip?: string;
  children?: Snippet;
  child?: Snippet<[{ props: Record<string, unknown> }]>;
} = $props();

const sidebar = useSidebar();

const buttonProps = $derived({
  'data-slot': 'sidebar-menu-button',
  'data-sidebar': 'menu-button',
  'data-size': size,
  'data-active': isActive ? '' : undefined,
  class: cn(sidebarMenuButtonVariants({ variant, size }), className),
  ...restProps,
});
</script>

{#snippet buttonNode(extraProps: Record<string, unknown> = {})}
  {@const merged = mergeProps(buttonProps, extraProps)}
  {#if child}
    {@render child({ props: merged })}
  {:else}
    <button type="button" {...merged}>
      {@render children?.()}
    </button>
  {/if}
{/snippet}

{#if !tooltip}
  {@render buttonNode()}
{:else}
  <Tooltip>
    <TooltipTrigger>
      {#snippet child({ props: triggerProps })}
        {@render buttonNode(triggerProps)}
      {/snippet}
    </TooltipTrigger>
    <TooltipContent
      side="right"
      align="center"
      hidden={sidebar.state !== 'collapsed' || sidebar.isMobile}
    >
      {tooltip}
    </TooltipContent>
  </Tooltip>
{/if}
