<script lang="ts">
import IconInfoCircle from '@tabler/icons-svelte-runes/icons/info-circle';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#lib/components/ui/tooltip/index.ts';

let {
  label,
  text,
}: {
  label: string;
  text: string;
} = $props();

let open = $state(false);
</script>

<Tooltip bind:open disableCloseOnTriggerClick>
  <TooltipTrigger>
    {#snippet child({ props })}
      <button
        {...props}
        type="button"
        aria-label={`Info: ${label}`}
        onclick={(e) => {
          (props.onclick as ((ev: MouseEvent) => void) | undefined)?.(e);
          open = !open;
        }}
        class="inline-flex shrink-0 cursor-pointer items-center justify-center self-center leading-none text-muted-foreground transition-colors hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none dark:hover:text-foreground"
      >
        <IconInfoCircle class="size-5" />
      </button>
    {/snippet}
  </TooltipTrigger>
  <TooltipContent side="top" class="max-w-64 leading-relaxed">
    {text}
  </TooltipContent>
</Tooltip>
