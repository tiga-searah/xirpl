<script lang="ts">
import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
import IconX from '@tabler/icons-svelte-runes/icons/x';
import { Combobox as ComboboxPrimitive } from 'bits-ui';
import type { Snippet } from 'svelte';
import { cn } from '#lib/utils.ts';
import { getComboboxContext } from './context.svelte.ts';

let {
  ref = $bindable(null),
  class: className,
  value = undefined,
  disabled = false,
  showTrigger = true,
  showClear = false,
  onClear,
  oninput,
  children,
  ...restProps
}: Omit<ComboboxPrimitive.InputProps, 'children'> & {
  value?: string;
  showTrigger?: boolean;
  showClear?: boolean;
  onClear?: () => void;
  children?: Snippet;
} = $props();

const ctx = getComboboxContext();
let localValue = $state('');

$effect(() => {
  void ctx?.selectionVersion;
  const external = value ?? ctx?.inputText;
  if (external !== undefined) {
    localValue = external;
  } else if (ref instanceof HTMLInputElement) {
    localValue = ref.value;
  }
});

const hasValue = $derived((value ?? localValue).length > 0);

function handleInput(
  event: Event & { currentTarget: EventTarget & HTMLInputElement },
) {
  const next = event.currentTarget.value;
  localValue = next;
  ctx?.notifyInput(next);
  oninput?.(event);
}

function handleClear() {
  localValue = '';
  if (ref instanceof HTMLInputElement) {
    ref.value = '';
    ref.dispatchEvent(new Event('input', { bubbles: true }));
    ref.focus();
    ctx?.clearValue(false);
  } else {
    ctx?.clearValue(true);
  }
  onClear?.();
}
</script>

<div
  data-slot="input-group"
  role="group"
  class={cn(
    'group/input-group relative flex h-9 w-full min-w-0 items-center rounded-xl border-2 border-input bg-transparent transition-colors outline-none focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-[:disabled]:bg-input/50 has-[:disabled]:opacity-50 has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-3 has-[[aria-invalid=true]]:ring-destructive/20 dark:bg-input/30 dark:has-[:disabled]:bg-input/80 dark:has-[[aria-invalid=true]]:ring-destructive/40',
    className,
  )}
>
  <ComboboxPrimitive.Input
    bind:ref
    {disabled}
    oninput={handleInput}
    data-slot="input-group-control"
    class="h-full min-w-0 flex-1 bg-transparent px-3 py-1 text-base font-medium text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm"
    {...restProps}
  />
  <div
    data-slot="input-group-addon"
    class="flex shrink-0 items-center gap-0.5 pr-1.5"
  >
    {#if showClear && hasValue}
      <button
        type="button"
        data-slot="combobox-clear"
        aria-label="Hapus pilihan"
        {disabled}
        onclick={handleClear}
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
      >
        <IconX class="size-4" />
      </button>
    {/if}
    {#if showTrigger}
      <ComboboxPrimitive.Trigger
        {disabled}
        data-slot="combobox-trigger"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
      >
        <IconChevronDown class="size-5" />
      </ComboboxPrimitive.Trigger>
    {/if}
  </div>
  {@render children?.()}
</div>
