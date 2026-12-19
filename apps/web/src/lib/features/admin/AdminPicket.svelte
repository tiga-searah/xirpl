<script lang="ts">
import IconArrowsLeftRight from '@tabler/icons-svelte-runes/icons/arrows-left-right';
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
import IconRotate2 from '@tabler/icons-svelte-runes/icons/rotate-2';
import IconDeviceFloppy from '@tabler/icons-svelte-runes/icons/device-floppy';
import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
import IconX from '@tabler/icons-svelte-runes/icons/x';
import { flip } from 'svelte/animate';
import { cubicOut } from 'svelte/easing';
import { fade, fly, slide } from 'svelte/transition';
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
import { picketSchedule } from '#lib/constants/picket-schedule.ts';
import type { PicketDay } from '#lib/types/schedule.ts';
import { cn } from '#lib/utils.ts';

interface ManagedMember {
  uid: string;
  name: string;
}

interface ManagedPicketDay {
  day: string;
  members: ManagedMember[];
}

let uidCounter = 0;
function nextUid() {
  uidCounter += 1;
  return `member-${uidCounter}`;
}

function clonePicket(source: readonly PicketDay[]): ManagedPicketDay[] {
  return source.map((d) => ({
    day: d.day,
    members: d.members.map((name) => ({ uid: nextUid(), name })),
  }));
}

let days = $state<ManagedPicketDay[]>(clonePicket(picketSchedule));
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
let editingUid = $state<string | null>(null);
let editValue = $state('');
let dirty = $state(false);
let savedNotice = $state(false);

const currentDay = $derived(days[selectedDayIndex] ?? days[0]);
const totalMembers = $derived(
  days.reduce((sum, d) => sum + d.members.length, 0),
);
const maxMembersPerDay = $derived(
  Math.max(1, ...days.map((d) => d.members.length)),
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
    i === selectedDayIndex
      ? { ...d, members: [...d.members, { uid: nextUid(), name }] }
      : d,
  );
  draftName = '';
  dirty = true;
  savedNotice = false;
}

function startEdit(member: ManagedMember) {
  editingUid = member.uid;
  editValue = member.name;
}

function cancelEdit() {
  editingUid = null;
  editValue = '';
}

function commitEdit() {
  if (editingUid === null) return;
  const trimmed = editValue.trim();
  if (!trimmed) {
    cancelEdit();
    return;
  }
  const targetUid = editingUid;
  days = days.map((d, i) => {
    if (i !== selectedDayIndex) return d;
    return {
      ...d,
      members: d.members.map((m) =>
        m.uid === targetUid ? { ...m, name: trimmed } : m,
      ),
    };
  });
  cancelEdit();
  dirty = true;
  savedNotice = false;
}

function moveMember(member: ManagedMember, toDayIndex: number) {
  if (selectedDayIndex === toDayIndex) return;

  days = days.map((d, i) => {
    if (i === selectedDayIndex) {
      return {
        ...d,
        members: d.members.filter((m) => m.uid !== member.uid),
      };
    }
    if (i === toDayIndex) {
      return {
        ...d,
        members: [...d.members, member],
      };
    }
    return d;
  });
  if (editingUid === member.uid) {
    cancelEdit();
  }
  dirty = true;
  savedNotice = false;
}

function removeMember(uid: string) {
  days = days.map((d, i) =>
    i === selectedDayIndex
      ? { ...d, members: d.members.filter((m) => m.uid !== uid) }
      : d,
  );
  if (editingUid === uid) {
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

<div class="bg-background min-h-screen">
  <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
    <!-- Quiet header -->
    <header class="stagger-item mb-8 flex flex-col gap-4 border-b border-border/70 pb-6 sm:flex-row sm:items-end sm:justify-between" style:--i={0}>
      <div class="space-y-1">
        <p class="text-xs font-medium text-muted-foreground">
          Pengelolaan kelas · XI RPL
        </p>
        <h1 class="font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
          Kelola jadwal piket
        </h1>
        <p class="text-sm text-muted-foreground tabular-nums">
          {days.length} hari · {totalMembers} petugas terdaftar
        </p>
      </div>

      <div class="flex w-full items-center gap-2 sm:w-auto">
        <Button
          variant="ghost"
          pointer
          class="h-9 flex-1 rounded-lg px-3.5 font-medium normal-case tracking-normal text-muted-foreground hover:text-foreground sm:flex-initial"
          onclick={handleReset}
          disabled={!dirty}
        >
          <IconRotate2 class="size-5" />
          Reset
        </Button>
        <Button
          pointer
          class="h-9 flex-1 rounded-lg px-4 font-medium normal-case tracking-normal sm:flex-initial"
          onclick={handleSave}
          disabled={!dirty}
        >
          <IconDeviceFloppy class="size-5" />
          Simpan perubahan
        </Button>
      </div>
    </header>

    {#if savedNotice}
      <div
        role="status"
        transition:slide={{ duration: 200, easing: cubicOut }}
        class="mb-6 flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
      >
        <IconCheck class="size-5 shrink-0" />
        <span>Perubahan jadwal piket disimpan</span>
      </div>
    {/if}

    <!-- Asymmetric workbench: day balance rail + member grid -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8">
      <!-- Mobile day tablist -->
      <div
        role="tablist"
        aria-label="Pilih hari piket"
        class="stagger-item relative flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 lg:hidden"
        style:--i={1}
      >
        {#if indicator.ready}
          <span
            aria-hidden="true"
            class="pointer-events-none absolute top-1 bottom-1 left-0 z-0 w-px origin-left rounded-lg bg-primary transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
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
              'relative z-10 flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-150',
              active
                ? 'text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <span>{item.day}</span>
            <span
              class={cn(
                'font-mono text-xs tabular-nums',
                active ? 'text-primary-foreground/80' : 'text-muted-foreground',
              )}
            >
              {item.members.length}
            </span>
          </button>
        {/each}
      </div>

      <!-- Desktop day balance rail -->
      <aside class="stagger-item hidden lg:block" style:--i={1}>
        <p class="mb-2 px-3 text-xs font-medium text-muted-foreground">
          Pembagian petugas
        </p>
        <nav aria-label="Pilih hari piket" class="space-y-1">
          {#each days as item, i (item.day)}
            {@const active = i === selectedDayIndex}
            {@const sharePct = Math.round((item.members.length / maxMembersPerDay) * 100)}
            <button
              type="button"
              onclick={() => selectDay(i)}
              aria-current={active ? 'page' : undefined}
              class={cn(
                'group flex w-full cursor-pointer flex-col gap-2 rounded-xl border px-3.5 py-3 text-left transition-colors duration-150',
                active
                  ? 'border-border bg-card text-foreground shadow-xs'
                  : 'border-transparent bg-transparent text-muted-foreground hover:bg-card/60 hover:text-foreground',
              )}
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium">{item.day}</span>
                <span
                  class={cn(
                    'font-mono text-xs tabular-nums',
                    active ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  {item.members.length} orang
                </span>
              </div>
              <div class="h-1 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  class={cn(
                    'h-full rounded-full transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] origin-left',
                    active ? 'bg-primary' : 'bg-muted-foreground/30 group-hover:bg-muted-foreground/50',
                  )}
                  style:transform={`scaleX(${Math.max(0.06, sharePct / 100)})`}
                ></div>
              </div>
            </button>
          {/each}
        </nav>
      </aside>

      <!-- Main roster panel -->
      <main class="stagger-item min-w-0" style:--i={2}>
        <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 class="font-display text-lg font-medium text-foreground">
              {currentDay.day}
            </h2>
            <p class="text-xs text-muted-foreground tabular-nums">
              {currentDay.members.length} petugas bertugas
            </p>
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
              placeholder={`Nama petugas ${currentDay.day}`}
              aria-label={`Tambah petugas hari ${currentDay.day}`}
              class="h-9 w-full rounded-lg border border-input shadow-none sm:w-56"
            />
            <Button
              type="submit"
              variant="outline"
              pointer
              class="h-9 shrink-0 rounded-lg border px-3.5 font-medium normal-case tracking-normal shadow-none"
              disabled={!draftName.trim()}
            >
              <IconPlus class="size-5" />
              Tambah
            </Button>
          </form>
        </div>

        <div class="grid overflow-hidden">
          {#key selectedDayIndex}
            <section
              class="[grid-area:1/1]"
              in:fly={{ x: transitionDirection * 24, duration: 260, easing: cubicOut }}
              out:fade={{ duration: 140 }}
            >
              {#if !currentDay.members.length}
                <div class="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
                  <p class="text-sm text-muted-foreground">
                    Belum ada petugas piket untuk hari {currentDay.day}
                  </p>
                </div>
              {:else}
                <ul class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {#each currentDay.members as member, memberIndex (member.uid)}
                    {@const isEditing = editingUid === member.uid}
                    <li
                      animate:flip={{ duration: 280, easing: cubicOut }}
                      class={cn(
                        'card-enter flex min-h-14 items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 transition-colors duration-150',
                        isEditing ? 'border-ring/50 bg-muted/20' : 'hover:bg-muted/25',
                      )}
                      style:--i={Math.min(memberIndex, 6)}
                    >
                      {#if isEditing}
                        <form
                          onsubmit={(e) => {
                            e.preventDefault();
                            commitEdit();
                          }}
                          class="flex flex-1 items-center gap-1.5"
                        >
                          <Input
                            bind:value={editValue}
                            aria-label="Nama petugas"
                            class="h-8 min-w-0 flex-1 rounded-lg border border-input text-sm shadow-none"
                          />
                          <Button
                            type="submit"
                            size="icon"
                            pointer
                            aria-label="Simpan nama"
                            class="size-8 shrink-0 rounded-lg"
                          >
                            <IconCheck class="size-5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            pointer
                            aria-label="Batal edit"
                            class="size-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
                            onclick={cancelEdit}
                          >
                            <IconX class="size-5" />
                          </Button>
                        </form>
                      {:else}
                        <div class="flex min-w-0 items-center gap-3">
                          <span class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary font-mono text-xs font-medium tabular-nums text-muted-foreground">
                            {memberIndex + 1}
                          </span>
                          <span class="truncate text-sm font-medium text-foreground">
                            {member.name}
                          </span>
                        </div>

                        <div class="flex shrink-0 items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            pointer
                            aria-label={`Edit ${member.name}`}
                            class="size-8 rounded-lg text-muted-foreground hover:text-foreground"
                            onclick={() => startEdit(member)}
                          >
                            <IconPencil class="size-4" />
                          </Button>

                          <DropdownMenu>
                            <DropdownMenuTrigger>
                              {#snippet child({ props })}
                                <Button
                                  {...props}
                                  variant="ghost"
                                  size="icon"
                                  pointer
                                  aria-label={`Pindahkan ${member.name} ke hari lain`}
                                  class="size-8 rounded-lg text-muted-foreground hover:text-foreground"
                                >
                                  <IconArrowsLeftRight class="size-4" />
                                </Button>
                              {/snippet}
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" class="w-40 rounded-xl">
                              <DropdownMenuLabel class="text-xs font-medium text-muted-foreground">
                                Pindah ke hari
                              </DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              {#each days as targetDay, targetIdx (targetDay.day)}
                                {#if targetIdx !== selectedDayIndex}
                                  <DropdownMenuItem
                                    class="cursor-pointer rounded-lg text-sm font-medium"
                                    onSelect={() => moveMember(member, targetIdx)}
                                  >
                                    {targetDay.day}
                                  </DropdownMenuItem>
                                {/if}
                              {/each}
                            </DropdownMenuContent>
                          </DropdownMenu>

                          <Button
                            variant="ghost"
                            size="icon"
                            pointer
                            aria-label={`Hapus ${member.name}`}
                            class="size-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            onclick={() => removeMember(member.uid)}
                          >
                            <IconTrash class="size-4" />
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
      </main>
    </div>
  </div>
</div>

<style>
@keyframes fade-rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.stagger-item {
  animation: fade-rise 360ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--i, 0) * 50ms);
}

.card-enter {
  animation: fade-rise 300ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--i, 0) * 40ms);
}
</style>
