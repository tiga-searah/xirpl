<script lang="ts">
	import IconAlertTriangle from '@tabler/icons-svelte-runes/icons/alert-triangle';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconSnowflake from '@tabler/icons-svelte-runes/icons/snowflake';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { toastError } from '#lib/api/error-report.js';
	import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatWibTime } from '#lib/utils/format.js';
	import {
		formatShortClock,
		getCountdownLabel,
		getWibClockMinutes,
		parseTimeMinutes,
	} from './schedule-clock.js';
	import type { CheckinTodayData } from './types.js';

	let { onCheckedIn }: { onCheckedIn?: () => void } = $props();

	const auth = getAuthContext();
	const gamification = getGamificationContext();

	let data = $state.raw<CheckinTodayData | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let submitting = $state(false);
	let nowMinutes = $state(getWibClockMinutes());

	let mascotPose = $derived.by(() => {
		if (!data) return 'happy' as const;
		if (data.checkin) return 'cheer' as const;
		if (data.streakAlert.kind === 'lost') return 'cold' as const;
		if (!data.isOpen) return 'sleep' as const;
		return 'happy' as const;
	});

	let cutoffPassed = $derived.by(() => {
		if (!data) return false;
		const cutoff = parseTimeMinutes(data.lateAfter);
		return cutoff !== null && nowMinutes >= cutoff;
	});

	let openCountdown = $derived(
		data && !data.isOpen ? getCountdownLabel(data.opensAt, nowMinutes) : null,
	);
	let lateCountdown = $derived(
		data?.isOpen && !data.checkin
			? getCountdownLabel(data.lateAfter, nowMinutes)
			: null,
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.checkins.today.get();
			data = unwrapApi(response).data as CheckinTodayData;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Status absen belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function handleCheckin() {
		submitting = true;
		try {
			const response = await api.checkins.post();
			unwrapApi(response, (payload) => gamification.enqueue(payload));
			toast.success('Absen hari ini berhasil dicatat!');
			await Promise.all([load(), auth.load({ force: true })]);
			onCheckedIn?.();
		} catch (err) {
			toastError(err, 'Gagal melakukan absen. Coba lagi.');
		} finally {
			submitting = false;
		}
	}

	onMount(() => {
		void load();
		const timer = setInterval(() => {
			nowMinutes = getWibClockMinutes();
		}, 30_000);
		return () => clearInterval(timer);
	});
</script>

<Card.Root class="flex h-full flex-col justify-between gap-3 py-4">
	{#if loading}
		<Card.Header class="gap-2 px-5">
			<div class="flex items-start justify-between gap-4">
				<div class="flex flex-1 flex-col gap-1.5">
					<Skeleton class="h-4 w-24 rounded-full" />
					<Skeleton class="h-6 w-36 rounded-lg" />
					<Skeleton class="h-3.5 w-48 rounded-md" />
				</div>
				<Skeleton class="hidden size-16 shrink-0 rounded-2xl sm:block" />
			</div>
		</Card.Header>
		<Card.Footer class="px-5">
			<Skeleton class="h-9 w-full rounded-xl sm:w-40" />
		</Card.Footer>
	{:else if error || !data}
		<Card.Header class="gap-1.5 px-5">
			<Card.Title class="font-display text-lg font-semibold">
				Absen Hari Ini
			</Card.Title>
			<Card.Description>
				{error ?? 'Status absen belum bisa dimuat.'}
			</Card.Description>
		</Card.Header>
		<Card.Footer class="px-5">
			<Button variant="outline" size="sm" onclick={() => void load()}>
				Coba lagi
			</Button>
		</Card.Footer>
	{:else}
		<Card.Header class="gap-2 px-5">
			<div class="flex items-center justify-between gap-4">
				<div class="flex min-w-0 flex-1 flex-col gap-1">
					<div class="flex flex-wrap items-center gap-2">
						{#if data.checkin}
							<span
								class={cn(
									'inline-flex items-center gap-1 text-xs font-semibold',
									data.checkin.isLate
										? 'text-amber-700 dark:text-amber-400'
										: 'text-emerald-700 dark:text-emerald-400',
								)}
							>
								<IconCheck class="size-3.5" stroke={2.5} />
								{data.checkin.isLate ? 'Terlambat' : 'Tepat waktu'}
							</span>
						{:else if data.mode === 'early_wake' || !data.isOpen}
							<span class="text-muted-foreground text-xs font-medium">
								{data.mode === 'early_wake' ? 'Bangun Pagi' : 'Belum dibuka'}
							</span>
						{/if}
						{#if data.isHoliday && data.holidayName}
							<span class="text-muted-foreground text-xs">
								· {data.holidayName}
							</span>
						{/if}
					</div>

					<Card.Title class="font-display text-xl font-semibold">
						{data.label}
					</Card.Title>

					<Card.Description class="text-xs tabular-nums">
						{#if data.checkin}
							Dicatat {formatWibTime(data.checkin.checkedInAt)}
						{:else if !data.isOpen}
							Dibuka pukul
							{formatShortClock(data.opensAt)} WIB{#if openCountdown}
								· {openCountdown}
							{/if}
						{:else if cutoffPassed}
							Batas tepat waktu {formatShortClock(data.lateAfter)} WIB sudah
							lewat
						{:else}
							Batas tepat waktu
							{formatShortClock(data.lateAfter)} WIB{#if lateCountdown}
								· {lateCountdown}
							{/if}
						{/if}
					</Card.Description>
				</div>

				<XiRplMascot
					pose={mascotPose}
					size={64}
					class="hidden shrink-0 sm:block"
				/>
			</div>

			{#if data.streakAlert.kind === 'frozen'}
				<Alert.Root>
					<IconSnowflake stroke={2} />
					<Alert.Title>Streak Freeze terpakai</Alert.Title>
					<Alert.Description>
						{data.streakAlert.freezesUsed} freeze menyelamatkan streak
						{data.streakAlert.previousStreak} harimu ({data.streakAlert
							.freezesRemaining === 0
							? 'freeze habis'
							: `sisa ${data.streakAlert.freezesRemaining}`})
					</Alert.Description>
				</Alert.Root>
			{:else if data.streakAlert.kind === 'lost'}
				<Alert.Root variant="destructive">
					<IconAlertTriangle stroke={2} />
					<Alert.Title>
						{data.streakAlert.previousStreak > 0
							? `Streak ${data.streakAlert.previousStreak} hari terputus`
							: 'Streak terputus'}
					</Alert.Title>
					<Alert.Description>
						Catat kehadiran hari ini untuk mulai membangun streak baru
					</Alert.Description>
				</Alert.Root>
			{/if}
		</Card.Header>

		<Card.Footer
			class="flex flex-wrap items-center justify-between gap-3 px-5 pt-3 pb-4"
		>
			{#if data.checkin}
				<div class="flex w-full flex-wrap items-center gap-x-4 gap-y-1 text-xs">
					<span
						class="inline-flex items-center gap-1.5 font-semibold text-xp-ink tabular-nums"
					>
						<XpIcon class="size-4" />
						+{data.checkin.xpEarned} XP
					</span>
					<span
						class="inline-flex items-center gap-1.5 font-medium text-muted-foreground"
					>
						{#if (auth.user?.streakCount ?? 0) <= 0}
							<StreakIcon state="dead" class="size-4" />
							Belum ada streak
						{:else if data.streakAlert.kind === 'frozen'}
							<StreakIcon state="active" class="size-4" />
							Streak menyala (freeze terpakai)
						{:else}
							<StreakIcon state="active" class="size-4" />
							Streak aman hari ini
						{/if}
					</span>
				</div>
			{:else if data.isOpen}
				<Button
					variant={cutoffPassed ? 'warning' : 'success'}
					size="default"
					class="w-full min-w-28 px-6 sm:w-auto"
					disabled={submitting}
					onclick={() => void handleCheckin()}
				>
					{#if submitting}
						<Spinner data-icon="inline-start" />
						Menyimpan...
					{:else}
						Hadir
					{/if}
				</Button>
			{:else}
				<Button
					variant="outline"
					size="default"
					disabled
					class="w-full sm:w-auto"
				>
					<IconClock data-icon="inline-start" stroke={2} />
					Belum dibuka ({formatShortClock(data.opensAt)} WIB)
				</Button>
			{/if}
		</Card.Footer>
	{/if}
</Card.Root>
