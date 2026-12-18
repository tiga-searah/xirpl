<script lang="ts">
import ArrowRightLeftIcon from '@lucide/svelte/icons/arrow-right-left';
import CheckIcon from '@lucide/svelte/icons/check';
import PencilIcon from '@lucide/svelte/icons/pencil';
import PlusIcon from '@lucide/svelte/icons/plus';
import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
import SaveIcon from '@lucide/svelte/icons/save';
import Trash2Icon from '@lucide/svelte/icons/trash-2';
import UsersIcon from '@lucide/svelte/icons/users';
import XIcon from '@lucide/svelte/icons/x';
import { cubicOut } from 'svelte/easing';
import { fly } from 'svelte/transition';
import { Button } from '#lib/components/ui/button/index.ts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#lib/components/ui/dropdown-menu/index.ts';
import { Input } from '#lib/components/ui/input/index.ts';
import {
  type PicketDay,
  picketSchedule,
} from '#lib/constants/picket-schedule.ts';
import { cn } from '#lib/utils.ts';

function clonePicket(source: readonly PicketDay[]): PicketDay[] {
  return source.map((d) => ({
    ...d,
    members: [...d.members],
  }));
}

let days = $state<PicketDay[]>(clonePicket(picketSchedule));
let selectedDayIndex = $state(0);
let transitionDirection = $state(1);
let tabButtons = $state<(HTMLButtonElement | undefined)[]>([]);
let indicator = $state({ left: 0, width: 0, ready: false });

$effect(() => {
  const btn = tabButtons[selectedDayIndex];
  if (!btn) return;
  indicator = {
    left: btn.offsetLeft,
    width: btn.offsetWidth,
    ready: true,
  };
});
let draftName = $state('');
let editingIndex = $state<number | null>(null);
let editValue = $state('');
let dirty = $state(false);
let savedNotice = $state(false);

const currentDay = $derived(days[selectedDayIndex] ?? days[0]);
const totalMembers = $derived(
  days.reduce((sum, d) => sum + d.members.length, 0),
);

function selectDay(index: number) {
  if (index === selectedDayIndex) return;
  transitionDirection = index > selectedDayIndex ? 1 : -1;
  selectedDayIndex = index;
  cancelEdit();
}

function addMember() {
  const name = draftName.trim();
  if (!name) return;

  days = days.map((d, i) =>
    i === selectedDayIndex ? { ...d, members: [...d.members, name] } : d,
  );
  draftName = '';
  dirty = true;
  savedNotice = false;
}

function startEdit(memberIndex: number, currentName: string) {
  editingIndex = memberIndex;
  editValue = currentName;
}

function cancelEdit() {
  editingIndex = null;
  editValue = '';
}

function commitEdit() {
  if (editingIndex === null) return;
  const trimmed = editValue.trim();
  if (!trimmed) {
    cancelEdit();
    return;
  }
  const targetIndex = editingIndex;
  days = days.map((d, i) => {
    if (i !== selectedDayIndex) return d;
    const members = [...d.members];
    members[targetIndex] = trimmed;
    return { ...d, members };
  });
  cancelEdit();
  dirty = true;
  savedNotice = false;
}

function moveMember(memberIndex: number, toDayIndex: number) {
  if (selectedDayIndex === toDayIndex) return;
  const name = currentDay?.members[memberIndex];
  if (!name) return;

  days = days.map((d, i) => {
    if (i === selectedDayIndex) {
      return {
        ...d,
        members: d.members.filter((_, idx) => idx !== memberIndex),
      };
    }
    if (i === toDayIndex) {
      return {
        ...d,
        members: [...d.members, name],
      };
    }
    return d;
  });
  cancelEdit();
  dirty = true;
  savedNotice = false;
}

function removeMember(memberIndex: number) {
  days = days.map((d, i) =>
    i === selectedDayIndex
      ? { ...d, members: d.members.filter((_, idx) => idx !== memberIndex) }
      : d,
  );
  if (editingIndex === memberIndex) {
    cancelEdit();
  }
  dirty = true;
  savedNotice = false;
}

function handleSave() {
  dirty = false;
  savedNotice = true;
}

function handleReset() {
  days = clonePicket(picketSchedule);
  draftName = '';
  cancelEdit();
  dirty = false;
  savedNotice = false;
}
</script>

<div class="bg-background min-h-screen transition-colors duration-300">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
    <header class="mb-6 space-y-4 border-b border-border/70 pb-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl dark:text-white">
            Jadwal Piket
          </h1>
          <p class="mt-1 text-sm font-medium tabular-nums text-muted-foreground">
            {days.length} hari · {totalMembers} petugas
          </p>
        </div>

        <div class="flex w-full items-center gap-2.5 sm:w-auto">
          <Button
            variant="outline"
            pointer
            class="h-10 flex-1 rounded-xl sm:flex-initial"
            onclick={handleReset}
            disabled={!dirty}
          >
            <RotateCcwIcon class="size-4" />
            Reset
          </Button>
          <Button
            pointer
            class="h-10 flex-1 rounded-xl sm:flex-initial"
            onclick={handleSave}
            disabled={!dirty}
          >
            <SaveIcon class="size-4" />
            Simpan Perubahan
          </Button>
        </div>
      </div>

      {#if savedNotice}
        <div
          role="status"
          class="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300"
        >
          <CheckIcon class="size-4 shrink-0" />
          <span>Perubahan jadwal piket berhasil disimpan.</span>
        </div>
      {/if}
    </header>

    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div
        role="tablist"
        aria-label="Pilih hari piket"
        class="relative flex w-full items-center gap-1 overflow-x-auto rounded-xl border-2 border-border bg-card p-1 sm:w-auto"
      >
        {#if indicator.ready}
          <span
            aria-hidden="true"
            class="pointer-events-none absolute top-1 bottom-1 left-0 z-0 w-px origin-left rounded-lg bg-primary shadow-xs transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style:transform={`translateX(${indicator.left}px) scaleX(${indicator.width})`}
          ></span>
        {/if}
        {#each days as item, i (item.day)}
          {@const active = i === selectedDayIndex}
          <button
            bind:this={tabButtons[i]}
            type="button"
            role="tab"
            aria-selected={active}
            onclick={() => selectDay(i)}
            class={cn(
              'relative z-10 flex min-h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors duration-200',
              active
                ? 'text-primary-foreground'
                : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
            )}
          >
            <span>{item.day}</span>
            <span
              class={cn(
                'rounded-md px-1.5 py-0.5 text-xs tabular-nums',
                active
                  ? 'bg-primary-foreground/20 text-primary-foreground'
                  : 'bg-secondary text-muted-foreground',
              )}
            >
              {item.members.length}
            </span>
          </button>
        {/each}
      </div>

      <form
        onsubmit={(e) => {
          e.preventDefault();
          addMember();
        }}
        class="flex w-full items-center gap-2 sm:w-auto"
      >
        <Input
          bind:value={draftName}
          placeholder={`Tambah petugas ${currentDay.day}`}
          aria-label={`Tambah petugas hari ${currentDay.day}`}
          class="h-10 w-full rounded-xl sm:w-56"
        />
        <Button
          type="submit"
          variant="outline"
          pointer
          class="h-10 shrink-0 rounded-xl"
          disabled={!draftName.trim()}
        >
          <PlusIcon class="size-4" />
          Tambah
        </Button>
      </form>
    </div>

    <div class="grid overflow-hidden">
      {#key selectedDayIndex}
        <section
          class="[grid-area:1/1]"
          in:fly={{ x: transitionDirection * 40, duration: 240, easing: cubicOut }}
          out:fly={{ x: transitionDirection * -40, duration: 200, easing: cubicOut }}
        >
          <div class="flex items-center justify-between border-b border-border/70 pb-3">
        <div>
          <h2 class="font-display text-base font-semibold text-foreground">
            Petugas Piket Hari {currentDay.day}
          </h2>
          <p class="text-xs tabular-nums text-muted-foreground">
            {currentDay.members.length} anggota bertugas
          </p>
        </div>
        <span
          class={cn(
            'flex size-8 items-center justify-center rounded-lg bg-secondary',
            currentDay.iconColor,
          )}
        >
          <UsersIcon class="size-4" />
        </span>
      </div>

      {#if !currentDay.members.length}
        <p class="py-12 text-center text-sm text-muted-foreground">
          Belum ada petugas piket untuk hari {currentDay.day}
        </p>
      {:else}
        <ul class="divide-y divide-border/60">
          {#each currentDay.members as member, memberIndex (`${currentDay.day}-${memberIndex}-${member}`)}
            {@const isEditing = editingIndex === memberIndex}
            <li class="flex min-h-13 items-center justify-between gap-3 py-2 transition-colors hover:bg-muted/20">
              {#if isEditing}
                <form
                  onsubmit={(e) => {
                    e.preventDefault();
                    commitEdit();
                  }}
                  class="flex flex-1 flex-wrap items-center gap-2"
                >
                  <Input
                    bind:value={editValue}
                    aria-label="Nama petugas"
                    class="h-9 min-w-0 flex-1 rounded-lg text-sm sm:max-w-sm"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    pointer
                    class="h-9 rounded-lg"
                  >
                    <CheckIcon class="size-4" />
                    Simpan
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    pointer
                    class="h-9 rounded-lg"
                    onclick={cancelEdit}
                  >
                    <XIcon class="size-4" />
                    Batal
                  </Button>
                </form>
              {:else}
                <div class="flex min-w-0 items-center gap-3">
                  <span class="w-6 text-xs font-semibold tabular-nums text-muted-foreground">
                    {memberIndex + 1}.
                  </span>
                  <span class="truncate text-sm font-semibold text-foreground">
                    {member}
                  </span>
                </div>
                <div class="flex shrink-0 items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    pointer
                    aria-label={`Edit ${member}`}
                    class="size-9 rounded-xl"
                    onclick={() => startEdit(memberIndex, member)}
                  >
                    <PencilIcon class="size-4" />
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger>
                      {#snippet child({ props })}
                        <Button
                          {...props}
                          variant="outline"
                          size="icon"
                          pointer
                          aria-label={`Pindahkan ${member} ke hari lain`}
                          class="size-9 rounded-xl"
                        >
                          <ArrowRightLeftIcon class="size-4" />
                        </Button>
                      {/snippet}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" class="w-40 rounded-xl">
                      <DropdownMenuLabel class="text-xs text-muted-foreground">
                        Pindah ke Hari
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {#each days as targetDay, targetIdx (targetDay.day)}
                        {#if targetIdx !== selectedDayIndex}
                          <DropdownMenuItem
                            class="cursor-pointer rounded-lg font-medium"
                            onSelect={() => moveMember(memberIndex, targetIdx)}
                          >
                            {targetDay.day}
                          </DropdownMenuItem>
                        {/if}
                      {/each}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <Button
                    variant="outline"
                    size="icon"
                    pointer
                    aria-label={`Hapus ${member}`}
                    class="size-9 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onclick={() => removeMember(memberIndex)}
                  >
                    <Trash2Icon class="size-4" />
                  </Button>
                </div>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
        </section>
      {/key}
    </div>
  </div>
</div>
