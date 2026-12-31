<script lang="ts">
	import IconLogin2 from '@tabler/icons-svelte-runes/icons/login-2';
	import IconMenu2 from '@tabler/icons-svelte-runes/icons/menu-2';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { sanitizeNextPath } from '#lib/utils/format.js';
	import { page } from '$app/state';

	const NAV_ITEMS = [
		{ label: 'Beranda', href: '/' },
		{ label: 'Jadwal', href: '/schedules' },
		{ label: 'Album', href: '/albums' },
		{ label: 'Anggota', href: '/members' },
	] as const;

	let menuOpen = $state(false);

	let loginHref = $derived.by(() => {
		const nextPath = sanitizeNextPath(`${page.url.pathname}${page.url.search}`);
		return nextPath === '/'
			? '/login'
			: `/login?next=${encodeURIComponent(nextPath)}`;
	});

	function isActive(href: string) {
		if (href === '/') return page.url.pathname === '/';
		return (
			page.url.pathname === href || page.url.pathname.startsWith(`${href}/`)
		);
	}
</script>

<header
	style="view-transition-name: navbar;"
	class="bg-background/95 border-border/70 supports-backdrop-filter:bg-background/80 sticky top-0 z-40 h-16 w-full border-b backdrop-blur-md"
>
	<div
		class="mx-auto grid h-full max-w-360 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:px-6 lg:px-8"
	>
		<!-- Left: Brand -->
		<a
			href="/"
			class="flex items-center gap-2 justify-self-start rounded-2xl px-1 py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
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

		<!-- Middle: Desktop nav -->
		<nav aria-label="Navigasi utama" class="hidden items-center gap-1 md:flex">
			{#each NAV_ITEMS as item (item.href)}
				{const active = $derived(isActive(item.href))}
				<a
					href={item.href}
					aria-current={active ? 'page' : undefined}
					class={cn(
						'rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
						active
							? 'bg-brand-soft/60 text-brand-ink'
							: 'text-muted-foreground hover:bg-muted hover:text-foreground',
					)}
				>
					{item.label}
				</a>
			{/each}
		</nav>

		<!-- Right: Login + Mobile menu trigger -->
		<div class="col-start-3 flex items-center justify-self-end gap-2">
			<Button href={loginHref}>
				<IconLogin2 data-icon="inline-start" stroke={1.85} />
				Masuk
			</Button>

			<Sheet.Root bind:open={menuOpen}>
				<Sheet.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="outline"
							size="icon"
							class="md:hidden"
							aria-label="Buka menu navigasi"
						>
							<IconMenu2 class="size-4" stroke={2} />
						</Button>
					{/snippet}
				</Sheet.Trigger>
				<Sheet.Content side="top" class="pt-4 pb-6 md:hidden">
					<Sheet.Header class="px-4 pb-3 text-left">
						<Sheet.Title class="font-display text-base">
							Menu XI RPL
						</Sheet.Title>
					</Sheet.Header>
					<nav aria-label="Navigasi seluler" class="flex flex-col gap-1 px-3">
						{#each NAV_ITEMS as item (item.href)}
							{const active = $derived(isActive(item.href))}
							<a
								href={item.href}
								aria-current={active ? 'page' : undefined}
								onclick={() => (menuOpen = false)}
								class={cn(
									'rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
									active
										? 'bg-brand-soft/60 text-brand-ink'
										: 'text-foreground hover:bg-muted',
								)}
							>
								{item.label}
							</a>
						{/each}
					</nav>
				</Sheet.Content>
			</Sheet.Root>
		</div>
	</div>
</header>
