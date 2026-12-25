<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconExternalLink from '@tabler/icons-svelte-runes/icons/external-link';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatWibTime } from '#lib/utils/format.js';
	import {
		formatJournalDateHeading,
		getPrivateProofSrc,
	} from './journal-dates.js';
	import type { ClassJournalStudent } from './types.js';

	let {
		student = $bindable<ClassJournalStudent | null>(null),
		from,
		to,
	}: {
		student: ClassJournalStudent | null;
		from: string;
		to: string;
	} = $props();

	let open = $derived(student !== null);
	let sortedDays = $derived(
		student
			? [...student.days].sort((a, b) => b.date.localeCompare(a.date))
			: [],
	);
</script>

<Sheet.Root
	{open}
	onOpenChange={(nextOpen) => {
		if (!nextOpen) student = null;
	}}
>
	<Sheet.Content side="right" class="w-full max-w-lg overflow-y-auto p-6">
		{#if student}
			<Sheet.Header class="pb-4">
				<div class="flex items-center gap-3">
					<UserAvatar
						name={student.user.displayName}
						src={student.user.avatarUrl}
						size="default"
					/>
					<div class="min-w-0 flex-1">
						<Sheet.Title class="font-display truncate text-xl font-semibold">
							{student.user.displayName}
						</Sheet.Title>
						<Sheet.Description class="truncate">
							@{student.user.username} · {from} s.d. {to}
						</Sheet.Description>
					</div>
				</div>
				<div
					class="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-dashed border-border/70 pt-3 text-xs text-muted-foreground tabular-nums"
				>
					<span>
						Rata-rata
						<strong class="font-semibold text-foreground">
							{student.averageScore}
						</strong>
					</span>
					<span>
						Sempurna
						<strong class="font-semibold text-foreground">
							{student.perfectDays}
						</strong>
					</span>
					<span>
						Terlambat
						<strong class="font-semibold text-foreground">
							{student.lateCount}
						</strong>
					</span>
					<span>
						Streak maks
						<strong class="font-semibold text-foreground">
							{student.maxStreak}
						</strong>
					</span>
				</div>
			</Sheet.Header>

			<div
				class="flex flex-col divide-y divide-dashed divide-border/70 border-t border-dashed border-border/70"
			>
				{#each sortedDays as day (day.date)}
					<div class="flex flex-col gap-2 py-4">
						<div class="flex items-center justify-between gap-2">
							<span class="text-sm font-semibold text-foreground">
								{formatJournalDateHeading(day.date)}
							</span>
							<span
								class={cn(
									'text-xs font-semibold tabular-nums',
									day.totalPoints >= 100
										? 'text-success-ink'
										: day.totalPoints >= 60
											? 'text-foreground'
											: 'text-warning-ink',
								)}
							>
								{day.totalPoints} poin
							</span>
						</div>

						<div
							class="flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-muted-foreground tabular-nums"
						>
							<span>
								Absen {day.checkinPoints}
								{#if day.checkinAt}
									({formatWibTime(day.checkinAt)}{day.isLate
										? ', terlambat'
										: ''})
								{/if}
							</span>
							<span>Ibadah {day.worshipPoints}</span>
							<span>Olahraga {day.exercisePoints}</span>
							<span>Belajar {day.studyPoints}</span>
						</div>

						{#if day.exercise || day.study}
							<div
								class="flex flex-col gap-1.5 border-t border-dashed border-border/50 pt-2 text-xs"
							>
								{#if day.exercise}
									<div
										class="flex flex-wrap items-center justify-between gap-2"
									>
										<span class="font-semibold text-foreground">
											Olahraga:
											{#if day.exercise.performed}
												{day.exercise.exerciseType ?? 'Aktivitas fisik'}
												{#if day.exercise.durationMinutes}
													· {day.exercise.durationMinutes} mnt
												{/if}
											{:else}
												<span class="font-normal text-muted-foreground">
													Tidak ({day.exercise.skipReason ?? '-'})
												</span>
											{/if}
										</span>
										{#if day.exercise.proofUrl}
											<a
												href={getPrivateProofSrc(day.exercise.proofUrl)}
												target="_blank"
												rel="noreferrer"
												class="inline-flex items-center gap-1 font-semibold text-brand-ink hover:underline"
											>
												Bukti
												<IconExternalLink class="size-3.5" stroke={2} />
											</a>
										{/if}
									</div>
								{/if}

								{#if day.study}
									<div
										class="flex flex-wrap items-center justify-between gap-2"
									>
										<span class="font-semibold text-foreground">
											Belajar:
											{#if day.study.performed}
												{day.study.topic ?? 'Sesi belajar'}
												{#if day.study.durationMinutes}
													· {day.study.durationMinutes} mnt
												{/if}
											{:else}
												<span class="font-normal text-muted-foreground">
													Tidak ({day.study.skipReason ?? '-'})
												</span>
											{/if}
										</span>
										<div class="flex items-center gap-2">
											{#if day.study.startProofUrl}
												<a
													href={getPrivateProofSrc(day.study.startProofUrl)}
													target="_blank"
													rel="noreferrer"
													class="inline-flex items-center gap-1 font-semibold text-brand-ink hover:underline"
												>
													Mulai
													<IconExternalLink class="size-3.5" stroke={2} />
												</a>
											{/if}
											{#if day.study.finishProofUrl}
												<a
													href={getPrivateProofSrc(day.study.finishProofUrl)}
													target="_blank"
													rel="noreferrer"
													class="inline-flex items-center gap-1 font-semibold text-brand-ink hover:underline"
												>
													Selesai
													<IconExternalLink class="size-3.5" stroke={2} />
												</a>
											{/if}
										</div>
									</div>
								{/if}
							</div>
						{/if}

						{#if day.worship.tahajud ||
							day.worship.dhuha ||
							day.worship.qobliyahSubuh ||
							day.worship.badiyahIsya}
							<div
								class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground"
							>
								{#if day.worship.tahajud}
									<span class="inline-flex items-center gap-1">
										<IconCheck class="size-3 text-success-ink" stroke={2.5} />
										Tahajud
									</span>
								{/if}
								{#if day.worship.dhuha}
									<span class="inline-flex items-center gap-1">
										<IconCheck class="size-3 text-success-ink" stroke={2.5} />
										Dhuha
									</span>
								{/if}
								{#if day.worship.qobliyahSubuh}
									<span class="inline-flex items-center gap-1">
										<IconCheck class="size-3 text-success-ink" stroke={2.5} />
										Qobliyah
									</span>
								{/if}
								{#if day.worship.badiyahIsya}
									<span class="inline-flex items-center gap-1">
										<IconCheck class="size-3 text-success-ink" stroke={2.5} />
										Ba'diyah
									</span>
								{/if}
							</div>
						{/if}
					</div>
				{/each}
			</div>

			<div class="pt-5">
				<Button
					variant="outline"
					href={`/users/${student.user.username}`}
					class="w-full"
				>
					Buka profil lengkap
				</Button>
			</div>
		{/if}
	</Sheet.Content>
</Sheet.Root>
