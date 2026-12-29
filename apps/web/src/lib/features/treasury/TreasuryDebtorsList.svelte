<script lang="ts">
	import IconAlertCircle from '@tabler/icons-svelte-runes/icons/alert-circle';
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { formatRupiah } from '#lib/utils/format.js';

	export interface DebtorRow {
		id: string;
		username: string;
		displayName: string;
		avatarUrl: string | null;
		unpaidWeeks: number;
		totalOwed: number;
	}

	let {
		debtors,
		loading,
		error,
		onRetry,
	}: {
		debtors: DebtorRow[];
		loading: boolean;
		error: string | null;
		onRetry: () => void;
	} = $props();
</script>

<div class="flex flex-col gap-3">
	<div class="flex items-center justify-between gap-2">
		<h2
			class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
		>
			Daftar Tunggakan
		</h2>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="ghost"
						size="icon"
						href="/treasury/matrix"
						aria-label="Lihat matriks"
						class="group/arrow size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-5"
					>
						<IconArrowRight
							stroke={2.25}
							class="transition-transform duration-200 ease-out group-hover/arrow:translate-x-1"
						/>
					</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>Lihat matriks</Tooltip.Content>
		</Tooltip.Root>
	</div>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={onRetry}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && debtors.length === 0}
		<div
			class="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border bg-card"
		>
			{#each [0, 1, 2] as i (i)}
				<div class="flex items-center justify-between gap-3 px-4 py-3">
					<div class="flex items-center gap-3">
						<Skeleton class="size-8 rounded-full" />
						<div class="space-y-1.5">
							<Skeleton class="h-4 w-32" />
							<Skeleton class="h-3 w-24" />
						</div>
					</div>
					<Skeleton class="h-4 w-20" />
				</div>
			{/each}
		</div>
	{:else if debtors.length === 0}
		<Empty.Root class="rounded-2xl border border-dashed border-border py-10">
			<Empty.Header>
				<Empty.Media variant="icon"><IconAlertCircle /></Empty.Media>
				<Empty.Title>Semua lunas</Empty.Title>
				<Empty.Description>
					Tidak ada siswa yang memiliki tunggakan kas saat ini.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div
			class="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border bg-card shadow-sm dark:shadow-none"
		>
			{#each debtors as debtor (debtor.id)}
				<a
					href={`/u/${encodeURIComponent(debtor.username)}`}
					class="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/30"
				>
					<div class="flex min-w-0 items-center gap-3">
						<UserAvatar
							name={debtor.displayName}
							src={debtor.avatarUrl}
							size="sm"
						/>
						<div class="min-w-0">
							<p class="truncate text-sm font-semibold text-foreground">
								{debtor.displayName}
							</p>
							<p class="text-muted-foreground text-xs tabular-nums">
								{debtor.unpaidWeeks} minggu belum lunas
							</p>
						</div>
					</div>
					<span
						class="shrink-0 text-sm font-semibold text-danger-ink whitespace-nowrap tabular-nums"
					>
						{formatRupiah(debtor.totalOwed)}
					</span>
				</a>
			{/each}
		</div>
	{/if}
</div>
