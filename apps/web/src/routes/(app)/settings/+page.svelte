<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconDeviceMobile from '@tabler/icons-svelte-runes/icons/device-mobile';
	import IconDeviceMobileFilled from '@tabler/icons-svelte-runes/icons/device-mobile-filled';
	import IconMail from '@tabler/icons-svelte-runes/icons/mail';
	import IconMailFilled from '@tabler/icons-svelte-runes/icons/mail-filled';
	import IconUserEdit from '@tabler/icons-svelte-runes/icons/user-edit';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		type DayTheme,
		type DayThemeMode,
		getDayThemeLabel,
		getDayThemeMode,
		resolveDayTheme,
		setDayThemeMode,
	} from '#lib/utils/day-theme.js';

	const THEME_OPTIONS: {
		mode: DayThemeMode;
		label: string;
		swatchClass: string;
	}[] = [
		{
			mode: 'dynamic',
			label: 'Dinamis',
			swatchClass:
				'bg-[conic-gradient(from_180deg,#2563eb_0deg_120deg,#16a34a_120deg_240deg,#eab308_240deg_360deg)]',
		},
		{
			mode: 'blue',
			label: 'Biru',
			swatchClass: 'bg-sky-500',
		},
		{
			mode: 'green',
			label: 'Hijau',
			swatchClass: 'bg-emerald-500',
		},
		{
			mode: 'yellow',
			label: 'Kuning',
			swatchClass: 'bg-amber-400',
		},
	];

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

	let dayThemeMode = $state<DayThemeMode>('dynamic');
	let activeDayTheme = $state<DayTheme>('blue');
	let activeDayThemeLabel = $state('Biru (Default)');

	function syncThemeState() {
		const mode = getDayThemeMode();
		dayThemeMode = mode;
		activeDayTheme = resolveDayTheme(new Date(), mode);
		activeDayThemeLabel = getDayThemeLabel(new Date(), mode);
	}

	function selectDayThemeMode(mode: DayThemeMode) {
		setDayThemeMode(mode);
		syncThemeState();
	}

	function themeBadgeVariant(theme: DayTheme) {
		if (theme === 'green') return 'success' as const;
		if (theme === 'yellow') return 'warning' as const;
		return 'secondary' as const;
	}

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.users.me.settings.get();
			settings = unwrapApi(response).data;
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
			const response = await api.users.me.settings.patch({ [key]: value });
			settings = unwrapApi(response).data;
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
		syncThemeState();
		window.addEventListener('day-theme-change', syncThemeState);
		window.addEventListener('storage', syncThemeState);
		void load();
		return () => {
			window.removeEventListener('day-theme-change', syncThemeState);
			window.removeEventListener('storage', syncThemeState);
		};
	});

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
</script>

<svelte:head>
	<title>Pengaturan | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Settings"
		title="Pengaturan Akun"
		desc="Preferensi notifikasi push dan email; kotak masuk aplikasi tetap aktif"
	>
		<XiRplMascot
			pose="cool"
			tool="gear"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	<a
		href="/settings/profile"
		class="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
	>
		<div class="flex min-w-0 items-center gap-3.5">
			<span
				class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink"
			>
				<IconUserEdit class="size-5" aria-hidden="true" />
			</span>
			<div class="min-w-0">
				<p class="font-display text-base font-semibold text-foreground">
					Edit Profil
				</p>
				<p class="truncate text-xs text-muted-foreground">
					Foto, banner, bio, warna aksen, bingkai, gelar, dan visibilitas.
				</p>
			</div>
		</div>
		<IconChevronRight
			class="size-4 shrink-0 text-muted-foreground"
			aria-hidden="true"
		/>
	</a>

	<div class="grid gap-6 lg:grid-cols-12 lg:items-start">
		<section class="lg:col-span-5">
			<header class="pt-1 pb-4">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<h2
						class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
					>
						Tema Harian
					</h2>
					<Badge variant={themeBadgeVariant(activeDayTheme)}>
						{activeDayThemeLabel}
					</Badge>
				</div>
				<p class="mt-1 text-sm text-muted-foreground">
					Sesuaikan warna aksen aplikasi secara otomatis berdasarkan hari.
				</p>
			</header>
			<div class="border-t border-border pt-4">
				<fieldset aria-label="Pilih tema harian" class="grid grid-cols-4 gap-3">
					{#each THEME_OPTIONS as option (option.mode)}
						{const active = $derived(dayThemeMode === option.mode)}
						<button
							type="button"
							aria-pressed={active}
							onclick={() => selectDayThemeMode(option.mode)}
							class={cn(
								'flex flex-col items-center gap-2 rounded-xl px-2 py-2.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
								active
									? 'bg-muted/70 text-foreground'
									: 'text-muted-foreground hover:bg-muted/40 hover:text-foreground',
							)}
						>
							<span
								class={cn(
									'size-9 rounded-full border transition-shadow',
									option.swatchClass,
									active
										? 'border-foreground ring-2 ring-ring ring-offset-2 ring-offset-background'
										: 'border-border/60',
								)}
								aria-hidden="true"
							></span>
							<span class="text-xs font-medium">{option.label}</span>
						</button>
					{/each}
				</fieldset>
				<p class="mt-3 text-xs text-muted-foreground">
					Mode Dinamis mengikuti hari: Selasa hijau, Jumat &amp; 25 Nov kuning,
					hari lain biru. Disimpan di perangkat ini.
				</p>
			</div>
		</section>

		{#if error}
			<Alert.Root variant="destructive" class="lg:col-span-7">
				<Alert.Description
					class="flex flex-wrap items-center justify-between gap-2"
				>
					<span>{error}</span>
					<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
				</Alert.Description>
			</Alert.Root>
		{:else if loading && !settings}
			<Skeleton class="h-64 w-full rounded-2xl lg:col-span-7" />
		{:else if settings}
			<section class="lg:col-span-7">
				<header class="pt-1 pb-4">
					<h2
						class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
					>
						Notifikasi
					</h2>
					<p class="mt-1 text-sm text-muted-foreground">
						Notifikasi dalam aplikasi (ikon lonceng) tetap tersimpan meskipun
						saluran eksternal dimatikan.
					</p>
				</header>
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
			</section>
		{/if}
	</div>
</div>
