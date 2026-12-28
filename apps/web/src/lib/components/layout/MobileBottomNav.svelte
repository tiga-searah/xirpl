<script lang="ts">
	import IconLayoutGrid from '@tabler/icons-svelte-runes/icons/layout-grid';
	import IconLayoutGridFilled from '@tabler/icons-svelte-runes/icons/layout-grid-filled';
	import { untrack } from 'svelte';
	import ActiveIndicator from '#lib/components/shared/ActiveIndicator.svelte';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { page } from '$app/state';
	import {
		getMobileMoreGroups,
		getVisibleMobilePrimaryNav,
		isMoreNavActive,
		isNavActive,
		MOBILE_PRIMARY_NAV,
	} from './nav-config.js';

	const auth = getAuthContext();
	const ui = getUiContext();

	let gridEl = $state<HTMLDivElement | null>(null);
	let pillVisible = $state(false);
	let lastScrollY = 0;
	let suppressHideUntil = 0;
	let pathname = $derived(page.url.pathname);
	let primaryItems = $derived(
		auth.user
			? getVisibleMobilePrimaryNav(
					auth.user.role,
					auth.user.effectivePermissions,
				)
			: MOBILE_PRIMARY_NAV.filter((item) => !item.scopes),
	);
	let moreGroups = $derived(
		auth.user
			? getMobileMoreGroups(auth.user.role, auth.user.effectivePermissions)
			: getMobileMoreGroups(undefined, undefined),
	);
	let moreActive = $derived(
		ui.moreOpen || isMoreNavActive(moreGroups, pathname),
	);
	let navHidden = $derived(ui.bottomNavHidden && !ui.moreOpen);

	function keepNavVisible() {
		ui.bottomNavHidden = false;
		suppressHideUntil = Date.now() + 700;
		if (typeof window !== 'undefined') {
			lastScrollY = Math.max(0, window.scrollY);
		}
	}

	$effect(() => {
		void pathname;
		untrack(() => {
			keepNavVisible();
		});
	});

	$effect(() => {
		if (ui.moreOpen) {
			keepNavVisible();
		}
	});

	$effect(() => {
		lastScrollY = Math.max(0, window.scrollY);

		const handleScroll = () => {
			const currentY = Math.max(0, window.scrollY);
			if (ui.moreOpen || Date.now() < suppressHideUntil) {
				ui.bottomNavHidden = false;
				lastScrollY = currentY;
				return;
			}

			const delta = currentY - lastScrollY;
			if (currentY <= 48 || delta < -8) {
				ui.bottomNavHidden = false;
			} else if (delta > 12 && currentY > 96) {
				ui.bottomNavHidden = true;
			}

			lastScrollY = currentY;
		};

		window.addEventListener('scroll', handleScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', handleScroll);
		};
	});
</script>

<nav
	aria-label="Navigasi utama"
	style="view-transition-name: bottom-nav;"
	class={cn(
		'bg-background border-border pb-safe fixed inset-x-0 bottom-0 z-40 border-t-2 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transition-none md:hidden print:hidden',
		navHidden ? 'pointer-events-none translate-y-full' : 'translate-y-0',
	)}
>
	<div
		bind:this={gridEl}
		class="relative mx-auto grid h-16 max-w-lg grid-flow-col auto-cols-fr items-center gap-0.5 px-1.5"
	>
		<ActiveIndicator
			container={gridEl}
			activeKey={`${pathname}:${ui.moreOpen}:${moreActive}:${primaryItems.length}:${Boolean(auth.user)}`}
			activeSelector="[data-bottom-nav-pill][data-active='true']"
			itemSelector="[data-bottom-nav-pill]"
			orientation="horizontal"
			bind:visible={pillVisible}
			class="rounded-full border-brand-ink/35 bg-brand-soft shadow-none"
		/>

		{#each MOBILE_PRIMARY_NAV as item (item.href)}
			{const isVisible = $derived(
				primaryItems.some((p) => p.href === item.href),
			)}
			{#if isVisible}
				{const active = $derived(!ui.moreOpen && isNavActive(item, pathname))}
				<a
					href={item.href}
					aria-current={active ? 'page' : undefined}
					onclick={keepNavVisible}
					class={cn(
						'group relative z-10 flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-xs transition-colors duration-300 active:scale-[0.97]',
						active
							? 'text-brand-ink font-semibold'
							: 'text-muted-foreground hover:text-foreground font-medium',
					)}
				>
					<span
						data-bottom-nav-pill
						data-active={active ? 'true' : 'false'}
						class={cn(
							'flex h-7 w-11 items-center justify-center rounded-full border-2 transition-colors duration-200',
							active && !pillVisible
								? 'border-brand-ink/35 bg-brand-soft text-brand-ink'
								: 'border-transparent bg-transparent',
						)}
					>
						{#if active && item.iconFilled}
							<item.iconFilled class="size-5 shrink-0" />
						{:else}
							<item.icon stroke={active ? 2.25 : 2} class="size-5 shrink-0" />
						{/if}
					</span>
					<span class="max-w-full truncate leading-tight">{item.label}</span>
				</a>
			{:else if auth.loading}
				<div
					class="relative z-10 flex min-h-11 flex-col items-center justify-center gap-1 px-1"
					aria-hidden="true"
				>
					<Skeleton class="h-6 w-10 rounded-full" />
					<Skeleton class="h-2.5 w-9 rounded-md" />
				</div>
			{/if}
		{/each}

		<button
			type="button"
			aria-expanded={ui.moreOpen}
			aria-haspopup="dialog"
			aria-label="Menu lainnya"
			onclick={() => {
				keepNavVisible();
				ui.moreOpen = !ui.moreOpen;
			}}
			class={cn(
				'group relative z-10 flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-xs transition-colors duration-300 active:scale-[0.97]',
				moreActive
					? 'text-brand-ink font-semibold'
					: 'text-muted-foreground hover:text-foreground font-medium',
			)}
		>
			<span
				data-bottom-nav-pill
				data-active={moreActive ? 'true' : 'false'}
				class={cn(
					'flex h-7 w-11 items-center justify-center rounded-full border-2 transition-colors duration-200',
					moreActive && !pillVisible
						? 'border-brand-ink/35 bg-brand-soft text-brand-ink'
						: 'border-transparent bg-transparent',
				)}
			>
				{#if moreActive}
					<IconLayoutGridFilled class="size-5 shrink-0" />
				{:else}
					<IconLayoutGrid stroke={2} class="size-5 shrink-0" />
				{/if}
			</span>
			<span class="max-w-full truncate leading-tight">Lainnya</span>
		</button>
	</div>
</nav>
