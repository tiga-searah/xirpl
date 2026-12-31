<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { unwrapApi } from '#lib/api/envelope.js';
	import StreakIcon, {
		type StreakIconState,
	} from '#lib/components/shared/StreakIcon.svelte';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import type { CheckinTodayData } from '#lib/features/home/types.js';
	import { toWibDateString } from '#lib/features/journals/journal-dates.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const auth = getAuthContext();
	let checkinToday = $state.raw<CheckinTodayData | null>(null);

	let canCheckin = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'checkins.create'),
	);

	function maybeNotifyDailyStreak(data: CheckinTodayData) {
		const userId = auth.user?.id;
		if (!userId || typeof localStorage === 'undefined') return;
		const todayWib = toWibDateString();
		const storageKey = `streak-toast_${userId}`;
		const alert = data.streakAlert;
		const kind =
			alert.kind === 'frozen' || alert.kind === 'lost'
				? alert.kind
				: !data.checkin
					? 'unchecked'
					: null;
		if (!kind) return;
		const stamp = `${todayWib}_${kind}`;
		try {
			if (localStorage.getItem(storageKey) === stamp) return;
			localStorage.setItem(storageKey, stamp);
		} catch {
			return;
		}
		const onHome = page.url.pathname === '/';
		const action =
			!data.checkin && !onHome
				? { label: 'Ke Beranda', onClick: () => void goto('/') }
				: undefined;
		if (kind === 'frozen' && alert.kind === 'frozen') {
			const usedText =
				alert.freezesUsed > 0
					? `${alert.freezesUsed} freeze dipakai`
					: 'Freeze aktif';
			const remainText =
				alert.freezesRemaining === 0
					? 'Freeze kamu sudah habis! Jangan sampai telat atau terlewat.'
					: `Sisa ${alert.freezesRemaining} freeze.`;
			toast.info('Streak kamu sedang beku', {
				description: `${usedText} untuk menyelamatkan streak ${alert.previousStreak} harimu. ${remainText}`,
				duration: 6000,
				action,
			});
		} else if (kind === 'lost' && alert.kind === 'lost') {
			const lostText =
				alert.previousStreak > 0
					? `Streak ${alert.previousStreak} hari berakhir.`
					: 'Streak kamu berakhir.';
			toast.warning('Streak kamu terputus', {
				description: `${lostText} Check-in hari ini untuk mulai lagi.`,
				duration: 6000,
				action,
			});
		} else if (kind === 'unchecked') {
			toast.info('Kamu belum check-in hari ini', {
				description: 'Catat kehadiranmu di Beranda agar streak tetap aman.',
				duration: 5000,
				action,
			});
		}
	}

	$effect(() => {
		if (!auth.user || !canCheckin) {
			checkinToday = null;
			return;
		}
		let alive = true;
		api.checkins.today
			.get()
			.then((res) => {
				if (!alive) return;
				const data = unwrapApi(res).data as CheckinTodayData;
				checkinToday = data;
				if (
					data.streakAlert.kind === 'lost' &&
					(auth.user?.streakCount ?? 0) > 0
				) {
					void auth.load({ force: true });
				}
				maybeNotifyDailyStreak(data);
			})
			.catch(() => {});
		return () => {
			alive = false;
		};
	});

	let streakState = $derived.by<StreakIconState>(() => {
		const count = auth.user?.streakCount ?? 0;
		const alertKind = checkinToday?.streakAlert.kind;
		if (alertKind === 'lost' || count <= 0) return 'dead';
		if (checkinToday?.checkin) return 'active';
		if (alertKind === 'frozen') return 'frozen';
		return 'off';
	});

	let streakTooltip = $derived.by(() => {
		const count = auth.user?.streakCount ?? 0;
		const alert = checkinToday?.streakAlert;
		if (alert?.kind === 'lost' || count <= 0) {
			return alert?.kind === 'lost'
				? `Streak ${alert.previousStreak} hari terputus`
				: 'Belum ada streak';
		}
		if (checkinToday?.checkin) return `Streak ${count} hari`;
		if (alert?.kind === 'frozen') {
			return `Streak ${count} hari (beku · sisa ${alert.freezesRemaining} freeze)`;
		}
		return `Streak ${count} hari (belum check-in hari ini)`;
	});
</script>

{#if auth.user && canCheckin}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<a
					{...props}
					href="/journals/habit"
					aria-label={`Streak ${auth.user?.streakCount} hari`}
					class={cn(
						'group/streak elevation-2 relative flex h-10 items-center gap-1.5 overflow-hidden rounded-full px-3 text-sm font-semibold tabular-nums [--duo-depth:3px] sm:px-3.5',
						streakState === 'active'
							? 'border-[#ffc93c] bg-[#ffe8a3] text-[#0a2540] [--ledge-color:#e0a800] dark:bg-amber-400/20 dark:text-amber-200'
							: streakState === 'frozen'
								? 'border-sky-300 bg-sky-50 text-sky-700 [--ledge-color:#38bdf8] dark:border-sky-400/40 dark:bg-sky-500/15 dark:text-sky-200'
								: 'border-muted-foreground/30 bg-muted-foreground/15 text-muted-foreground [--ledge-color:color-mix(in_srgb,var(--muted-foreground)_35%,transparent)]',
					)}
				>
					<StreakIcon state={streakState} class="size-5.5" />
					<span class="relative text-sm tabular-nums">
						{auth.user?.streakCount}
					</span>
				</a>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>{streakTooltip}</Tooltip.Content>
	</Tooltip.Root>
{/if}
