<script lang="ts">
	import IconFlame from '@tabler/icons-svelte-runes/icons/flame';
	import IconFlameFilled from '@tabler/icons-svelte-runes/icons/flame-filled';
	import IconLogout from '@tabler/icons-svelte-runes/icons/logout';
	import IconMoon from '@tabler/icons-svelte-runes/icons/moon';
	import IconSparkles from '@tabler/icons-svelte-runes/icons/sparkles';
	import IconSun from '@tabler/icons-svelte-runes/icons/sun';
	import IconUser from '@tabler/icons-svelte-runes/icons/user';
	import { mergeProps } from 'bits-ui';
	import { mode } from 'mode-watcher';
	import { api } from '#lib/api/client.js';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import {
		SidebarTrigger,
		useSidebar,
	} from '#lib/components/ui/sidebar/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { toggleThemeWithReveal } from '#lib/utils/theme.js';
	import { goto } from '$app/navigation';
	import NotificationBell from './NotificationBell.svelte';

	const auth = getAuthContext();
	const sidebar = useSidebar();
	let hideDesktopBrand = $derived(!sidebar.isMobile && sidebar.open);

	async function handleLogout() {
		try {
			await api.auth.logout.post();
		} finally {
			auth.clear();
			await goto('/login');
		}
	}
</script>

<header
	class="bg-card/95 border-border sticky top-0 z-30 h-15 border-b-2 backdrop-blur"
>
	<div
		class="mx-auto grid h-full w-full max-w-360 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 md:flex md:justify-between"
	>
		<div
			class={cn(
				'flex items-center justify-self-start gap-2 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
				hideDesktopBrand
					? 'md:pointer-events-none md:-translate-y-5 md:opacity-0'
					: 'translate-y-0 opacity-100',
			)}
		>
			<SidebarTrigger />
			<a
				href="/"
				class="flex items-center gap-2 rounded-xl px-1 py-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<img
					src="/favicon.ico"
					alt=""
					width="30"
					height="30"
					class="size-7.5 shrink-0 rounded-lg"
				>
				<span
					class="font-display text-lg font-bold whitespace-nowrap text-foreground"
				>
					XI RPL
				</span>
			</a>
		</div>

		<div class="flex items-center justify-center gap-1.5 md:hidden">
			{#if auth.user}
				<Badge variant="warning" class="h-8 px-2.5 tabular-nums">
					{#if auth.user.streakCount > 0}
						<IconFlameFilled />
					{:else}
						<IconFlame stroke={2.25} />
					{/if}
					{auth.user.streakCount}
				</Badge>
				<Badge variant="outline" class="h-8 px-2.5 tabular-nums">
					<IconSparkles class="text-xp-ink" stroke={2.25} />
					{auth.user.xp}
				</Badge>
			{:else if auth.loading}
				<Skeleton class="h-8 w-12 rounded-full" />
				<Skeleton class="h-8 w-14 rounded-full" />
			{/if}
		</div>

		<div class="flex items-center justify-self-end gap-2">
			<div class="hidden items-center gap-2 md:flex">
				{#if auth.user}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Badge {...props} variant="warning" class="h-8">
									{#if auth.user && auth.user.streakCount > 0}
										<IconFlameFilled />
									{:else}
										<IconFlame stroke={2.25} />
									{/if}
									{auth.user?.streakCount}
								</Badge>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Streak saat ini</Tooltip.Content>
					</Tooltip.Root>

					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Badge {...props} variant="outline" class="h-8">
									<IconSparkles class="text-xp-ink" stroke={2.25} />
									{auth.user?.xp}
								</Badge>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Total XP</Tooltip.Content>
					</Tooltip.Root>
				{:else if auth.loading}
					<Skeleton class="h-8 w-14 rounded-full" />
					<Skeleton class="h-8 w-16 rounded-full" />
				{/if}

				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="outline"
								size="icon-sm"
								aria-label="Ganti tema warna"
								onclick={(event: MouseEvent) => toggleThemeWithReveal(event)}
							>
								{#if mode.current === 'dark'}
									<IconSun stroke={2} />
								{:else}
									<IconMoon stroke={2} />
								{/if}
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>
						{mode.current === 'dark' ? 'Mode terang' : 'Mode gelap'}
					</Tooltip.Content>
				</Tooltip.Root>
			</div>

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
											class="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
											aria-label="Menu akun"
										>
											<UserAvatar
												name={auth.user?.displayName ?? ''}
												src={auth.user?.avatarUrl ?? null}
												color={auth.user?.profileColor ?? null}
												size="sm"
											/>
										</button>
									{/snippet}
								</DropdownMenu.Trigger>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Menu akun</Tooltip.Content>
					</Tooltip.Root>
					<DropdownMenu.Content align="end" class="w-52">
						<DropdownMenu.Group>
							<DropdownMenu.Label class="flex flex-col gap-0.5">
								<span class="truncate text-sm font-semibold text-foreground">
									{auth.user.displayName}
								</span>
								<span class="text-muted-foreground truncate text-xs">
									@{auth.user.username}
								</span>
							</DropdownMenu.Label>
						</DropdownMenu.Group>
						<DropdownMenu.Separator />
						<DropdownMenu.Group>
							<DropdownMenu.Item onclick={() => void goto('/profile')}>
								<IconUser stroke={2} />
								Profil
							</DropdownMenu.Item>
						</DropdownMenu.Group>
						<DropdownMenu.Separator />
						<DropdownMenu.Group>
							<DropdownMenu.Item
								variant="destructive"
								onclick={() => void handleLogout()}
							>
								<IconLogout stroke={2} />
								Keluar
							</DropdownMenu.Item>
						</DropdownMenu.Group>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			{:else}
				<Skeleton class="size-8.5 shrink-0 rounded-full" />
			{/if}
		</div>
	</div>
</header>
