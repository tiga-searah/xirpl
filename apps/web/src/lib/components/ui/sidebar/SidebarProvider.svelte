<script lang="ts">
import { type Snippet, untrack } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';
import {
  SIDEBAR_COOKIE_MAX_AGE,
  SIDEBAR_COOKIE_NAME,
  SIDEBAR_KEYBOARD_SHORTCUT,
  SIDEBAR_WIDTH,
  SIDEBAR_WIDTH_ICON,
  setSidebarContext,
} from './context.svelte.ts';

let {
  defaultOpen = true,
  open = $bindable<boolean | undefined>(undefined),
  onOpenChange,
  class: className,
  style,
  children,
  ...restProps
}: Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: Snippet;
} = $props();

let uncontrolledOpen = $state(untrack(() => defaultOpen));
let openMobile = $state(false);
let isMobile = $state(false);

const isOpen = $derived(open ?? uncontrolledOpen);
const sidebarState = $derived<'expanded' | 'collapsed'>(
  isOpen ? 'expanded' : 'collapsed',
);

function setOpen(value: boolean | ((prev: boolean) => boolean)) {
  const next = typeof value === 'function' ? value(isOpen) : value;
  if (open !== undefined) {
    open = next;
  }
  uncontrolledOpen = next;
  onOpenChange?.(next);
  if (typeof document !== 'undefined') {
    document.cookie = `${SIDEBAR_COOKIE_NAME}=${next}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
  }
}

function setOpenMobile(value: boolean | ((prev: boolean) => boolean)) {
  openMobile = typeof value === 'function' ? value(openMobile) : value;
}

function toggleSidebar() {
  if (isMobile) {
    setOpenMobile((prev) => !prev);
  } else {
    setOpen((prev) => !prev);
  }
}

$effect(() => {
  if (typeof window === 'undefined') return;
  const mq = window.matchMedia('(max-width: 767px)');
  isMobile = mq.matches;
  const onChange = (e: MediaQueryListEvent) => {
    isMobile = e.matches;
  };
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
});

$effect(() => {
  if (typeof window === 'undefined') return;
  const handleKeyDown = (event: KeyboardEvent) => {
    if (
      event.key === SIDEBAR_KEYBOARD_SHORTCUT &&
      (event.metaKey || event.ctrlKey)
    ) {
      event.preventDefault();
      toggleSidebar();
    }
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
});

setSidebarContext({
  get state() {
    return sidebarState;
  },
  get open() {
    return isOpen;
  },
  setOpen,
  get openMobile() {
    return openMobile;
  },
  setOpenMobile,
  get isMobile() {
    return isMobile;
  },
  toggleSidebar,
});

const wrapperStyle = $derived(
  `--sidebar-width: ${SIDEBAR_WIDTH}; --sidebar-width-icon: ${SIDEBAR_WIDTH_ICON};${style ? ` ${style}` : ''}`,
);
</script>

<div
  data-slot="sidebar-wrapper"
  style={wrapperStyle}
  class={cn(
    'group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar',
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
