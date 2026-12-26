<script lang="ts">
	import IconBook2 from '@tabler/icons-svelte-runes/icons/book-2';
	import IconChecklist from '@tabler/icons-svelte-runes/icons/checklist';
	import IconCoin from '@tabler/icons-svelte-runes/icons/coin';
	import IconEye from '@tabler/icons-svelte-runes/icons/eye';
	import IconEyeOff from '@tabler/icons-svelte-runes/icons/eye-off';
	import IconPalette from '@tabler/icons-svelte-runes/icons/palette';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatRupiah } from '#lib/utils/format.js';
	import type {
		AssignmentSummary,
		JournalSummary,
		TreasuryDuesSummary,
	} from './types.js';

	let {
		journalSummary = null,
		assignmentSummary = null,
		treasurySummary = null,
		isSelf = false,
		journalsVisible = true,
		assignmentsVisible = true,
		onToggleVisibility,
		onManageDecorations,
	}: {
		journalSummary?: JournalSummary | null;
		assignmentSummary?: AssignmentSummary | null;
		treasurySummary?: TreasuryDuesSummary | null;
		isSelf?: boolean;
		journalsVisible?: boolean;
		assignmentsVisible?: boolean;
		onToggleVisibility?: (key: 'journals' | 'assignments') => void;
		onManageDecorations?: () => void;
	} = $props();

	let showJournalsRow = $derived(
		Boolean(journalSummary || (!isSelf && !journalsVisible)),
	);
	let showAssignmentsRow = $derived(
		Boolean(assignmentSummary || (!isSelf && !assignmentsVisible)),
	);
	let hasAnySection = $derived(
		Boolean(showJournalsRow || showAssignmentsRow || treasurySummary),
	);
	let showDecorationsShortcut = $derived(
		Boolean(isSelf && onManageDecorations),
	);
</script>

{#if hasAnySection || showDecorationsShortcut}
	<section aria-labelledby="profile-summary-heading" class="space-y-4">
		<div class="flex items-center justify-between gap-3">
			<h2
				id="profile-summary-heading"
				class="font-display text-base font-semibold tracking-tight text-foreground"
			>
				Ringkasan
			</h2>

			{#if showDecorationsShortcut && onManageDecorations}
				<Button
					variant="ghost"
					size="sm"
					onclick={onManageDecorations}
					class="text-muted-foreground hover:text-foreground"
				>
					<IconPalette class="size-4" />
					<span>Dekorasi</span>
				</Button>
			{/if}
		</div>

		{#if hasAnySection}
			<div class="divide-y divide-border/50">
				{#if showJournalsRow}
					<div class="space-y-2 py-3.5 first:pt-0">
						<div
							class="flex items-center gap-2 text-xs font-medium text-muted-foreground"
						>
							<IconBook2 class="size-4 text-brand-ink" aria-hidden="true" />
							<span>Jurnal</span>

							{#if isSelf && onToggleVisibility}
								<button
									type="button"
									onclick={() => onToggleVisibility('journals')}
									aria-label={journalsVisible
										? 'Tampil ke publik (klik untuk sembunyikan)'
										: 'Disembunyikan dari publik (klik untuk tampilkan)'}
									title={journalsVisible
										? 'Tampil ke publik (klik untuk sembunyikan)'
										: 'Disembunyikan dari publik (klik untuk tampilkan)'}
									class={cn(
										'inline-flex size-5 items-center justify-center rounded-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
										journalsVisible
											? 'text-muted-foreground hover:text-foreground'
											: 'text-amber-600 dark:text-amber-400',
									)}
								>
									{#if journalsVisible}
										<IconEye class="size-3.5" aria-hidden="true" />
									{:else}
										<IconEyeOff class="size-3.5" aria-hidden="true" />
									{/if}
								</button>
							{/if}

							{#if isSelf && !journalsVisible}
								<span class="text-[11px] font-normal text-muted-foreground">
									Tersembunyi
								</span>
							{/if}
						</div>

						{#if !isSelf && !journalsVisible}
							<div
								class="flex items-center gap-2 text-xs text-muted-foreground"
							>
								<IconEyeOff
									class="size-3.5 shrink-0 text-muted-foreground/70"
									aria-hidden="true"
								/>
								<span>Disembunyikan</span>
							</div>
						{:else if journalSummary}
							<div
								class={cn(
									'grid grid-cols-3 gap-3 transition-opacity',
									isSelf && !journalsVisible && 'opacity-65',
								)}
							>
								<div>
									<p
										class="font-display text-base font-semibold tabular-nums text-foreground"
									>
										{journalSummary.averageScore}
									</p>
									<p class="text-xs text-muted-foreground">Skor rata-rata</p>
								</div>
								<div>
									<p
										class="font-display text-base font-semibold tabular-nums text-foreground"
									>
										{journalSummary.perfectDays}
									</p>
									<p class="text-xs text-muted-foreground">Hari sempurna</p>
								</div>
								<div>
									<p
										class="font-display text-base font-semibold tabular-nums text-foreground"
									>
										{journalSummary.maxStreak}<span
											class="ml-0.5 text-xs font-normal text-muted-foreground"
											>hr</span
										>
									</p>
									<p class="text-xs text-muted-foreground">Streak maks</p>
								</div>
							</div>
						{/if}
					</div>
				{/if}

				{#if showAssignmentsRow}
					<div class="space-y-2.5 py-3.5 first:pt-0">
						<div class="flex items-center justify-between gap-2 text-xs">
							<div
								class="flex items-center gap-2 font-medium text-muted-foreground"
							>
								<IconChecklist
									class="size-4 text-brand-ink"
									aria-hidden="true"
								/>
								<span>Tugas</span>

								{#if isSelf && onToggleVisibility}
									<button
										type="button"
										onclick={() => onToggleVisibility('assignments')}
										aria-label={assignmentsVisible
											? 'Tampil ke publik (klik untuk sembunyikan)'
											: 'Disembunyikan dari publik (klik untuk tampilkan)'}
										title={assignmentsVisible
											? 'Tampil ke publik (klik untuk sembunyikan)'
											: 'Disembunyikan dari publik (klik untuk tampilkan)'}
										class={cn(
											'inline-flex size-5 items-center justify-center rounded-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
											assignmentsVisible
												? 'text-muted-foreground hover:text-foreground'
												: 'text-amber-600 dark:text-amber-400',
										)}
									>
										{#if assignmentsVisible}
											<IconEye class="size-3.5" aria-hidden="true" />
										{:else}
											<IconEyeOff class="size-3.5" aria-hidden="true" />
										{/if}
									</button>
								{/if}

								{#if isSelf && !assignmentsVisible}
									<span class="text-[11px] font-normal text-muted-foreground">
										Tersembunyi
									</span>
								{/if}
							</div>

							{#if assignmentSummary && (isSelf || assignmentsVisible)}
								<span
									class={cn(
										'tabular-nums text-muted-foreground',
										isSelf && !assignmentsVisible && 'opacity-65',
									)}
								>
									Selesai
									<span class="font-semibold text-foreground"
										>{assignmentSummary.done}</span
									>
									/ {assignmentSummary.total}
									<span class="ml-1"
										>({Math.round(assignmentSummary.completionRate)}%)</span
									>
								</span>
							{/if}
						</div>

						{#if !isSelf && !assignmentsVisible}
							<div
								class="flex items-center gap-2 text-xs text-muted-foreground"
							>
								<IconEyeOff
									class="size-3.5 shrink-0 text-muted-foreground/70"
									aria-hidden="true"
								/>
								<span>Disembunyikan</span>
							</div>
						{:else if assignmentSummary}
							<div class={cn(isSelf && !assignmentsVisible && 'opacity-65')}>
								<Progress
									value={assignmentSummary.completionRate}
									max={100}
									class="h-2.5"
									aria-label="Persentase penyelesaian tugas"
								/>
							</div>
						{/if}
					</div>
				{/if}

				{#if treasurySummary}
					<div class="space-y-2 py-3.5 first:pt-0 last:pb-0">
						<div
							class="flex items-center gap-2 text-xs font-medium text-muted-foreground"
						>
							<IconCoin
								class="size-4 text-amber-600 dark:text-amber-300"
								aria-hidden="true"
							/>
							<span>Kas Kelas</span>
						</div>
						<div class="grid grid-cols-3 gap-3">
							<div>
								<p
									class="font-display text-base font-semibold tabular-nums text-foreground"
								>
									{treasurySummary.unpaidWeeks}
								</p>
								<p class="text-xs text-muted-foreground">Minggu belum lunas</p>
							</div>
							<div>
								<p
									class="font-display text-base font-semibold tabular-nums text-foreground"
								>
									{formatRupiah(treasurySummary.totalOwed)}
								</p>
								<p class="text-xs text-muted-foreground">Total tunggakan</p>
							</div>
							<div>
								<p
									class="font-display text-base font-semibold tabular-nums text-foreground"
								>
									{formatRupiah(treasurySummary.creditBalance)}
								</p>
								<p class="text-xs text-muted-foreground">Saldo kredit</p>
							</div>
						</div>
					</div>
				{/if}
			</div>
		{/if}
	</section>
{/if}
