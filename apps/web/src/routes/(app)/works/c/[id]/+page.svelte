<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconBook from '@tabler/icons-svelte-runes/icons/book';
	import IconClipboardList from '@tabler/icons-svelte-runes/icons/clipboard-list';
	import IconExternalLink from '@tabler/icons-svelte-runes/icons/external-link';
	import IconMessageQuestion from '@tabler/icons-svelte-runes/icons/message-question';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import GoogleClassroomIcon from '#lib/components/shared/GoogleClassroomIcon.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import {
		type ClassroomWorkDetailData,
		WORK_TYPE_LABELS,
	} from '#lib/features/works/types.js';
	import WorkAttachmentCard from '#lib/features/works/WorkAttachmentCard.svelte';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const RING_RADIUS = 9;
	const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

	let item = $state<ClassroomWorkDetailData | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let encodedId = $derived(page.params.id ?? '');
	let showSideCard = $derived(
		item?.type === 'material' || item?.viewMode === 'student',
	);
	let rosterDoneCount = $derived(
		item?.students.filter((s) => s.status === 'done').length ?? 0,
	);
	let rosterTotalCount = $derived(item?.students.length ?? 0);
	let rosterDashOffset = $derived(
		RING_CIRCUMFERENCE *
			(1 -
				(rosterTotalCount > 0
					? Math.min(1, rosterDoneCount / rosterTotalCount)
					: 0)),
	);

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.length > 1) {
			window.history.back();
		} else {
			void goto('/works');
		}
	}

	async function load(id: string) {
		if (!id) return;
		loading = true;
		error = null;
		try {
			const response = await api.works.classroom({ id }).get();
			item = unwrapApi(response).data as ClassroomWorkDetailData;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Detail Google Classroom belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load(encodedId);
	});
</script>

<Seo
	title={item?.title ?? 'Detail Classroom'}
	description="Detail tugas atau materi Google Classroom XI RPL."
	noindex
/>

<div class="flex flex-col gap-6">
	<div class="flex items-center justify-between gap-2">
		<Button
			variant="ghost"
			size="icon"
			onclick={handleBack}
			aria-label="Kembali"
			title="Kembali"
			class="group/back size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-6"
		>
			<IconArrowLeft
				stroke={2.25}
				class="transition-transform duration-200 ease-out group-hover/back:-translate-x-1"
			/>
		</Button>
	</div>

	{#if loading && !item}
		<div class="grid gap-6 lg:grid-cols-12">
			<Skeleton class="h-64 w-full rounded-2xl lg:col-span-9" />
			<Skeleton class="h-52 w-full rounded-2xl lg:col-span-3" />
		</div>
	{:else if error}
		<Alert.Root variant="destructive">
			<Alert.Title>Classroom tidak dapat dimuat</Alert.Title>
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={() => load(encodedId)}>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if item}
		<div class="grid gap-8 lg:grid-cols-12 lg:items-start">
			<article
				class={showSideCard
					? 'flex min-w-0 flex-col gap-6 lg:col-span-9'
					: 'flex min-w-0 flex-col gap-6 lg:col-span-12'}
			>
				<header class="flex flex-col gap-3 border-b border-border pb-5">
					<div class="flex items-start gap-3.5">
						<div
							class="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground"
						>
							{#if item.type === 'material'}
								<IconBook class="size-5" stroke={1.9} />
							{:else if item.type === 'question'}
								<IconMessageQuestion class="size-5" stroke={1.9} />
							{:else}
								<IconClipboardList class="size-5" stroke={1.9} />
							{/if}
						</div>
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<h1
									class="font-display text-2xl font-semibold text-foreground sm:text-3xl"
								>
									{item.title}
								</h1>
								<Tooltip.Root>
									<Tooltip.Trigger>
										{#snippet child({ props })}
											<span
												{...props}
												class="inline-flex shrink-0 items-center"
											>
												<GoogleClassroomIcon class="size-5 shrink-0" />
											</span>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content>Dari Google Classroom</Tooltip.Content>
								</Tooltip.Root>
							</div>
							<p class="text-muted-foreground mt-1 text-sm tabular-nums">
								{WORK_TYPE_LABELS[item.type]} · {item.courseName}
								{#if item.topicName}
									· {item.topicName}
								{/if}
								{#if item.postedAt}
									· {formatWibShortDate(item.postedAt)}
								{/if}
							</p>
						</div>
					</div>

					{#if item.type !== 'material'}
						<div
							class="flex flex-wrap items-center justify-between gap-2 pl-13.5 text-sm font-medium tabular-nums"
						>
							<span class="text-foreground">
								{item.maxPoints !== null
									? `${item.maxPoints} poin`
									: 'Tanpa poin'}
							</span>
							<span class="text-muted-foreground">
								{#if item.deadline}
									Batas waktu {formatWibShortDate(item.deadline)},
									{formatWibTime(item.deadline)}
								{:else}
									Tanpa batas waktu
								{/if}
							</span>
						</div>
					{/if}
				</header>

				<div class="flex flex-col gap-6">
					{#if item.description}
						<p
							class="whitespace-pre-wrap break-words text-base leading-relaxed text-foreground"
						>
							{item.description}
						</p>
					{:else}
						<p class="text-muted-foreground text-base">
							Tidak ada instruksi tambahan.
						</p>
					{/if}

					{#if item.attachments.length > 0}
						<div class="flex flex-wrap gap-3">
							{#each item.attachments as file (file.url)}
								<WorkAttachmentCard attachment={file} />
							{/each}
						</div>
					{/if}
				</div>
			</article>

			{#if showSideCard}
				<aside class="flex flex-col gap-4 lg:sticky lg:top-20 lg:col-span-3">
					<Card.Root class="rounded-2xl py-2">
						<Card.Header
							class="flex flex-row items-center justify-between gap-2 pb-4"
						>
							<Card.Title class="text-lg font-semibold">
								{item.type === 'material'
									? 'Info Materi'
									: item.viewMode === 'teacher'
										? 'Ringkasan Kelas'
										: 'Tugas kamu'}
							</Card.Title>
							{#if item.type !== 'material' && item.viewMode === 'student'}
								{#if item.grade !== null && item.maxPoints !== null}
									<span
										class="text-sm font-semibold tabular-nums text-foreground"
									>
										{item.grade}/{item.maxPoints}
									</span>
								{:else if item.myStatus === 'done'}
									<span
										class="text-sm font-semibold text-emerald-600 dark:text-emerald-400"
									>
										Diserahkan
									</span>
								{:else}
									<span class="text-muted-foreground text-sm font-semibold">
										Ditugaskan
									</span>
								{/if}
							{/if}
						</Card.Header>
						<Card.Content class="flex flex-col gap-5 pb-5">
							{#if item.type === 'material'}
								<p class="text-muted-foreground text-sm leading-relaxed">
									Materi belajar dari Google Classroom. Buka Classroom untuk
									melihat detail lengkapnya.
								</p>
							{:else if item.viewMode === 'teacher'}
								{#if item.completion}
									<p class="text-sm font-semibold tabular-nums text-foreground">
										{item.completion.doneCount}/{item.completion.totalCount}
										siswa sudah mengumpulkan
									</p>
								{:else}
									<p class="text-muted-foreground text-sm leading-relaxed">
										Data pengumpulan siswa belum tersedia.
									</p>
								{/if}
							{:else if item.myStatus === 'done' && item.completedAt}
								<p
									class="text-muted-foreground text-sm leading-relaxed tabular-nums"
								>
									{item.grade !== null && item.maxPoints !== null
										? 'Dinilai pada '
										: 'Diserahkan pada '}{formatWibShortDate(item.completedAt)},
									{formatWibTime(item.completedAt)}
									{#if item.xpEarned > 0}
										· +{item.xpEarned} XP
									{/if}
								</p>
							{:else}
								<p class="text-muted-foreground text-sm leading-relaxed">
									Pengumpulan dilakukan langsung di Google Classroom.
								</p>
							{/if}

							{#if item.viewMode === 'student' && item.myAttachments.length > 0}
								<div class="flex flex-col gap-2">
									{#each item.myAttachments as file (file.url)}
										<WorkAttachmentCard attachment={file} fullWidth />
									{/each}
								</div>
							{/if}

							<Button
								class="w-full"
								variant="outline"
								href={item.classroomUrl}
								target="_blank"
								rel="noreferrer"
							>
								<IconExternalLink data-icon="inline-start" />
								Buka di Classroom
							</Button>
						</Card.Content>
					</Card.Root>
				</aside>
			{/if}
		</div>

		{#if item.viewMode === 'teacher' &&
			item.type !== 'material' &&
			item.students.length > 0}
			<section
				class={`flex flex-col gap-2 ${item.attachments.length > 0 ? 'mt-6' : ''}`}
			>
				<div class="flex flex-wrap items-center justify-between gap-3">
					<h2
						class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
					>
						Pengumpulan Kelas
					</h2>
					<div class="flex items-center gap-3">
						<div class="flex items-center gap-2 tabular-nums">
							<svg
								viewBox="0 0 24 24"
								class="size-6 -rotate-90"
								aria-hidden="true"
							>
								<circle
									cx="12"
									cy="12"
									r={RING_RADIUS}
									fill="none"
									stroke="currentColor"
									stroke-width="2.5"
									class="text-muted"
								/>
								<circle
									cx="12"
									cy="12"
									r={RING_RADIUS}
									fill="none"
									stroke="currentColor"
									stroke-width="2.5"
									stroke-linecap="round"
									stroke-dasharray={RING_CIRCUMFERENCE}
									stroke-dashoffset={rosterDashOffset}
									class="text-emerald-500 transition-[stroke-dashoffset] duration-300"
								/>
							</svg>
							<span class="text-sm font-semibold text-foreground">
								{rosterDoneCount}/{rosterTotalCount}
							</span>
						</div>
						<Button
							variant="outline"
							href={item.classroomUrl}
							target="_blank"
							rel="noreferrer"
						>
							<IconExternalLink data-icon="inline-start" />
							Buka di Classroom
						</Button>
					</div>
				</div>
				<div class="flex flex-col divide-y divide-border/60">
					{#each item.students as row (row.userId)}
						{#if row.username}
							<a
								href={`/u/${row.username}`}
								class="group flex items-center justify-between gap-4 rounded-xl px-2 py-3.5 transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							>
								<div class="flex min-w-0 items-center gap-3.5">
									<UserAvatar
										name={row.displayName}
										src={row.avatarUrl}
										size="sm"
									/>
									<div class="min-w-0">
										<p
											class="truncate text-[15px] font-semibold text-foreground group-hover:text-brand-ink"
										>
											{row.displayName}
										</p>
										<p class="text-muted-foreground truncate text-xs">
											@{row.username}{row.isLate ? ' · Terlambat' : ''}
										</p>
									</div>
								</div>

								<div
									class="flex shrink-0 flex-col items-end text-right tabular-nums"
								>
									{#if row.grade !== null && item.maxPoints !== null}
										<span class="text-sm font-semibold text-foreground">
											{row.grade}/{item.maxPoints}
										</span>
									{:else}
										<span
											class={row.status === 'done'
												? 'text-sm font-semibold text-emerald-600 dark:text-emerald-400'
												: 'text-muted-foreground text-sm font-medium'}
										>
											{row.status === 'done' ? 'Diserahkan' : 'Ditugaskan'}
										</span>
									{/if}
									{#if row.status === 'done' && row.completedAt}
										<span class="text-muted-foreground text-xs">
											{row.grade !== null && item.maxPoints !== null
												? 'Dinilai pada '
												: 'pada '}{formatWibShortDate(row.completedAt)},
											{formatWibTime(row.completedAt)}
										</span>
									{/if}
								</div>
							</a>
						{:else}
							<div class="flex items-center justify-between gap-4 px-2 py-3.5">
								<div class="flex min-w-0 items-center gap-3.5">
									<UserAvatar
										name={row.displayName}
										src={row.avatarUrl}
										size="sm"
									/>
									<div class="min-w-0">
										<p
											class="truncate text-[15px] font-semibold text-foreground"
										>
											{row.displayName}
										</p>
										{#if row.isLate}
											<p class="text-muted-foreground text-xs">Terlambat</p>
										{/if}
									</div>
								</div>

								<div
									class="flex shrink-0 flex-col items-end text-right tabular-nums"
								>
									{#if row.grade !== null && item.maxPoints !== null}
										<span class="text-sm font-semibold text-foreground">
											{row.grade}/{item.maxPoints}
										</span>
									{:else}
										<span
											class={row.status === 'done'
												? 'text-sm font-semibold text-emerald-600 dark:text-emerald-400'
												: 'text-muted-foreground text-sm font-medium'}
										>
											{row.status === 'done' ? 'Diserahkan' : 'Ditugaskan'}
										</span>
									{/if}
									{#if row.status === 'done' && row.completedAt}
										<span class="text-muted-foreground text-xs">
											{row.grade !== null && item.maxPoints !== null
												? 'Dinilai pada '
												: 'pada '}{formatWibShortDate(row.completedAt)},
											{formatWibTime(row.completedAt)}
										</span>
									{/if}
								</div>
							</div>
						{/if}
					{/each}
				</div>
			</section>
		{/if}
	{/if}
</div>
