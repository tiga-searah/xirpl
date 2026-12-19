<script lang="ts">
import type { UserModel } from '@be/modules/user/model';
import IconCamera from '@tabler/icons-svelte-runes/icons/camera';
import IconSelector from '@tabler/icons-svelte-runes/icons/selector';
import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
import IconRotate2 from '@tabler/icons-svelte-runes/icons/rotate-2';
import IconUserCircle from '@tabler/icons-svelte-runes/icons/user-circle';
import { cubicOut } from 'svelte/easing';
import { fade, scale, slide } from 'svelte/transition';
import { fileUrl } from '#lib/client/api.ts';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '#lib/components/ui/avatar/index.ts';
import { Button } from '#lib/components/ui/button/index.ts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '#lib/components/ui/dropdown-menu/index.ts';
import { Input } from '#lib/components/ui/input/index.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { cn } from '#lib/utils.ts';

type ProfileUser = Omit<UserModel['User'], 'created_at'>;

let { user, readonly = false }: { user: ProfileUser; readonly?: boolean } =
  $props();

type IslamicOrg = NonNullable<SessionUser['islamic_org']>;

interface ProfilePreview {
  username: string;
  islamic_org: IslamicOrg | null;
  bio: string;
  avatar_url?: string | null;
}

const ROLE_LABELS: Record<SessionUser['role'], string> = {
  developer: 'Developer',
  teacher: 'Guru',
  homeroom_teacher: 'Wali Kelas',
  leader: 'Ketua Kelas',
  vice_leader: 'Wakil Ketua',
  treasurer: 'Bendahara',
  secretary: 'Sekretaris',
  member: 'Siswa',
};

const ROLE_STYLES: Record<
  SessionUser['role'],
  { ring: string; badge: string }
> = {
  developer: {
    ring: 'ring-pastel-purple/75 dark:ring-pastel-purple/30',
    badge:
      'bg-pastel-purple/75 text-purple-950 dark:bg-pastel-purple/20 dark:text-purple-200',
  },
  teacher: {
    ring: 'ring-pastel-green/75 dark:ring-pastel-green/30',
    badge:
      'bg-pastel-green/75 text-emerald-950 dark:bg-pastel-green/20 dark:text-emerald-200',
  },
  homeroom_teacher: {
    ring: 'ring-pastel-green/75 dark:ring-pastel-green/30',
    badge:
      'bg-pastel-green/75 text-emerald-950 dark:bg-pastel-green/20 dark:text-emerald-200',
  },
  leader: {
    ring: 'ring-pastel-yellow/80 dark:ring-pastel-yellow/35',
    badge:
      'bg-pastel-yellow/80 text-brand-navy dark:bg-pastel-yellow/20 dark:text-amber-200',
  },
  vice_leader: {
    ring: 'ring-pastel-yellow/80 dark:ring-pastel-yellow/35',
    badge:
      'bg-pastel-yellow/80 text-brand-navy dark:bg-pastel-yellow/20 dark:text-amber-200',
  },
  treasurer: {
    ring: 'ring-pastel-pink/75 dark:ring-pastel-pink/30',
    badge:
      'bg-pastel-pink/75 text-pink-950 dark:bg-pastel-pink/20 dark:text-pink-200',
  },
  secretary: {
    ring: 'ring-pastel-pink/75 dark:ring-pastel-pink/30',
    badge:
      'bg-pastel-pink/75 text-pink-950 dark:bg-pastel-pink/20 dark:text-pink-200',
  },
  member: {
    ring: 'ring-pastel-blue/75 dark:ring-pastel-blue/35',
    badge:
      'bg-pastel-blue/75 text-brand-navy dark:bg-pastel-blue/25 dark:text-foreground',
  },
};

const ORG_LABELS: Record<IslamicOrg, string> = {
  nu: 'NU',
  mu: 'Muhammadiyah',
};

const ORG_OPTIONS: readonly { value: '' | IslamicOrg; label: string }[] = [
  { value: '', label: 'Tidak dipilih' },
  { value: 'nu', label: 'NU' },
  { value: 'mu', label: 'Muhammadiyah' },
];

const BIO_MAX = 300;
const storageKey = $derived(`profile-preview:${user.id}`);

let editing = $state(false);
let preview = $state<ProfilePreview | null>(null);
let draftUsername = $state('');
let draftOrg = $state<'' | IslamicOrg>('');
let draftBio = $state('');
let draftAvatar = $state<string | null>(null);
let fileInputEl = $state<HTMLInputElement | null>(null);

$effect(() => {
  if (readonly || typeof localStorage === 'undefined') {
    preview = null;
    return;
  }
  try {
    const raw = localStorage.getItem(storageKey);
    preview = raw ? (JSON.parse(raw) as ProfilePreview) : null;
  } catch {
    preview = null;
  }
});

const activeAvatarUrl = $derived(
  editing
    ? (draftAvatar ?? (user.avatar_url ? fileUrl(user.avatar_url) : undefined))
    : (preview?.avatar_url ??
        (user.avatar_url ? fileUrl(user.avatar_url) : undefined)),
);
const activeUsername = $derived(preview?.username || user.username);
const activeOrg = $derived(
  preview !== null ? preview.islamic_org : (user.islamic_org ?? null),
);
const activeBio = $derived(preview !== null ? preview.bio : (user.bio ?? ''));
const displayName = $derived(user.display_name?.trim() || activeUsername);
const initial = $derived(displayName.charAt(0).toUpperCase());
const roleStyle = $derived(ROLE_STYLES[user.role] ?? ROLE_STYLES.member);
const metaItems = $derived(
  [
    user.nis ? `NIS ${user.nis}` : null,
    activeOrg ? ORG_LABELS[activeOrg] : null,
    user.email,
  ].filter(Boolean),
);
const draftOrgLabel = $derived(
  draftOrg ? ORG_LABELS[draftOrg] : 'Tidak dipilih',
);

function startEdit() {
  draftUsername = activeUsername;
  draftOrg = activeOrg ?? '';
  draftBio = activeBio;
  draftAvatar = preview?.avatar_url ?? null;
  editing = true;
}

function handleAvatarSelect(e: Event) {
  const input = e.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      draftAvatar = reader.result;
    }
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function resetAvatar() {
  draftAvatar = null;
}

function cancelEdit() {
  editing = false;
}

function savePreview(e: SubmitEvent) {
  e.preventDefault();
  const next: ProfilePreview = {
    username: draftUsername.trim() || user.username,
    islamic_org: draftOrg === 'nu' || draftOrg === 'mu' ? draftOrg : null,
    bio: draftBio.trim().slice(0, BIO_MAX),
    avatar_url: draftAvatar,
  };
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors for large local preview images
    }
  }
  preview = next;
  editing = false;
}
</script>

<header class="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-start">
  <div class="relative w-fit shrink-0">
    <Avatar
      class={cn(
        'size-20 border-2 border-background ring-4 sm:size-22',
        roleStyle.ring,
      )}
    >
      <AvatarImage
        src={activeAvatarUrl}
        alt={displayName}
      />
      <AvatarFallback class="bg-pastel-blue font-display text-2xl font-semibold text-brand-navy sm:text-3xl">
        {#if initial}
          {initial}
        {:else}
          <IconUserCircle class="size-8" aria-hidden="true" />
        {/if}
      </AvatarFallback>
    </Avatar>

    {#if editing}
      <input
        bind:this={fileInputEl}
        type="file"
        accept="image/*"
        class="hidden"
        onchange={handleAvatarSelect}
      />
      <button
        type="button"
        transition:scale={{ duration: 180, start: 0.75, easing: cubicOut }}
        onclick={() => fileInputEl?.click()}
        aria-label="Ganti foto profil"
        class="absolute -right-1 -bottom-1 grid size-8 cursor-pointer place-items-center rounded-full border-2 border-background bg-brand-blue text-white shadow-sm transition-colors hover:bg-brand-blue/90"
      >
        <IconCamera class="size-5" aria-hidden="true" />
      </button>
    {/if}
  </div>

  <div class="min-w-0 flex-1 space-y-2.5">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="font-display truncate text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {displayName}
          </h1>
          <span class={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', roleStyle.badge)}>
            {ROLE_LABELS[user.role] ?? user.role}
          </span>
        </div>
        <p class="mt-0.5 text-sm font-semibold text-muted-foreground">
          @{activeUsername}
        </p>
      </div>

      {#if !readonly && !editing}
        <div transition:fade={{ duration: 150 }}>
          <Button
            variant="outline"
            size="sm"
            class="rounded-xl text-xs font-medium"
            onclick={startEdit}
          >
            <IconPencil class="size-4" aria-hidden="true" />
            Edit Profil
          </Button>
        </div>
      {/if}
    </div>

    <p class="text-xs font-medium text-muted-foreground">
      {metaItems.join(' · ')}
    </p>

    {#if editing}
      <form
        onsubmit={savePreview}
        transition:slide={{ duration: 240, easing: cubicOut }}
        class="space-y-3 pt-2 pb-1.5"
      >
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block space-y-1">
            <span class="text-xs font-medium text-foreground">Username</span>
            <Input
              type="text"
              bind:value={draftUsername}
              maxlength={255}
              required
              placeholder="username"
              class="rounded-xl text-sm"
            />
          </label>

          <div class="space-y-1">
            <span class="block text-xs font-medium text-foreground">Organisasi Islam</span>
            <DropdownMenu>
              <DropdownMenuTrigger
                class="flex h-9 w-full cursor-pointer items-center justify-between rounded-xl border border-input bg-background px-3 text-sm text-foreground transition-colors hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span>{draftOrgLabel}</span>
                <IconSelector class="size-5 text-muted-foreground" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent class="w-52 rounded-xl" align="start">
                <DropdownMenuRadioGroup bind:value={draftOrg}>
                  {#each ORG_OPTIONS as opt (opt.value)}
                    <DropdownMenuRadioItem value={opt.value} class="cursor-pointer rounded-lg">
                      {opt.label}
                    </DropdownMenuRadioItem>
                  {/each}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <label class="block space-y-1">
          <span class="text-xs font-medium text-foreground">Bio</span>
          <textarea
            bind:value={draftBio}
            maxlength={BIO_MAX}
            rows={3}
            placeholder="Tulis bio singkat tentang dirimu"
            class="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          ></textarea>
        </label>

        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex items-center gap-2">
            <span class="text-xs tabular-nums text-muted-foreground">
              Pratinjau lokal · {draftBio.length}/{BIO_MAX}
            </span>
            {#if draftAvatar}
              <button
                type="button"
                onclick={resetAvatar}
                class="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <IconRotate2 class="size-3.5" aria-hidden="true" />
                Reset foto
              </button>
            {/if}
          </div>
          <div class="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              class="flex-1 rounded-xl text-xs font-medium sm:flex-initial"
              onclick={cancelEdit}
            >
              Batal
            </Button>
            <Button
              type="submit"
              size="sm"
              class="flex-1 rounded-xl text-xs font-medium sm:flex-initial"
            >
              Simpan
            </Button>
          </div>
        </div>
      </form>
    {:else}
      <div in:fade={{ duration: 200, delay: 80 }}>
        {#if activeBio.trim()}
          <p class="pt-0.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
            {activeBio}
          </p>
        {:else}
          <p class="pt-0.5 text-sm text-muted-foreground">
            Belum ada bio
          </p>
        {/if}
      </div>
    {/if}
  </div>
</header>
