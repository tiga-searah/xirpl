<script lang="ts">
	import IconLogout from '@tabler/icons-svelte-runes/icons/logout';
	import IconMoon from '@tabler/icons-svelte-runes/icons/moon';
	import IconSettings from '@tabler/icons-svelte-runes/icons/settings';
	import IconSun from '@tabler/icons-svelte-runes/icons/sun';
	import { mergeProps } from 'bits-ui';
	import { mode } from 'mode-watcher';
	import { api } from '#lib/api/client.js';
	import { unwrapApi } from '#lib/api/envelope.js';
	import StreakIcon, {
		type StreakIconState,
	} from '#lib/components/shared/StreakIcon.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import {
		SidebarTrigger,
		useSidebar,
	} from '#lib/components/ui/sidebar/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import type { CheckinTodayData } from '#lib/features/home/types.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { toggleThemeWithReveal } from '#lib/utils/theme.js';
	import { goto } from '$app/navigation';
	import NotificationBell from './NotificationBell.svelte';

	const auth = getAuthContext();
	const sidebar = useSidebar();
	let hideDesktopBrand = $derived(!sidebar.isMobile && sidebar.open);
	let themeItemRef = $state<HTMLElement | null>(null);
	let checkinToday = $state.raw<CheckinTodayData | null>(null);

	$effect(() => {
		if (!auth.user) {
			checkinToday = null;
			return;
		}
		let alive = true;
		api.checkins.today
			.get()
			.then((res) => {
				if (alive) checkinToday = unwrapApi(res).data as CheckinTodayData;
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
	class="bg-background border-border fixed inset-x-0 top-0 z-30 h-16 border-b-2 md:sticky md:top-0"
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
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<a
								{...props}
								href="/journals"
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
				<DropdownMenu.Root>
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
						class="w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl p-0"
					>
						<DropdownMenu.Item
							class="cursor-pointer gap-3 rounded-none px-4 py-3.5"
							onclick={() =>
								void goto(
									auth.user
										? `/u/${encodeURIComponent(auth.user.username)}`
										: '/u/me',
								)}
						>
							<UserAvatar
								name={auth.user.displayName}
								src={auth.user.avatarUrl}
								color={auth.user.profileColor}
								size="sm"
							/>
							<div class="min-w-0 flex-1">
								<p class="truncate font-semibold text-foreground">
									{auth.user.displayName}
								</p>
								<p class="text-muted-foreground truncate text-xs">
									@{auth.user.username}
								</p>
							</div>
						</DropdownMenu.Item>
						<DropdownMenu.Separator class="m-0" />
						<DropdownMenu.Item
							bind:ref={themeItemRef}
							class="h-10 cursor-pointer justify-center rounded-none font-medium"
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
						<DropdownMenu.Separator class="m-0" />
						<DropdownMenu.Item
							class="h-10 cursor-pointer justify-center rounded-none font-medium"
							onclick={() => void goto('/settings')}
						>
							<IconSettings stroke={2} />
							Pengaturan
						</DropdownMenu.Item>
						<DropdownMenu.Separator class="m-0" />
						<DropdownMenu.Item
							variant="destructive"
							class="min-h-11 cursor-pointer justify-center rounded-none font-medium"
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
