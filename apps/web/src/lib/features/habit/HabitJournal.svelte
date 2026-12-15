<script lang="ts">
import ClockIcon from '@lucide/svelte/icons/clock';
import LockIcon from '@lucide/svelte/icons/lock';
import TriangleAlertIcon from '@lucide/svelte/icons/triangle-alert';
import XIcon from '@lucide/svelte/icons/x';
import { getEditableJournalDates } from '@xirpl/shared';
import { slide } from 'svelte/transition';
import api, { API_URL } from '#lib/client/api.ts';
import HabitScoreNotice from '#lib/components/shared/HabitScoreNotice.svelte';
import { isAdminRole } from '#lib/constants/habit-admin.ts';
import {
  attendanceWindow,
  type Check,
  type CheckinRecap,
  checkinAt,
  checkinType,
  emptyJournal,
  fmtDate,
  fmtMonth,
  type Journal,
  type JournalRecap,
  level,
  levelsByDay,
  moduleStatus,
  PROOF_FIELDS,
  parseDate,
  type StreakData,
  setHolidays,
  streakForCheckStatus,
  toJournalBody,
} from '#lib/constants/habit-data.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import HabitCalendar from './HabitCalendar.svelte';
import HabitJournalSkeleton from './HabitJournalSkeleton.svelte';
import HabitStats from './HabitStats.svelte';
import JournalFields from './JournalFields.svelte';
import type { UploadProgress } from './types.ts';

const MAX_PHOTO = 5 * 1024 * 1024;
const SAVE_DELAY = 500;
const HABIT_ADMIN_NOTICE_KEY = 'dismissed_habit_admin_notice';

let { user }: { user: SessionUser } = $props();

let data = $state<Journal>(emptyJournal());
let currentData: Journal = emptyJournal();
let check = $state<Check | null>(null);
let recap = $state<JournalRecap | null>(null);
let streak = $state<StreakData | null>(null);
let streakChecks = $state<Check[]>([]);
let month = $state(new Date());
let error = $state<string | null>(null);
let busy = $state(false);
let uploading = $state<UploadProgress | null>(null);
let version = $state(0);
let now = $state(new Date());
let journalLoading = $state(true);
let holidaysLoading = $state(true);
let holidaysVersion = $state(0);
let showAdminNotice = $state(false);
let reduce = $state(false);

const today = new Date();
const todayStr = fmtDate(today);
const defaultDate = (() => {
  const allowed = getEditableJournalDates(new Date());
  return allowed.length > 1 ? allowed[1]! : allowed[0]!;
})();

const date = $derived(
  fmtDate(
    parseDate(page.url.searchParams.get('date')) ??
      parseDate(defaultDate) ??
      today,
  ),
);
const selected = $derived(parseDate(date) ?? today);
const allowedDates = $derived.by(() => {
  void holidaysVersion;
  return getEditableJournalDates(now);
});
const editable = $derived(allowedDates.includes(date));
const isGraceYesterday = $derived(editable && date !== todayStr);

// Upload proof to S3 and return its filename; the server compresses.
// XHR, not fetch: only XHR reports upload.onprogress for the percentage.
function uploadPhoto(file: File, onProgress: (sent: number) => void) {
  if (!file.type.startsWith('image/'))
    return Promise.reject(new Error('File harus berupa gambar.'));
  if (file.size > MAX_PHOTO)
    return Promise.reject(new Error('Ukuran foto maksimal 5MB.'));

  return new Promise<string>((resolve, reject) => {
    const fail = () => reject(new Error('Gagal mengunggah foto. Coba lagi.'));
    const form = new FormData();
    form.append('file', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_URL}/s3/upload`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded);
    xhr.onload = () => {
      // Token expired mid-upload: retry through the eden client, which refreshes.
      if (xhr.status === 401) {
        api.s3.upload
          .post({ file })
          .then(({ data: resData }) => {
            const name = resData?.data?.filename;
            if (name) resolve(name);
            else fail();
          })
          .catch(fail);
        return;
      }
      try {
        const name = JSON.parse(xhr.responseText)?.data?.filename;
        if (xhr.status === 201 && name) resolve(name);
        else fail();
      } catch {
        fail();
      }
    };
    xhr.onerror = fail;
    xhr.send(form);
  });
}

// Delete proofs the journal no longer references, so files don't pile up in S3.
function dropProofs(prev: Journal, next: Journal) {
  for (const field of PROOF_FIELDS) {
    const gone = prev[field];
    if (gone && gone !== next[field]) {
      api
        .s3({ filename: gone })
        .delete()
        .catch(() => {});
    }
  }
}

$effect(() => {
  if (typeof window === 'undefined') return;
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const isDismissed = localStorage.getItem(HABIT_ADMIN_NOTICE_KEY) === 'true';
    if (!isDismissed) {
      showAdminNotice = true;
    }
  } catch {
    showAdminNotice = true;
  }
});

function dismissAdminNotice() {
  showAdminNotice = false;
  try {
    localStorage.setItem(HABIT_ADMIN_NOTICE_KEY, 'true');
  } catch {
    // ignore
  }
}

// Public holidays turn weekdays into Bangun Pagi too; fetch this and last
// year so the streak window (current + previous month) is covered.
$effect(() => {
  const y = new Date().getFullYear();
  Promise.all([
    api.calendar.holidays.get({ query: { year: String(y) } }),
    api.calendar.holidays.get({ query: { year: String(y - 1) } }),
  ])
    .then(([cur, prev]) => {
      setHolidays(
        [...(cur.data?.data ?? []), ...(prev.data?.data ?? [])].map(
          (h) => h.date,
        ),
      );
      holidaysVersion += 1;
    })
    .catch(() => {})
    .finally(() => {
      holidaysLoading = false;
    });
});

// Journal and check-in for the selected date; a 404 from the server means an empty day.
$effect(() => {
  const targetDate = date;
  let alive = true;
  journalLoading = true;
  error = null;
  Promise.all([
    api.journals({ date: targetDate }).get(),
    api.checkins({ date: targetDate }).get(),
  ])
    .then(([j, c]) => {
      if (!alive) return;
      const loaded = j.data?.data ?? emptyJournal();
      currentData = loaded;
      data = loaded;
      check = c.data?.data ?? null;
    })
    .catch(() => {
      if (alive) error = 'Gagal memuat catatan. Periksa koneksi kamu.';
    })
    .finally(() => {
      if (alive) journalLoading = false;
    });
  return () => {
    alive = false;
  };
});

$effect(() => {
  const d = parseDate(date);
  if (!d) return;
  if (
    d.getMonth() !== month.getMonth() ||
    d.getFullYear() !== month.getFullYear()
  ) {
    month = new Date(d.getFullYear(), d.getMonth(), 1);
  }
});

// Monthly recap and streak; `version` bumps on each successful save to stay fresh.
$effect(() => {
  const targetMonth = month;
  void version;
  let alive = true;
  const todayMonth = fmtMonth(today);
  const previousMonth = fmtMonth(
    new Date(today.getFullYear(), today.getMonth() - 1, 1),
  );
  Promise.all([
    api.journals.recap.get({ query: { month: fmtMonth(targetMonth) } }),
    api.checkins.streak.get(),
    api.checkins.recap.get({ query: { month: todayMonth } }),
    api.checkins.recap.get({ query: { month: previousMonth } }),
  ])
    .then(([r, s, currentChecks, previousChecks]) => {
      if (!alive) return;
      recap = r.data?.data ?? null;
      streak = s.data?.data ?? null;
      streakChecks = [
        ...((previousChecks.data?.data as CheckinRecap | undefined)?.recap ??
          []),
        ...((currentChecks.data?.data as CheckinRecap | undefined)?.recap ??
          []),
      ];
    })
    .catch(() => {});
  return () => {
    alive = false;
  };
});

const levels = $derived.by(() => {
  const map = levelsByDay(recap?.scores ?? []);
  if (
    selected.getMonth() === month.getMonth() &&
    selected.getFullYear() === month.getFullYear()
  ) {
    map.set(selected.getDate(), level(data, check));
  }
  return map;
});

function setDate(d: Date) {
  void goto(`${page.url.pathname}?date=${fmtDate(d)}`, {
    replace: true,
    reset: false,
  });
}

const gate = $derived.by(() => {
  void holidaysVersion;
  return attendanceWindow(now);
});
const checkedAt = $derived(checkinAt(check));
const waitingForOpen = $derived(editable && !checkedAt && gate === 'closed');

$effect(() => {
  if (!waitingForOpen) return;
  const timer = setInterval(() => {
    now = new Date();
  }, 30_000);
  return () => clearInterval(timer);
});

let saveTimer: ReturnType<typeof setTimeout> | undefined;
$effect(() => {
  return () => {
    clearTimeout(saveTimer);
  };
});

// Update state, then send the whole day's journal — debounced so typing
// doesn't fire a request per keystroke.
function update(fn: (prev: Journal) => Journal) {
  const targetDate = date;
  const prev = currentData;
  const next = fn(prev);
  currentData = next;
  data = next;
  dropProofs(prev, next);

  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    api.journals
      .put(toJournalBody(next, targetDate))
      .then(({ error: failed }) => {
        error = failed ? 'Gagal menyimpan ke server. Coba lagi.' : null;
        if (!failed) version += 1;
      })
      .catch(() => {
        error = 'Gagal menyimpan ke server. Coba lagi.';
      });
  }, SAVE_DELAY);
}

async function pickPhoto(
  file: File | undefined,
  field: string,
  apply: (prev: Journal, filename: string) => Journal,
) {
  if (!file) return;
  busy = true;
  uploading = { field, sent: 0, total: file.size };
  try {
    const filename = await uploadPhoto(file, (sent) => {
      uploading = { field, sent, total: file.size };
    });
    update((prev) => apply(prev, filename));
  } catch (e) {
    error = (e as Error).message;
  } finally {
    busy = false;
    uploading = null;
  }
}

// Check in today via the check-in endpoint, not through the journal.
async function checkIn() {
  const clicked = new Date();
  if (attendanceWindow(clicked) === 'closed') {
    now = clicked;
    error = 'Absensi baru dibuka pukul 06:00.';
    return;
  }

  const type = checkinType(clicked);
  busy = true;
  const { error: failed } = await api.checkins['check-in'].post({ type });
  busy = false;
  if (failed) {
    error = 'Gagal mencatat kehadiran. Coba lagi.';
    return;
  }

  error = null;
  check = {
    date,
    is_checked: true,
    type,
    checked_in_at: clicked,
    checked_out_at: null,
  };
  version += 1;
}

const status = $derived(moduleStatus(data, check));
const visibleStreak = $derived.by(() => {
  void holidaysVersion;
  return streakForCheckStatus(streak, streakChecks, today);
});
</script>

{#if journalLoading || holidaysLoading}
  <HabitJournalSkeleton />
{:else}
  <div class="bg-background min-h-screen transition-colors duration-300">
    <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header class="habit-header-enter mb-10">
        <h1 class="font-display text-3xl font-bold tracking-tight text-foreground md:text-4xl dark:text-white">
          Jurnal Kebiasaan
        </h1>
        <p class="mt-1.5 text-base text-muted-foreground">
          {selected.toLocaleDateString('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
          {!editable ? ' · hanya bisa dibaca' : ''}
        </p>

        <HabitScoreNotice />

        {#if isAdminRole(user?.role) && showAdminNotice}
          <div
            transition:slide={{ duration: reduce ? 0 : 250 }}
            class="mt-4 overflow-hidden"
          >
            <aside
              aria-label="Pemberitahuan Dashboard Admin"
              class="inline-flex w-full sm:w-auto items-center justify-between gap-3 rounded-xl border border-brand-blue/40 bg-pastel-blue/30 px-3.5 py-2 text-sm text-foreground shadow-xs"
            >
              <p class="leading-snug">
                <span class="font-semibold text-brand-navy dark:text-foreground">
                  Mencari dashboard admin?
                </span>{' '}
                <span class="text-slate-600 dark:text-slate-300">
                  Sekarang admin memiliki halaman webnya tersendiri.{' '}
                </span>
                <a
                  href="/admin/habit"
                  class="font-bold text-brand-blue underline underline-offset-4 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Klik untuk mengakses
                </a>
              </p>

              <button
                type="button"
                onclick={dismissAdminNotice}
                aria-label="Tutup pemberitahuan"
                class="cursor-pointer ml-1 -mr-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-black/5 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <XIcon class="size-3.5" />
              </button>
            </aside>
          </div>
        {/if}
      </header>

      <div class="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[1fr_360px]">
        <div>
          {#if error}
            <p
              role="alert"
              class="mb-6 flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <TriangleAlertIcon class="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          {/if}

          {#if !editable}
            <p class="mb-6 flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
              <LockIcon class="size-4 shrink-0" />
              Catatan tanggal ini terkunci.
              <button
                type="button"
                onclick={() => setDate(today)}
                class="ml-auto cursor-pointer font-semibold underline underline-offset-2"
              >
                Ke hari ini
              </button>
            </p>
          {/if}

          {#if isGraceYesterday}
            <p class="mb-6 flex items-center gap-2 rounded-xl border border-sky-300/80 bg-pastel-blue/40 px-4 py-3 text-sm font-medium text-sky-800 dark:border-sky-500/30 dark:bg-sky-950/40 dark:text-sky-200">
              <ClockIcon class="size-4 shrink-0 text-sky-600 dark:text-sky-400" />
              Masa tenggang aktif: kamu masih bisa mengisi catatan kemarin
              hingga pukul 03:00 WIB.
              <button
                type="button"
                onclick={() => setDate(today)}
                class="ml-auto cursor-pointer font-semibold underline underline-offset-2"
              >
                Ke hari ini
              </button>
            </p>
          {/if}

          <JournalFields
            {data}
            {editable}
            {busy}
            {uploading}
            {reduce}
            {selected}
            {now}
            {check}
            {status}
            {update}
            {pickPhoto}
            {checkIn}
          />
        </div>

        <aside class="space-y-8 lg:sticky lg:top-20 lg:self-start">
          <HabitCalendar
            {selected}
            {month}
            {levels}
            onSelect={setDate}
            onMonthChange={(m) => (month = m)}
          />
          <HabitStats
            {month}
            {recap}
            streak={visibleStreak}
            onMonthChange={(m) => (month = m)}
          />
        </aside>
      </div>
    </div>
  </div>
{/if}

<style>
@keyframes habit-header-in {
  from {
    opacity: 0;
    transform: translateY(-16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.habit-header-enter {
  animation: habit-header-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
}
</style>
