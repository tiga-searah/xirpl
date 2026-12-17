<script lang="ts">
import type { AuthModel } from '@be/modules/auth/model';
import { page } from '$app/state';
import api from '#lib/client/api.ts';
import { Switch } from '#lib/components/ui/switch/index.ts';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#lib/components/ui/tooltip/index.ts';

type SessionUser = AuthModel['meResponse']['data'];

let {
  user: propUser = undefined,
  embedded = false,
}: {
  user?: SessionUser | null;
  embedded?: boolean;
} = $props();

const activeUser = $derived(
  propUser !== undefined
    ? propUser
    : ((page.data as { user?: SessionUser | null } | undefined)?.user ?? null),
);

let attempt = $state(0);
let supported = $state(true);
let permission = $state<NotificationPermission>('default');
let settings = $state<{ enabled: boolean; publicKey: string | null } | null>(
  null,
);
let pending = $state(true);
let error = $state<string | null>(null);
let registration: ServiceWorkerRegistration | null = null;
let working = false;

function apiError(status: number) {
  if (status === 401)
    return new Error('Sesi berakhir. Muat ulang lalu masuk kembali.');
  if (status === 503)
    return new Error('Pengingat belum tersedia. Coba lagi nanti.');
  if (status === 409)
    return new Error(
      'Langganan masih terhubung ke akun lain. Coba aktifkan kembali.',
    );
  return new Error(
    'Gagal menyimpan pengingat. Periksa koneksi lalu coba lagi.',
  );
}

$effect(() => {
  const userId = activeUser?.id;
  void attempt;
  if (!userId || typeof window === 'undefined') return;

  registration = null;
  settings = null;

  if (
    !window.isSecureContext ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    supported = false;
    pending = false;
    return;
  }

  let cancelled = false;
  supported = true;
  pending = true;
  error = null;
  permission = Notification.permission;

  (async () => {
    await navigator.serviceWorker.register('/sw.js');
    const worker = await navigator.serviceWorker.ready;
    const subscription = await worker.pushManager.getSubscription();
    const result = await api.notifications.subscriptions.get({
      query: subscription ? { endpoint: subscription.endpoint } : {},
    });
    if (result.error) throw apiError(result.error.status);
    if (!result.data?.success)
      throw new Error('Gagal memuat status pengingat. Coba lagi.');
    if (!cancelled) {
      registration = worker;
      settings = result.data.data;
    }
  })()
    .catch((cause: unknown) => {
      if (!cancelled) {
        error =
          cause instanceof Error
            ? cause.message
            : 'Gagal memuat pengingat. Coba lagi.';
      }
    })
    .finally(() => {
      if (!cancelled) pending = false;
    });

  return () => {
    cancelled = true;
  };
});

async function toggle() {
  const userId = activeUser?.id;
  const worker = registration;
  if (!userId || !worker || !settings || working) return;
  const enable = !settings.enabled;
  working = true;
  pending = true;
  error = null;

  try {
    if (enable) {
      if (!settings.publicKey)
        throw new Error('Pengingat belum tersedia. Coba lagi nanti.');
      const nextPermission =
        Notification.permission === 'default'
          ? await Notification.requestPermission()
          : Notification.permission;
      permission = nextPermission;
      if (nextPermission !== 'granted') {
        throw new Error(
          nextPermission === 'denied'
            ? 'Izin notifikasi diblokir. Ubah izin situs di pengaturan browser.'
            : 'Izin notifikasi belum diberikan. Aktifkan kembali untuk mencoba.',
        );
      }
    }

    const session = await api.me.get();
    if (session.error) throw apiError(session.error.status);
    if (session.data?.data.id !== userId) {
      throw new Error(
        'Akun berubah. Muat ulang halaman sebelum mengubah pengingat.',
      );
    }

    let subscription = await worker.pushManager.getSubscription();
    if (enable) {
      const key = settings.publicKey!;
      const decoded = atob(key.replace(/-/g, '+').replace(/_/g, '/'));
      const applicationServerKey = Uint8Array.from(decoded, (char) =>
        char.charCodeAt(0),
      );
      const subscribe = () =>
        worker.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });
      const save = (value: PushSubscription) => {
        const keys = value.toJSON().keys;
        if (!keys?.p256dh || !keys.auth)
          throw new Error('Kunci langganan tidak tersedia. Coba lagi.');
        return api.notifications.subscriptions.post({
          endpoint: value.endpoint,
          keys: { p256dh: keys.p256dh, auth: keys.auth },
          enabled: false,
        });
      };

      if (!subscription) subscription = await subscribe();
      let result = await save(subscription);
      if (result.error?.status === 409) {
        if (!(await subscription.unsubscribe())) {
          throw new Error(
            'Gagal melepas langganan akun sebelumnya. Coba lagi.',
          );
        }
        subscription = await subscribe();
        result = await save(subscription);
      }
      if (result.error) throw apiError(result.error.status);
      if (!result.data?.success)
        throw new Error('Gagal mendaftarkan pengingat. Coba lagi.');
    }

    if (!subscription) {
      throw new Error(
        'Langganan browser berubah. Muat ulang halaman lalu coba lagi.',
      );
    }
    const result = await api.notifications.subscriptions.patch({
      endpoint: subscription.endpoint,
      enabled: enable,
    });
    if (result.error) throw apiError(result.error.status);
    if (!result.data?.success)
      throw new Error('Gagal menyimpan pengingat. Coba lagi.');
    settings = { ...settings, enabled: enable };
  } catch (cause) {
    error =
      cause instanceof Error
        ? cause.message
        : 'Gagal menyimpan pengingat. Coba lagi.';
  } finally {
    working = false;
    pending = false;
  }
}
</script>

{#if activeUser}
  {#if embedded}
    <div class="p-4 text-sm" aria-label="Pengingat check-in">
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0 flex-1 flex flex-wrap items-center gap-2">
          <label
            for="habit-reminder"
            class="cursor-pointer text-sm font-bold text-foreground"
          >
            Ingatkan check-in untuk weekday pukul 06.45 WIB
          </label>
          <Tooltip>
            <TooltipTrigger>
              {#snippet child({ props })}
                <button
                  {...props}
                  type="button"
                  class="cursor-help rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-800 outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-amber-300"
                >
                  Beta
                </button>
              {/snippet}
            </TooltipTrigger>
            <TooltipContent>
              Fitur ini masih dalam tahap uji coba
            </TooltipContent>
          </Tooltip>
        </div>
        <Switch
          id="habit-reminder"
          bind:checked={
            () => settings?.enabled ?? false,
            () => {
              void toggle();
            }
          }
          disabled={pending ||
            !supported ||
            !settings ||
            (!settings.enabled &&
              (!settings.publicKey || permission === 'denied'))}
          aria-describedby="habit-reminder-description habit-reminder-status"
          aria-busy={pending}
        />
      </div>

      {#if error}
        <p role="alert" class="mt-3 text-rose-700 dark:text-rose-300">
          {error}
        </p>
      {/if}
      {#if error && !settings && !pending}
        <button
          type="button"
          onclick={() => (attempt += 1)}
          class="mt-3 cursor-pointer rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
        >
          Coba lagi
        </button>
      {/if}
    </div>
  {:else}
    <section
      aria-label="Pengingat check-in"
      class="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8"
    >
      <div class="rounded-xl border border-border bg-card p-4 text-sm">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0 flex-1 flex flex-wrap items-center gap-2">
            <label
              for="habit-reminder"
              class="cursor-pointer font-semibold text-foreground"
            >
              Ingatkan check-in untuk weekday pukul 06.45 WIB
            </label>
            <Tooltip>
              <TooltipTrigger>
                {#snippet child({ props })}
                  <button
                    {...props}
                    type="button"
                    class="cursor-help rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-800 outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-amber-300"
                  >
                    Beta
                  </button>
                {/snippet}
              </TooltipTrigger>
              <TooltipContent>
                Fitur ini masih dalam tahap uji coba
              </TooltipContent>
            </Tooltip>
          </div>
          <Switch
            id="habit-reminder"
            bind:checked={
              () => settings?.enabled ?? false,
              () => {
                void toggle();
              }
            }
            disabled={pending ||
              !supported ||
              !settings ||
              (!settings.enabled &&
                (!settings.publicKey || permission === 'denied'))}
            aria-describedby="habit-reminder-description habit-reminder-status"
            aria-busy={pending}
          />
        </div>

        {#if error}
          <p role="alert" class="mt-3 text-rose-700 dark:text-rose-300">
            {error}
          </p>
        {/if}
        {#if error && !settings && !pending}
          <button
            type="button"
            onclick={() => (attempt += 1)}
            class="mt-3 cursor-pointer rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
          >
            Coba lagi
          </button>
        {/if}
      </div>
    </section>
  {/if}
{/if}
