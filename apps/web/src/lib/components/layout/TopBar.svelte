<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
	import IconLogout from '@tabler/icons-svelte-runes/icons/logout';
	import IconMoon from '@tabler/icons-svelte-runes/icons/moon';
	import IconSettings from '@tabler/icons-svelte-runes/icons/settings';
	import IconSun from '@tabler/icons-svelte-runes/icons/sun';
	import IconUser from '@tabler/icons-svelte-runes/icons/user';
	import IconUserPlus from '@tabler/icons-svelte-runes/icons/user-plus';
	import { mergeProps } from 'bits-ui';
	import { mode } from 'mode-watcher';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import StreakIcon, {
		type StreakIconState,
	} from '#lib/components/shared/StreakIcon.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import {
		SidebarTrigger,
		useSidebar,
	} from '#lib/components/ui/sidebar/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import type { CheckinTodayData } from '#lib/features/home/types.js';
	import { toWibDateString } from '#lib/features/journals/journal-dates.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { can } from '#lib/utils/permissions.js';
	import { toggleThemeWithReveal } from '#lib/utils/theme.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import NotificationBell from './NotificationBell.svelte';

	type SavedAccountItem = Treaty.Data<
		typeof api.auth.accounts.get
	>['data'][number];

	const auth = getAuthContext();
	const sidebar = useSidebar();
	let hideDesktopBrand = $derived(!sidebar.isMobile && sidebar.open);
	let themeItemRef = $state<HTMLElement | null>(null);
	let checkinToday = $state.raw<CheckinTodayData | null>(null);
	let savedAccounts = $state<SavedAccountItem[]>([]);
	let accountsExpanded = $state(false);
	let switchingSessionId = $state<string | null>(null);
	let loggingOutAll = $state(false);
	let logoutAllOpen = $state(false);
	let otherAccounts = $derived(
		savedAccounts.filter((account) => !account.isCurrent),
	);

	async function handleLogoutAll() {
		if (loggingOutAll) return;
		loggingOutAll = true;
		try {
			const targets = savedAccounts.map((account) => account.sessionId);
			if (targets.length > 0) {
				await Promise.allSettled(
					targets.map((sessionId) => api.auth.accounts({ sessionId }).delete()),
				);
			} else {
				await api.auth.logout.post();
			}
		} finally {
			savedAccounts = [];
			accountsExpanded = false;
			logoutAllOpen = false;
			loggingOutAll = false;
			auth.clear();
			await goto('/login');
		}
	}

	async function loadSavedAccounts() {
		try {
			const res = await api.auth.accounts.get();
			savedAccounts = unwrapApi(res).data;
		} catch {
			// Ignore transient errors while opening the menu.
		}
	}

	async function handleSwitchAccount(sessionId: string) {
		if (switchingSessionId) return;
		switchingSessionId = sessionId;
		try {
			unwrapApi(await api.auth.accounts.switch.post({ sessionId }));
			window.location.assign(`${page.url.pathname}${page.url.search}`);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal beralih akun.',
			);
			await loadSavedAccounts();
		} finally {
			switchingSessionId = null;
		}
	}

	async function handleRemoveAccount(event: Event, sessionId: string) {
		event.stopPropagation();
		event.preventDefault();
		try {
			const res = unwrapApi(await api.auth.accounts({ sessionId }).delete());
			savedAccounts = savedAccounts.filter(
				(account) => account.sessionId !== sessionId,
			);
			if (res.data.wasCurrent) {
				auth.clear();
				await goto('/login');
			}
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus akun.',
			);
		}
	}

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

	let canCheckin = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'checkins.create'),
	);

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
		if (alertKind === 'frozen') return 'frozen';
		if (alertKind === 'lost' || count <= 0) return 'dead';
		return 'active';
	});

	let streakTooltip = $derived.by(() => {
		const count = auth.user?.streakCount ?? 0;
		const alert = checkinToday?.streakAlert;
		if (alert?.kind === 'frozen') {
			return `Streak ${count} hari (beku · sisa ${alert.freezesRemaining} freeze)`;
		}
		if (alert?.kind === 'lost') {
			return `Streak ${alert.previousStreak} hari terputus`;
		}
		return count > 0 ? `Streak ${count} hari` : 'Belum ada streak';
	});

	async function handleLogout() {
		try {
			await api.auth.logout.post();
		} finally {
			auth.clear();
			await goto('/login');
		}
	}

	function handleThemeSelect(event: Event) {
		event.preventDefault();
		const rect = themeItemRef?.getBoundingClientRect();
		const syntheticEvent = new MouseEvent('click', {
			clientX: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
			clientY: rect ? rect.top + rect.height / 2 : 0,
		});
		toggleThemeWithReveal(syntheticEvent);
	}
</script>

<header
	class="bg-background border-border fixed inset-x-0 top-0 z-30 h-16 border-b-2 md:sticky md:top-0 print:hidden"
	style="view-transition-name: navbar;"
>
	<div
		class="mx-auto flex h-full w-full max-w-360 items-center justify-between gap-2 px-4 sm:px-6 lg:px-8"
	>
		<div
			class={cn(
				'flex items-center gap-1 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
				hideDesktopBrand
					? 'md:pointer-events-none md:-translate-y-5 md:opacity-0'
					: 'translate-y-0 opacity-100',
			)}
		>
			<SidebarTrigger class="hidden size-10 rounded-2xl md:inline-flex" />
			<a
				href="/"
				class="flex items-center gap-2 rounded-2xl px-1 py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<img
					src="/favicon.ico"
					alt=""
					width="32"
					height="32"
					class="size-8 shrink-0 rounded-lg transition-transform duration-200 ease-(--ease-spring) hover:scale-105 hover:rotate-6"
				>
				<span
					class="font-display text-lg font-semibold whitespace-nowrap text-foreground sm:text-xl"
				>
					XI RPL
				</span>
			</a>
		</div>

		<div class="flex items-center gap-2">
			{#if auth.user}
				{#if canCheckin}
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

				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Badge
								{...props}
								variant="outline"
								class="group/xp elevation-2 hidden h-10 cursor-default px-3 text-sm tabular-nums [--duo-depth:3px] sm:inline-flex"
							>
								<XpIcon class="size-5" />
								{auth.user?.xp}
							</Badge>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Total XP</Tooltip.Content>
				</Tooltip.Root>
			{:else if auth.loading}
				<Skeleton class="h-10 w-16 rounded-full" />
				<Skeleton class="hidden h-10 w-18 rounded-full sm:block" />
			{/if}

			<NotificationBell />

			{#if auth.user}
				<DropdownMenu.Root
					onOpenChange={(open) => {
						if (open) {
							void loadSavedAccounts();
						} else {
							accountsExpanded = false;
						}
					}}
				>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props: tooltipProps })}
								<DropdownMenu.Trigger>
									{#snippet child({ props: menuProps })}
										<button
											type="button"
											{...mergeProps(tooltipProps, menuProps)}
											class="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
											aria-label="Profil"
										>
											<UserAvatar
												name={auth.user?.displayName ?? ''}
												src={auth.user?.avatarUrl ?? null}
												color={auth.user?.profileColor ?? null}
												size="sm"
												class="size-9"
											/>
										</button>
									{/snippet}
								</DropdownMenu.Trigger>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Menu akun</Tooltip.Content>
					</Tooltip.Root>
					<DropdownMenu.Content
						align="end"
						portalProps={{ disabled: true }}
						onOpenAutoFocus={(event) => event.preventDefault()}
						class="w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl p-0"
					>
						<button
							type="button"
							class="bg-muted/30 hover:bg-muted/60 focus-visible:bg-muted/60 flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left outline-none transition-colors"
							aria-expanded={accountsExpanded}
							onclick={() => (accountsExpanded = !accountsExpanded)}
						>
							<UserAvatar
								name={auth.user.displayName}
								src={auth.user.avatarUrl}
								color={auth.user.profileColor}
								size="sm"
							/>
							<div class="min-w-0 flex-1">
								<p class="truncate text-base font-semibold text-foreground">
									{auth.user.displayName}
								</p>
								<p class="text-muted-foreground truncate text-sm">
									@{auth.user.username}
								</p>
							</div>
							<IconChevronDown
								class={cn(
									'text-muted-foreground size-4 shrink-0 transition-transform duration-200',
									accountsExpanded && 'rotate-180',
								)}
								stroke={2}
							/>
						</button>

						<div
							aria-hidden={!accountsExpanded}
							inert={!accountsExpanded}
							class={cn(
								'grid transition-[grid-template-rows,opacity] duration-300 ease-(--ease-out-expo)',
								accountsExpanded
									? 'grid-rows-[1fr] opacity-100'
									: 'grid-rows-[0fr] opacity-0',
							)}
						>
							<div class="overflow-hidden">
								<div class="py-1">
									{#each otherAccounts as account (account.sessionId)}
										<div class="hover:bg-muted/60 flex items-center gap-1 px-2">
											<DropdownMenu.Item
												class="min-w-0 flex-1 cursor-pointer justify-start gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-transparent"
												disabled={switchingSessionId === account.sessionId}
												onclick={() =>
													void handleSwitchAccount(account.sessionId)}
											>
												<UserAvatar
													name={account.user.displayName}
													src={account.user.avatarUrl}
													size="sm"
												/>
												<div class="min-w-0 flex-1">
													<p
														class="truncate text-sm font-semibold text-foreground"
													>
														{account.user.displayName}
													</p>
													<p class="text-muted-foreground truncate text-xs">
														@{account.user.username} · {account.user.role}
													</p>
												</div>
											</DropdownMenu.Item>
											<button
												type="button"
												class="text-muted-foreground hover:text-destructive flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors"
												aria-label={`Keluar dari ${account.user.displayName}`}
												onclick={(event) =>
													void handleRemoveAccount(event, account.sessionId)}
											>
												<IconLogout class="size-3.5" stroke={2} />
											</button>
										</div>
									{/each}
									<DropdownMenu.Item
										class="h-10 cursor-pointer justify-start gap-2.5 rounded-none px-4 text-left text-sm font-medium"
										onclick={() =>
											void goto(
												`/login?addAccount=1&next=${encodeURIComponent(`${page.url.pathname}${page.url.search}`)}`,
											)}
									>
										<IconUserPlus class="size-4" stroke={2} />
										Tambah akun
									</DropdownMenu.Item>
									<DropdownMenu.Item
										variant="destructive"
										class="h-10 cursor-pointer justify-start gap-2.5 rounded-none px-4 text-left text-sm font-medium"
										disabled={loggingOutAll}
										onclick={() => (logoutAllOpen = true)}
									>
										<IconLogout class="size-4" stroke={2} />
										Keluar semua akun
									</DropdownMenu.Item>
								</div>
							</div>
						</div>

						<DropdownMenu.Separator class="m-0" />
						<DropdownMenu.Item
							class="h-11 cursor-pointer justify-start gap-2.5 rounded-none px-4 text-left text-sm font-medium"
							onclick={() =>
								void goto(
									auth.user
										? `/u/${encodeURIComponent(auth.user.username)}`
										: '/u/me',
								)}
						>
							<IconUser stroke={2} />
							Profil
						</DropdownMenu.Item>
						<DropdownMenu.Item
							bind:ref={themeItemRef}
							class="h-11 cursor-pointer justify-start gap-2.5 rounded-none px-4 text-left text-sm font-medium"
							onSelect={handleThemeSelect}
						>
							{#if mode.current === 'dark'}
								<IconSun stroke={2} />
								Mode Terang
							{:else}
								<IconMoon stroke={2} />
								Mode Gelap
							{/if}
						</DropdownMenu.Item>
						<DropdownMenu.Item
							class="h-11 cursor-pointer justify-start gap-2.5 rounded-none px-4 text-left text-sm font-medium"
							onclick={() => void goto('/settings')}
						>
							<IconSettings stroke={2} />
							Pengaturan
						</DropdownMenu.Item>
						<DropdownMenu.Separator class="m-0" />
						<DropdownMenu.Item
							variant="destructive"
							class="min-h-11 cursor-pointer justify-start gap-2.5 rounded-none px-4 text-left text-sm font-medium"
							onclick={() => void handleLogout()}
						>
							<IconLogout stroke={2} />
							Keluar
						</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			{:else}
				<Skeleton class="size-9 shrink-0 rounded-full" />
			{/if}
		</div>
	</div>
</header>

<AlertDialog.Root
	open={logoutAllOpen}
	onOpenChange={(next) => {
		if (!next && !loggingOutAll) logoutAllOpen = false;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Keluar dari semua akun?</AlertDialog.Title>
			<AlertDialog.Description>
				Semua sesi akun yang tersimpan di perangkat ini akan dicabut. Kamu perlu
				masuk kembali untuk mengaksesnya.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={loggingOutAll}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={loggingOutAll}
				onclick={handleLogoutAll}
			>
				Keluar semua
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
