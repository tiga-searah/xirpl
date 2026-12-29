<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconDeviceMobile from '@tabler/icons-svelte-runes/icons/device-mobile';
	import IconDeviceMobileFilled from '@tabler/icons-svelte-runes/icons/device-mobile-filled';
	import IconMail from '@tabler/icons-svelte-runes/icons/mail';
	import IconMailFilled from '@tabler/icons-svelte-runes/icons/mail-filled';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';

	type UserSettings = Treaty.Data<typeof api.users.me.settings.get>['data'];
	type SettingKey = Exclude<keyof UserSettings, 'userId' | 'updatedAt'>;

	interface NotificationRow {
		id: string;
		label: string;
		desc: string;
		hint: string;
		pushKey?: SettingKey;
		emailKey?: SettingKey;
	}

	const NOTIFICATION_ROWS: NotificationRow[] = [
		{
			id: 'checkin',
			label: 'Pengingat Check-in',
			desc: 'Ingatkan sebelum batas waktu check-in pagi berakhir.',
			hint: 'Notifikasi push dikirim ke perangkat yang terdaftar sebelum jam check-in pagi ditutup agar absen tidak terlewat.',
			pushKey: 'pushCheckinReminder',
		},
		{
			id: 'journal',
			label: 'Pengingat Jurnal',
			desc: 'Ingatkan mengisi jurnal kebiasaan sebelum pergantian hari.',
			hint: 'Membantu menjaga streak harian dengan pengingat push jika jurnal kebiasaan hari ini belum diisi.',
			pushKey: 'pushJournalReminder',
		},
		{
			id: 'announcements',
			label: 'Pengumuman',
			desc: 'Terima pemberitahuan saat ada pengumuman baru.',
			hint: 'Pilih saluran push ke perangkat, email ke akun, atau keduanya untuk pengumuman dari guru atau pengurus kelas.',
			pushKey: 'pushAnnouncements',
			emailKey: 'emailAnnouncements',
		},
		{
			id: 'awards',
			label: 'Penghargaan & Lencana',
			desc: 'Notifikasi saat kamu meraih badge atau peringkat baru.',
			hint: 'Memberi tahu secara langsung saat kamu membuka pencapaian, lencana, atau naik peringkat di papan skor.',
			pushKey: 'pushAwards',
		},
	];

	let settings = $state<UserSettings | null>(null);
	let loading = $state(true);
	let savingKey = $state<string | null>(null);
	let error = $state<string | null>(null);

	async function load() {
		loading = true;
		error = null;
		try {
			settings = unwrapApi(await api.users.me.settings.get()).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Pengaturan belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function updateSetting(key: SettingKey, value: boolean) {
		if (!settings) return;
		savingKey = key;
		try {
			settings = unwrapApi(
				await api.users.me.settings.patch({ [key]: value }),
			).data;
			toast.success('Preferensi notifikasi disimpan.');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menyimpan pengaturan.',
			);
		} finally {
			savingKey = null;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<section class="lg:col-span-7">
	<header class="pt-1 pb-4">
		<h2
			class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
		>
			Notifikasi
		</h2>
		<p class="mt-1 text-sm text-muted-foreground">
			Notifikasi dalam aplikasi (ikon lonceng) tetap tersimpan meskipun saluran
			eksternal dimatikan.
		</p>
	</header>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && !settings}
		<div class="divide-y divide-border/70 border-t border-border">
			{#each [0, 1, 2, 3] as i (i)}
				<div class="flex items-center justify-between gap-4 py-4">
					<div class="space-y-1.5">
						<Skeleton class="h-4 w-36" />
						<Skeleton class="h-3 w-64" />
					</div>
					<Skeleton class="size-9 rounded-lg" />
				</div>
			{/each}
		</div>
	{:else if settings}
		<div class="divide-y divide-border/70 border-t border-border">
			{#each NOTIFICATION_ROWS as row (row.id)}
				<div class="flex items-center justify-between gap-4 py-4">
					<div class="min-w-0">
						<div class="flex items-center gap-1.5">
							<span class="text-sm font-semibold text-foreground">
								{row.label}
							</span>
							<InfoHint label={row.label} text={row.hint} />
						</div>
						<p class="mt-0.5 text-xs text-muted-foreground">{row.desc}</p>
					</div>
					<div class="flex shrink-0 items-center gap-2">
						{#if row.pushKey}
							{const pushKey = $derived(row.pushKey)}
							{const active = $derived(settings[pushKey])}
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<Button
											{...props}
											variant="outline"
											size="icon-sm"
											aria-pressed={active}
											aria-label={`${row.label} push`}
											disabled={savingKey === pushKey}
											onclick={() => updateSetting(pushKey, !active)}
											class={cn(
												'size-9',
												active
													? 'border-brand bg-brand-soft/60 text-brand hover:bg-brand-soft/80 hover:text-brand [--ledge-color:color-mix(in_srgb,var(--brand)_55%,var(--ledge))]'
													: 'text-muted-foreground hover:text-foreground',
											)}
										>
											{#if active}
												<IconDeviceMobileFilled class="size-4.5" />
											{:else}
												<IconDeviceMobile class="size-4.5" stroke={2} />
											{/if}
										</Button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content>
									Push {active ? 'aktif' : 'nonaktif'}
								</Tooltip.Content>
							</Tooltip.Root>
						{/if}
						{#if row.emailKey}
							{const emailKey = $derived(row.emailKey)}
							{const active = $derived(settings[emailKey])}
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<Button
											{...props}
											variant="outline"
											size="icon-sm"
											aria-pressed={active}
											aria-label={`${row.label} email`}
											disabled={savingKey === emailKey}
											onclick={() => updateSetting(emailKey, !active)}
											class={cn(
												'size-9',
												active
													? 'border-brand bg-brand-soft/60 text-brand hover:bg-brand-soft/80 hover:text-brand [--ledge-color:color-mix(in_srgb,var(--brand)_55%,var(--ledge))]'
													: 'text-muted-foreground hover:text-foreground',
											)}
										>
											{#if active}
												<IconMailFilled class="size-4.5" />
											{:else}
												<IconMail class="size-4.5" stroke={2} />
											{/if}
										</Button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content>
									Email {active ? 'aktif' : 'nonaktif'}
								</Tooltip.Content>
							</Tooltip.Root>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</section>
