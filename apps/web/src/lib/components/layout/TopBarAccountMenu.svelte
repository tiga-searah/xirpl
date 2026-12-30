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
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { toggleThemeWithReveal } from '#lib/utils/theme.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	type SavedAccountItem = Treaty.Data<
		typeof api.auth.accounts.get
	>['data'][number];

	const auth = getAuthContext();
	let themeItemRef = $state<HTMLElement | null>(null);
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
			toast.success('Kamu telah keluar dari semua akun.');
			await goto('/', { invalidateAll: true });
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
				toast.success('Kamu telah keluar dari akun.');
				await goto('/', { invalidateAll: true });
			}
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus akun.',
			);
		}
	}

	async function handleLogout() {
		let accounts = savedAccounts;
		if (accounts.length === 0) {
			try {
				const res = await api.auth.accounts.get();
				accounts = unwrapApi(res).data;
				savedAccounts = accounts;
			} catch {
				// Fall back to regular logout if accounts list cannot be fetched.
			}
		}

		const nextAccount = accounts.find((account) => !account.isCurrent);
		try {
			await api.auth.logout.post();
		} catch {
			// Continue switching or clearing local state even if revoke fails.
		}

		if (nextAccount) {
			try {
				unwrapApi(
					await api.auth.accounts.switch.post({
						sessionId: nextAccount.sessionId,
					}),
				);
				window.location.assign(`${page.url.pathname}${page.url.search}`);
				return;
			} catch {
				// If switching fails, fall through to guest landing.
			}
		}

		auth.clear();
		toast.success('Kamu telah keluar dari akun.');
		await goto('/', { invalidateAll: true });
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
									onclick={() => void handleSwitchAccount(account.sessionId)}
								>
									<UserAvatar
										name={account.user.displayName}
										src={account.user.avatarUrl}
										size="sm"
									/>
									<div class="min-w-0 flex-1">
										<p class="truncate text-sm font-semibold text-foreground">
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
					Semua sesi akun yang tersimpan di perangkat ini akan dicabut. Kamu
					perlu masuk kembali untuk mengaksesnya.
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
{:else}
	<Skeleton class="size-9 shrink-0 rounded-full" />
{/if}
