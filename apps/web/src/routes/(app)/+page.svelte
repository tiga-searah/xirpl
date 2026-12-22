<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconFlame from '@tabler/icons-svelte-runes/icons/flame';
	import IconPalette from '@tabler/icons-svelte-runes/icons/palette';
	import IconSparkles from '@tabler/icons-svelte-runes/icons/sparkles';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import HomeBanner from '#lib/features/home/HomeBanner.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import type { DayTheme } from '#lib/utils/day-theme.js';
	import { formatRupiah } from '#lib/utils/format.js';

	const auth = getAuthContext();
	const ui = getUiContext();
	let user = $derived(auth.user);
	let dialogOpen = $state(false);
	let progressValue = $state(72);

	const themes: { id: DayTheme; label: string }[] = [
		{ id: 'blue', label: 'Biru (Default)' },
		{ id: 'green', label: 'Hijau (Selasa)' },
		{ id: 'yellow', label: 'Kuning (Jumat)' },
	];
</script>

<svelte:head>
	<title>Beranda · XI RPL</title>
</svelte:head>

{#if user}
	<div class="flex flex-col gap-6">
		<HomeBanner />

		<PageHero
			pill="Pratinjau Header"
			title={`Halo, ${user.displayName}`}
			desc={`@${user.username} · ${user.role} — contoh pola header untuk halaman Jurnal, Tugas, Kas, Jadwal, dan lainnya.`}
		>
			<div class="flex flex-wrap items-center gap-2">
				<Button
					variant="success"
					onclick={() => (progressValue = Math.min(100, progressValue + 10))}
				>
					<IconCheck data-icon="inline-start" stroke={2.5} />
					Tes tekan
				</Button>
				<Button variant="secondary" onclick={() => (dialogOpen = true)}>
					Buka dialog
				</Button>
			</div>
			<XiRplMascot pose="cheer" size={108} class="hidden shrink-0 sm:block" />
		</PageHero>

		<Card.Root>
			<Card.Content class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex items-center gap-2">
					<IconPalette class="text-brand-ink size-5" stroke={2} />
					<h2 class="font-display text-lg font-bold">Pratinjau tema hari</h2>
				</div>
				<ToggleGroup.Root
					type="single"
					variant="outline"
					spacing={2}
					value={ui.dayTheme}
					onValueChange={(value) => {
						if (value === 'blue' || value === 'green' || value === 'yellow') {
							ui.setDayTheme(value);
						}
					}}
				>
					{#each themes as theme (theme.id)}
						<ToggleGroup.Item value={theme.id}>{theme.label}</ToggleGroup.Item>
					{/each}
				</ToggleGroup.Root>
			</Card.Content>
		</Card.Root>

		<div class="grid gap-4 md:grid-cols-2">
			<Card.Root>
				<Card.Header>
					<Card.Title class="font-display text-lg font-bold">
						Tombol &amp; lencana
					</Card.Title>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<div class="flex flex-wrap gap-2">
						<Button>Utama</Button>
						<Button variant="success">Sukses</Button>
						<Button variant="warning">Peringatan</Button>
						<Button variant="destructive">Bahaya</Button>
						<Button variant="secondary">Sekunder</Button>
						<Button variant="outline">Garis luar</Button>
					</div>
					<div class="flex flex-wrap gap-2">
						<Badge>Default</Badge>
						<Badge variant="soft">Lembut</Badge>
						<Badge variant="success">Lunas tepat waktu</Badge>
						<Badge variant="warning">
							<IconFlame stroke={2.25} />
							{user.streakCount} streak
						</Badge>
						<Badge variant="destructive">Terlambat</Badge>
						<Badge variant="outline">{formatRupiah(5000)}</Badge>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header class="flex flex-row items-center justify-between">
					<Card.Title class="font-display text-lg font-bold">
						Progres &amp; kontrol
					</Card.Title>
					<span class="font-display text-sm font-bold tabular-nums">
						{progressValue} / 100 poin
					</span>
				</Card.Header>
				<Card.Content class="flex flex-col gap-4">
					<Progress value={progressValue} max={100} />
					<Tabs.Root value="daily">
						<Tabs.List class="w-full">
							<Tabs.Trigger value="daily">Harian</Tabs.Trigger>
							<Tabs.Trigger value="weekly">Mingguan</Tabs.Trigger>
							<Tabs.Trigger value="archive">Arsip</Tabs.Trigger>
						</Tabs.List>
					</Tabs.Root>
					<Input placeholder="Coba ketik di sini (input datar level 0)..." />
				</Card.Content>
			</Card.Root>
		</div>
	</div>

	<Dialog.Root bind:open={dialogOpen}>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title
					class="font-display flex items-center gap-2 text-lg font-bold"
				>
					<IconSparkles class="text-xp-ink size-5" stroke={2.25} />
					Pratinjau dialog taktil
				</Dialog.Title>
				<Dialog.Description>
					Komponen shadcn-svelte kustom dengan border 2px dan bayangan bawah
					solid.
				</Dialog.Description>
			</Dialog.Header>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (dialogOpen = false)}>
					Tutup
				</Button>
				<Button onclick={() => (dialogOpen = false)}>Keren</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
{/if}
