<script lang="ts">
	import IconAlertTriangle from '@tabler/icons-svelte-runes/icons/alert-triangle';
	import IconShieldLock from '@tabler/icons-svelte-runes/icons/shield-lock';
	import type { PermissionScope } from '@xirpl/shared/permissions';
	import { onMount } from 'svelte';
	import AppSidebar from '#lib/components/layout/AppSidebar.svelte';
	import CommandPalette from '#lib/components/layout/CommandPalette.svelte';
	import GuestTopBar from '#lib/components/layout/GuestTopBar.svelte';
	import MobileBottomNav from '#lib/components/layout/MobileBottomNav.svelte';
	import MoreSheet from '#lib/components/layout/MoreSheet.svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { getNotificationsContext } from '#lib/stores/notifications.svelte.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { resolveDayTheme } from '#lib/utils/day-theme.js';
	import { sanitizeNextPath } from '#lib/utils/format.js';
	import { canAny } from '#lib/utils/permissions.js';
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	const PUBLIC_PREFIXES = [
		'/albums',
		'/members',
		'/schedules',
		'/privacy',
		'/terms',
	];

	function isPublicPath(pathname: string) {
		if (pathname === '/') return true;
		return PUBLIC_PREFIXES.some(
			(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
		);
	}

	const ROUTE_PERMISSIONS: { prefix: string; scopes: PermissionScope[] }[] = [
		{ prefix: '/settings/permissions', scopes: ['users.permissions.update'] },
		{ prefix: '/settings/holidays', scopes: ['holidays.view'] },
		{ prefix: '/journals/habit/summary', scopes: ['journals.class.summary'] },
		{ prefix: '/journals/habit', scopes: ['journals.submit'] },
		{ prefix: '/works/new', scopes: ['works.create'] },
	];

	let { children, data }: LayoutProps = $props();

	const auth = getAuthContext();
	const gamification = getGamificationContext();
	const notifications = getNotificationsContext();
	const ui = getUiContext();
	let isHome = $derived(page.url.pathname === '/');
	let isProfile = $derived(page.url.pathname.startsWith('/u/'));
	let isPublicRoute = $derived(isPublicPath(page.url.pathname));
	let isGuestView = $derived(
		!auth.user &&
			isPublicRoute &&
			!(auth.loading && (data.hasSession || auth.hasSessionHint)),
	);
	let routeRule = $derived(
		ROUTE_PERMISSIONS.find(
			(rule) =>
				page.url.pathname === rule.prefix ||
				page.url.pathname.startsWith(`${rule.prefix}/`),
		) ?? null,
	);
	let routeBlocked = $derived(
		Boolean(
			routeRule &&
				!auth.loading &&
				auth.user &&
				!canAny(
					auth.user.role,
					auth.user.effectivePermissions,
					routeRule.scopes,
				),
		),
	);

	async function bootstrap() {
		ui.setDayTheme(resolveDayTheme());
		const user = await auth.load({
			redirectOnUnauth: !isPublicPath(page.url.pathname),
		});
		if (user) {
			void gamification.loadUnseen();
			void notifications.refresh();
		}
	}

	const scrollPositions = new Map<string, number>();
	let cancelScrollRestore: (() => void) | null = null;

	beforeNavigate(({ from }) => {
		cancelScrollRestore?.();
		cancelScrollRestore = null;
		if (from?.url) {
			scrollPositions.set(
				`${from.url.pathname}${from.url.search}`,
				window.scrollY,
			);
		}
	});

	afterNavigate(({ to, type }) => {
		if (
			to?.url &&
			!auth.loading &&
			!auth.user &&
			!isPublicPath(to.url.pathname)
		) {
			const nextPath = sanitizeNextPath(`${to.url.pathname}${to.url.search}`);
			void goto(`/login?next=${encodeURIComponent(nextPath)}`, {
				replace: true,
			});
			return;
		}
		if (type !== 'popstate' || !to?.url) return;
		const key = `${to.url.pathname}${to.url.search}`;
		const targetY = scrollPositions.get(key);
		if (!targetY || targetY <= 0) return;

		let stopped = false;
		const cleanup = () => {
			if (stopped) return;
			stopped = true;
			observer.disconnect();
			window.clearTimeout(timer);
			window.removeEventListener('wheel', cleanup);
			window.removeEventListener('touchstart', cleanup);
			window.removeEventListener('keydown', cleanup);
		};

		const tryScroll = () => {
			if (stopped) return;
			const maxScroll = Math.max(
				0,
				document.documentElement.scrollHeight - window.innerHeight,
			);
			window.scrollTo({
				top: Math.min(targetY, maxScroll),
				behavior: 'instant',
			});
			if (maxScroll >= targetY - 2) {
				cleanup();
			}
		};

		const observer = new ResizeObserver(tryScroll);
		observer.observe(document.documentElement);
		window.addEventListener('wheel', cleanup, { passive: true, once: true });
		window.addEventListener('touchstart', cleanup, {
			passive: true,
			once: true,
		});
		window.addEventListener('keydown', cleanup, { passive: true, once: true });
		const timer = window.setTimeout(cleanup, 2_000);
		cancelScrollRestore = cleanup;
		requestAnimationFrame(tryScroll);
	});

	onMount(() => {
		void bootstrap();
	});
</script>

{#if isGuestView}
	<div class="bg-background flex min-h-svh w-full flex-col">
		<GuestTopBar />
		<main
			style="view-transition-name: main-content;"
			class={cn(
				'w-full min-w-0 flex-1 pb-16 print:m-0 print:max-w-none print:p-0',
				!isHome && 'mx-auto max-w-360 px-4 pt-8 sm:px-6 lg:px-8',
			)}
		>
			{@render children()}
		</main>
		<footer class="border-border/70 border-t py-6">
			<div
				class="text-muted-foreground mx-auto flex max-w-360 flex-wrap items-center justify-between gap-3 px-4 text-xs sm:px-6 lg:px-8"
			>
				<span>© 2026 TigaSearah · XI RPL</span>
				<div class="flex items-center gap-4">
					<a href="/privacy" class="hover:text-foreground transition-colors">
						Privacy Policy
					</a>
					<a href="/terms" class="hover:text-foreground transition-colors">
						Terms of Service
					</a>
				</div>
			</div>
		</footer>
	</div>
{:else}
	<Sidebar.Provider>
		<AppSidebar />
		<Sidebar.Inset
			class="@container bg-background min-h-svh min-w-0 flex-1 overflow-x-clip pt-16 md:pt-0 print:m-0 print:min-h-0 print:bg-white print:pt-0"
		>
			<TopBar />
			{#if auth.error}
				<div class="mx-auto w-full max-w-360 px-4 pt-4 sm:px-6 lg:px-8">
					<Alert.Root
						variant="destructive"
						class="flex flex-wrap items-center justify-between gap-3"
					>
						<div class="flex items-start gap-2.5">
							<IconAlertTriangle stroke={2} />
							<div>
								<Alert.Title>Gagal memuat akun</Alert.Title>
								<Alert.Description>{auth.error}</Alert.Description>
							</div>
						</div>
						<Button
							variant="outline"
							size="sm"
							onclick={() => void bootstrap()}
						>
							Coba lagi
						</Button>
					</Alert.Root>
				</div>
			{/if}
			<div
				style="view-transition-name: main-content;"
				class={cn(
					'w-full min-w-0 pb-[calc(5.5rem+var(--safe-bottom))] md:pb-16 print:m-0 print:max-w-none print:p-0',
					!isHome &&
						!isProfile &&
						'mx-auto max-w-360 px-4 pt-8 sm:px-6 lg:px-8',
				)}
			>
				{#if routeRule && auth.loading}
					<div class="space-y-4">
						<Skeleton class="h-10 w-64" />
						<Skeleton class="h-40 w-full rounded-xl" />
					</div>
				{:else if routeBlocked}
					<Empty.Root class="my-12">
						<Empty.Header>
							<Empty.Media variant="icon">
								<IconShieldLock stroke={2} />
							</Empty.Media>
							<Empty.Title>Akses ditolak</Empty.Title>
							<Empty.Description>
								Kamu tidak punya izin untuk membuka halaman ini.
							</Empty.Description>
						</Empty.Header>
						<Empty.Content>
							<Button href="/">Kembali ke Beranda</Button>
						</Empty.Content>
					</Empty.Root>
				{:else}
					{@render children()}
				{/if}
			</div>
		</Sidebar.Inset>
	</Sidebar.Provider>

	<MobileBottomNav />
	<MoreSheet />
	<CommandPalette />
{/if}
