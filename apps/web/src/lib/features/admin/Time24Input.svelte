<script lang="ts">
import IconClock from '@tabler/icons-svelte-runes/icons/clock';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#lib/components/ui/dropdown-menu/index.ts';

const BELL_TIMES = [
  '07:00',
  '07:40',
  '07:45',
  '08:20',
  '08:25',
  '09:00',
  '09:05',
  '09:25',
  '09:30',
  '10:05',
  '10:10',
  '10:45',
  '10:50',
  '11:15',
  '11:30',
  '12:30',
  '13:05',
  '13:15',
  '13:40',
  '13:55',
  '14:15',
  '14:50',
  '15:25',
] as const;

let {
  value = $bindable('07:00'),
  label = 'Waktu',
}: {
  value?: string;
  label?: string;
} = $props();

let minuteEl = $state<HTMLInputElement | null>(null);

const parts = $derived.by(() => {
  const [rawH = '07', rawM = '00'] = value.split(':');
  const h = Math.min(23, Math.max(0, Number.parseInt(rawH, 10) || 0));
  const m = Math.min(59, Math.max(0, Number.parseInt(rawM, 10) || 0));
  return {
    hh: String(h).padStart(2, '0'),
    mm: String(m).padStart(2, '0'),
  };
});

function setTime(h: number, m: number) {
  const hh = String(((h % 24) + 24) % 24).padStart(2, '0');
  const mm = String(((m % 60) + 60) % 60).padStart(2, '0');
  value = `${hh}:${mm}`;
}

function handleHourInput(e: Event) {
  const input = e.currentTarget as HTMLInputElement;
  const digits = input.value.replace(/\D/g, '').slice(-2);
  if (!digits) return;
  const num = Math.min(23, Number.parseInt(digits, 10));
  setTime(num, Number.parseInt(parts.mm, 10));
  if (digits.length === 2) {
    minuteEl?.focus();
    minuteEl?.select();
  }
}

function handleMinuteInput(e: Event) {
  const input = e.currentTarget as HTMLInputElement;
  const digits = input.value.replace(/\D/g, '').slice(-2);
  if (!digits) return;
  const num = Math.min(59, Number.parseInt(digits, 10));
  setTime(Number.parseInt(parts.hh, 10), num);
}

function stepHour(delta: number) {
  setTime(Number.parseInt(parts.hh, 10) + delta, Number.parseInt(parts.mm, 10));
}

function stepMinute(delta: number) {
  setTime(Number.parseInt(parts.hh, 10), Number.parseInt(parts.mm, 10) + delta);
}
</script>

<div class="flex h-10 items-center justify-between gap-1 rounded-xl border border-input bg-background px-2.5 text-sm shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
  <div class="flex items-center gap-0.5 tabular-nums">
    <input
      type="text"
      inputmode="numeric"
      aria-label={`${label} (jam)`}
      value={parts.hh}
      maxlength={2}
      onfocus={(e) => e.currentTarget.select()}
      oninput={handleHourInput}
      onkeydown={(e) => {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          stepHour(1);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          stepHour(-1);
        } else if (e.key === 'ArrowRight' || e.key === ':') {
          e.preventDefault();
          minuteEl?.focus();
          minuteEl?.select();
        }
      }}
      class="w-6 bg-transparent text-center font-semibold text-foreground outline-none"
    />
    <span class="font-medium text-muted-foreground select-none">:</span>
    <input
      bind:this={minuteEl}
      type="text"
      inputmode="numeric"
      aria-label={`${label} (menit)`}
      value={parts.mm}
      maxlength={2}
      onfocus={(e) => e.currentTarget.select()}
      oninput={handleMinuteInput}
      onkeydown={(e) => {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          stepMinute(1);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          stepMinute(-1);
        }
      }}
      class="w-6 bg-transparent text-center font-semibold text-foreground outline-none"
    />
    <span class="ml-1 text-xs font-medium text-muted-foreground select-none">
      WIB
    </span>
  </div>

  <DropdownMenu>
    <DropdownMenuTrigger>
      {#snippet child({ props })}
        <button
          {...props}
          type="button"
          aria-label={`Pilih ${label} cepat`}
          class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <IconClock class="size-4" />
        </button>
      {/snippet}
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="max-h-64 w-36 overflow-y-auto rounded-xl">
      <DropdownMenuLabel class="text-xs text-muted-foreground">
        Jam Sekolah (WIB)
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuRadioGroup bind:value>
        {#each BELL_TIMES as t (t)}
          <DropdownMenuRadioItem
            value={t}
            class="cursor-pointer rounded-lg font-medium tabular-nums"
          >
            {t} WIB
          </DropdownMenuRadioItem>
        {/each}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</div>
