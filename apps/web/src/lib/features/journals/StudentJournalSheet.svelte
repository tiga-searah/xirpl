<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconExternalLink from '@tabler/icons-svelte-runes/icons/external-link';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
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
						<Sheet.Title class="font-display truncate text-xl font-bold">
							{student.user.displayName}
						</Sheet.Title>
						<Sheet.Description class="truncate">
							@{student.user.username} · {from} s.d. {to}
						</Sheet.Description>
					</div>
				</div>
				<div class="flex flex-wrap gap-2 pt-3">
					<Badge variant="default" class="tabular-nums">
						Rata-rata {student.averageScore}
					</Badge>
					<Badge variant="success" class="tabular-nums">
						{student.perfectDays} sempurna
					</Badge>
					<Badge variant="warning" class="tabular-nums">
						{student.lateCount} terlambat
					</Badge>
					<Badge variant="outline" class="tabular-nums">
						Streak maks {student.maxStreak}
					</Badge>
				</div>
			</Sheet.Header>

			<div class="flex flex-col gap-3">
				{#each sortedDays as day (day.date)}
					<div
						class="border-border bg-card flex flex-col gap-2.5 rounded-2xl border-2 p-4"
					>
						<div class="flex items-center justify-between gap-2">
							<span class="text-sm font-bold text-foreground">
								{formatJournalDateHeading(day.date)}
							</span>
							<Badge
								variant={day.totalPoints >= 100
									? 'success'
									: day.totalPoints >= 60
										? 'secondary'
										: 'warning'}
								class="tabular-nums"
							>
								{day.totalPoints} poin
							</Badge>
						</div>

						<div
							class="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium tabular-nums"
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
							<Separator />
							<div class="flex flex-col gap-2 text-xs">
								{#if day.exercise}
									<div
										class="flex flex-wrap items-center justify-between gap-2"
									>
										<span class="text-foreground font-semibold">
											Olahraga:
											{#if day.exercise.performed}
												{day.exercise.exerciseType ?? 'Aktivitas fisik'}
												{#if day.exercise.durationMinutes}
													· {day.exercise.durationMinutes} mnt
												{/if}
											{:else}
												<span class="text-muted-foreground font-normal">
													Tidak ({day.exercise.skipReason ?? '-'})
												</span>
											{/if}
										</span>
										{#if day.exercise.proofUrl}
											<a
												href={getPrivateProofSrc(day.exercise.proofUrl)}
												target="_blank"
												rel="noreferrer"
												class="text-brand-ink inline-flex items-center gap-1 font-semibold hover:underline"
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
										<span class="text-foreground font-semibold">
											Belajar:
											{#if day.study.performed}
												{day.study.topic ?? 'Sesi belajar'}
												{#if day.study.durationMinutes}
													· {day.study.durationMinutes} mnt
												{/if}
											{:else}
												<span class="text-muted-foreground font-normal">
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
													class="text-brand-ink inline-flex items-center gap-1 font-semibold hover:underline"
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
													class="text-brand-ink inline-flex items-center gap-1 font-semibold hover:underline"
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
							<div class="flex flex-wrap gap-1.5">
								{#if day.worship.tahajud}
									<Badge variant="outline" class="text-[11px]">
										<IconCheck stroke={2.5} />
										Tahajud
									</Badge>
								{/if}
								{#if day.worship.dhuha}
									<Badge variant="outline" class="text-[11px]">
										<IconCheck stroke={2.5} />
										Dhuha
									</Badge>
								{/if}
								{#if day.worship.qobliyahSubuh}
									<Badge variant="outline" class="text-[11px]">
										<IconCheck stroke={2.5} />
										Qobliyah
									</Badge>
								{/if}
								{#if day.worship.badiyahIsya}
									<Badge variant="outline" class="text-[11px]">
										<IconCheck stroke={2.5} />
										Ba'diyah
									</Badge>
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
