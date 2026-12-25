<script lang="ts">
	import IconBarbell from '@tabler/icons-svelte-runes/icons/barbell';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconExternalLink from '@tabler/icons-svelte-runes/icons/external-link';
	import IconMoonStars from '@tabler/icons-svelte-runes/icons/moon-stars';
	import IconNotebook from '@tabler/icons-svelte-runes/icons/notebook';
	import type { Component, Snippet } from 'svelte';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatWibTime } from '#lib/utils/format.js';
	import { CORE_WORSHIP_FIELDS, getPrivateProofSrc } from './journal-dates.js';
	import type { JournalDaySummary } from './types.js';

	const SKELETON_BLOCKS = ['ibadah', 'hadir', 'olahraga', 'belajar'] as const;

	const INTENSITY_LABELS: Record<'light' | 'medium' | 'heavy', string> = {
		light: 'Ringan',
		medium: 'Sedang',
		heavy: 'Berat',
	};

	let {
		day,
		picked = false,
		loading = false,
		date = null,
	}: {
		day: JournalDaySummary | null;
		picked?: boolean;
		loading?: boolean;
		date?: string | null;
	} = $props();

	let isWeekend = $derived.by(() => {
		const target = date ?? day?.date;
		if (!target) return false;
		const [year, month, dayNum] = target.split('-').map(Number);
		if (!year || !month || !dayNum) return false;
		const weekday = new Date(Date.UTC(year, month - 1, dayNum)).getUTCDay();
		return weekday === 0 || weekday === 6;
	});

	let checkinTitle = $derived(isWeekend ? 'Bangun Pagi' : 'Hadir');

	let completedModules = $derived.by(() => {
		if (!day) return 0;
		let count = 0;
		if (day.checkinPoints > 0 || day.checkinAt) count += 1;
		if (day.worshipPoints > 0) count += 1;
		if (day.exercisePoints > 0 || day.exercise?.performed) count += 1;
		if (day.studyPoints > 0 || day.study?.performed) count += 1;
		return count;
	});
</script>

{#snippet detailBlock(
	Icon: Component<{ class?: string; stroke?: number }>,
	title: string,
	tone: string,
	content: Snippet,
	info?: string,
)}
	<div class="border-t border-dashed border-border/70 pt-4">
		<h3
			class="mb-2.5 flex items-center gap-2 text-sm font-semibold text-foreground"
		>
			<Icon class={cn('size-4 shrink-0', tone)} stroke={2} />
			{title}
			{#if info}
				<InfoHint label={title} text={info} />
			{/if}
		</h3>
		{@render content()}
	</div>
{/snippet}

{#snippet row(label: string, value: string)}
	<div class="flex items-center justify-between gap-3">
		<dt class="text-muted-foreground">{label}</dt>
		<dd class="truncate font-medium text-foreground">{value}</dd>
	</div>
{/snippet}

{#snippet proofLink(label: string, objectKey: string | null)}
	{#if !objectKey}
		{@render row(label, 'Belum ada')}
	{:else}
		<div class="flex items-center justify-between gap-3">
			<dt class="text-muted-foreground">{label}</dt>
			<dd>
				<a
					href={getPrivateProofSrc(objectKey)}
					target="_blank"
					rel="noreferrer"
					class="inline-flex items-center gap-1 font-medium text-brand-ink underline-offset-2 hover:underline"
				>
					Lihat bukti
					<IconExternalLink class="size-3.5" stroke={2} />
				</a>
			</dd>
		</div>
	{/if}
{/snippet}

{#if !picked}
	<p
		class="flex h-40 items-center justify-center rounded-xl bg-muted/30 text-sm text-muted-foreground"
	>
		Pilih tanggal di kalender
	</p>
{:else if loading}
	<div class="grid gap-6 sm:grid-cols-2">
		{#each SKELETON_BLOCKS as block (block)}
			<div class="border-t border-dashed border-border/70 pt-4">
				<div class="mb-4 flex items-center gap-2">
					<Skeleton class="size-4 rounded-full" />
					<Skeleton class="h-4 w-28" />
				</div>
				<div class="space-y-2.5">
					<Skeleton class="h-3.5 w-4/5" />
					<Skeleton class="h-3.5 w-3/5" />
					<Skeleton class="h-3.5 w-2/3" />
				</div>
			</div>
		{/each}
		<Skeleton class="h-3.5 w-56 sm:col-span-2" />
	</div>
{:else if !day}
	<p
		class="flex h-40 items-center justify-center rounded-xl bg-muted/30 text-sm text-muted-foreground"
	>
		Tidak ada catatan pada tanggal ini
	</p>
{:else}
	{const worship = $derived(day.worship)}
	{const exercise = $derived(day.exercise)}
	{const study = $derived(day.study)}
	<div class="grid gap-x-8 gap-y-5 sm:grid-cols-2">
		{#snippet ibadahContent()}
			<ul class="space-y-1.5">
				{#each CORE_WORSHIP_FIELDS as item (item.key)}
					{const done = $derived(worship[item.key])}
					<li class="flex items-center justify-between gap-2">
						<span class="text-sm text-muted-foreground">
							{item.label}
						</span>
						<span
							class={cn(
								'text-xs font-medium',
								done ? 'text-success-ink' : 'text-muted-foreground',
							)}
						>
							{done ? 'Selesai' : 'Belum'}
						</span>
					</li>
				{/each}
				{#if worship.extraCount > 0}
					<li
						class="flex items-center justify-between gap-2 border-t border-dashed border-border/60 pt-1.5"
					>
						<span class="text-xs text-muted-foreground">Ibadah tambahan</span>
						<span class="text-xs font-semibold text-foreground tabular-nums">
							+{worship.extraCount}
						</span>
					</li>
				{/if}
			</ul>
		{/snippet}
		{@render detailBlock(
			IconMoonStars,
			'Ibadah',
			'text-brand-ink',
			ibadahContent,
		)}

		{#snippet hadirContent()}
			{#if day.checkinAt}
				<p
					class="text-sm text-muted-foreground tabular-nums dark:text-foreground"
				>
					<span
						class={cn(
							'font-semibold',
							day.isLate
								? 'text-warning-ink dark:text-warning'
								: 'text-success-ink dark:text-success',
						)}
					>
						{day.isLate ? 'Terlambat' : isWeekend ? 'Tepat waktu' : 'Hadir'}
					</span>{' '}
					pada {formatWibTime(day.checkinAt)}
				</p>
			{:else}
				<p class="text-sm text-muted-foreground">Tidak absen</p>
			{/if}
		{/snippet}
		{@render detailBlock(
			IconClock,
			checkinTitle,
			'text-brand',
			hadirContent,
			isWeekend
				? 'Sabtu dan Minggu modul ini menjadi Bangun Pagi. Lewat batas waktu tetap tercatat namun berstatus terlambat.'
				: 'Lewat batas jam masuk tetap tercatat hadir namun berstatus terlambat.',
		)}

		{#snippet olahragaContent()}
			{#if exercise?.performed}
				<dl
					class="space-y-1 text-sm text-muted-foreground tabular-nums dark:text-foreground"
				>
					{@render row('Jenis', exercise.exerciseType || '-')}
					{@render row(
						'Intensitas',
						exercise.intensity ? INTENSITY_LABELS[exercise.intensity] : '-',
					)}
					{@render row(
						'Durasi',
						exercise.durationMinutes
							? `${exercise.durationMinutes} menit`
							: '-',
					)}
					{@render proofLink('Olahraga', exercise.proofUrl)}
				</dl>
			{:else if exercise && !exercise.performed}
				<p class="text-sm text-muted-foreground dark:text-foreground">
					Tidak olahraga{exercise.skipReason ? `: ${exercise.skipReason}` : '.'}
				</p>
			{:else}
				<p class="text-sm text-muted-foreground">Belum dijawab</p>
			{/if}
		{/snippet}
		{@render detailBlock(
			IconBarbell,
			'Olahraga',
			'text-success',
			olahragaContent,
		)}

		{#snippet belajarContent()}
			{#if study?.performed}
				<dl
					class="space-y-1 text-sm text-muted-foreground tabular-nums dark:text-foreground"
				>
					{@render row('Topik', study.topic || '-')}
					{@render row('Media', study.media || '-')}
					{@render row(
						'Durasi',
						study.durationMinutes ? `${study.durationMinutes} menit` : '-',
					)}
					{@render proofLink('Mulai', study.startProofUrl)}
					{@render proofLink('Selesai', study.finishProofUrl)}
				</dl>
			{:else if study && !study.performed}
				<p class="text-sm text-muted-foreground dark:text-foreground">
					Tidak belajar{study.skipReason ? `: ${study.skipReason}` : '.'}
				</p>
			{:else}
				<p class="text-sm text-muted-foreground">Belum dijawab</p>
			{/if}
		{/snippet}
		{@render detailBlock(
			IconNotebook,
			'Gemar Belajar',
			'text-warning',
			belajarContent,
		)}

		<p class="text-xs text-muted-foreground tabular-nums sm:col-span-2">
			{completedModules} dari 4 modul selesai pada tanggal ini ·
			{day.totalPoints}
			poin
		</p>
	</div>
{/if}
