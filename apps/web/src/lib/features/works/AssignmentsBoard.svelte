<script lang="ts">
	import IconBook from '@tabler/icons-svelte-runes/icons/book';
	import IconClipboardList from '@tabler/icons-svelte-runes/icons/clipboard-list';
	import IconExternalLink from '@tabler/icons-svelte-runes/icons/external-link';
	import IconMessageQuestion from '@tabler/icons-svelte-runes/icons/message-question';
	import IconPaperclip from '@tabler/icons-svelte-runes/icons/paperclip';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconRefresh from '@tabler/icons-svelte-runes/icons/refresh';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { API_BASE_URL, api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import FilterClearButton from '#lib/components/shared/FilterClearButton.svelte';
	import FilterPill, {
		type FilterPillOption,
	} from '#lib/components/shared/FilterPill.svelte';
	import GoogleClassroomIcon from '#lib/components/shared/GoogleClassroomIcon.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';
	import {
		type AssignmentItem,
		type AssignmentsListData,
		type ClassroomFeedData,
		type ClassroomWorkItem,
		encodeClassroomKey,
		type WorkType,
	} from './types.js';

	type UnifiedWorkRow = {
		kind: 'internal' | 'classroom';
		key: string;
		href: string;
		topic: string;
		type: WorkType;
		title: string;
		subtitle: string;
		statusLabel: string | null;
		statusTone: 'done' | 'graded' | 'muted';
		isLate: boolean;
		attachmentCount: number;
		createdMs: number;
	};

	const CLASSROOM_CACHE_KEY = 'classroom-feed-cache-v3';
	const DISMISS_CONNECT_KEY = 'classroom-connect-dismissed';
	const DISMISS_NOT_ENROLLED_KEY = 'classroom-not-enrolled-dismissed';

	let { refreshKey = 0 }: { refreshKey?: number } = $props();

	const auth = getAuthContext();

	let statusFilter = $state('all');
	let typeFilter = $state('all');
	let sourceFilter = $state('all');
	let internalData = $state<AssignmentsListData | null>(null);
	let classroomFeed = $state<ClassroomFeedData | null>(null);
	let loadingInternal = $state(true);
	let refreshingClassroom = $state(false);
	let error = $state<string | null>(null);
	let connectDismissed = $state(false);
	let notEnrolledDismissed = $state(false);

	let classroomConnectUrl = `${API_BASE_URL}/auth/google?classroom=true&redirect_to=${encodeURIComponent('/works')}`;

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'works.create'),
	);

	function toInternalRow(item: AssignmentItem): UnifiedWorkRow {
		const isDone = item.mySubmission?.status === 'done';
		const isLate = Boolean(
			isDone &&
				item.mySubmission?.completedAt &&
				item.deadline &&
				new Date(item.mySubmission.completedAt).getTime() >
					new Date(item.deadline).getTime(),
		);
		let subtitle = '';
		if (item.type === 'material') {
			subtitle = `Diposting ${formatWibShortDate(item.createdAt)}`;
		} else if (item.deadline) {
			subtitle = `Batas waktu ${formatWibShortDate(item.deadline)}, ${formatWibTime(item.deadline)}`;
		} else {
			subtitle = 'Tanpa batas waktu';
		}

		return {
			kind: 'internal',
			key: `internal:${item.id}`,
			href: `/works/${item.id}`,
			topic: item.topic?.trim() || 'Tanpa Topik',
			type: item.type,
			title: item.title,
			subtitle,
			statusLabel:
				item.type === 'material' ? null : isDone ? 'Selesai' : 'Belum',
			statusTone: isDone ? 'done' : 'muted',
			isLate,
			attachmentCount: item.attachments.length,
			createdMs: new Date(item.createdAt).getTime() || 0,
		};
	}

	function toClassroomRow(item: ClassroomWorkItem): UnifiedWorkRow {
		let subtitle = '';
		if (item.type === 'material') {
			subtitle = item.postedAt
				? `Diposting ${formatWibShortDate(item.postedAt)}`
				: item.courseName;
		} else if (item.deadline) {
			subtitle = `Batas waktu ${formatWibShortDate(item.deadline)}, ${formatWibTime(item.deadline)}`;
		} else {
			subtitle = 'Tanpa batas waktu';
		}

		let statusLabel: string | null = null;
		let statusTone: 'done' | 'graded' | 'muted' = 'muted';
		const isLate = Boolean(item.viewMode === 'student' && item.isLate);
		if (item.type !== 'material') {
			if (item.viewMode === 'student') {
				if (item.grade !== null && item.maxPoints !== null) {
					statusLabel = `${item.grade}/${item.maxPoints}`;
					statusTone = 'graded';
				} else if (item.myStatus === 'done') {
					statusLabel = 'Diserahkan';
					statusTone = 'done';
				} else {
					statusLabel = 'Ditugaskan';
				}
			} else if (item.completion) {
				statusLabel = `${item.completion.doneCount}/${item.completion.totalCount} selesai`;
			}
		}

		return {
			kind: 'classroom',
			key: `classroom:${item.classroomCourseId}:${item.classroomItemId}`,
			href: `/works/c/${encodeClassroomKey(item.classroomCourseId, item.classroomItemId)}`,
			topic: item.topicName?.trim() || 'Tanpa Topik',
			type: item.type,
			title: item.title,
			subtitle,
			statusLabel,
			statusTone,
			isLate,
			attachmentCount: item.attachments.length,
			createdMs: item.postedAt ? new Date(item.postedAt).getTime() || 0 : 0,
		};
	}

	let topicGroups = $derived.by(() => {
		const rows: UnifiedWorkRow[] = [];

		if (sourceFilter !== 'classroom') {
			for (const item of internalData?.items ?? []) {
				rows.push(toInternalRow(item));
			}
		}

		if (sourceFilter !== 'internal') {
			for (const item of classroomFeed?.items ?? []) {
				if (typeFilter !== 'all' && item.type !== typeFilter) continue;
				if (statusFilter !== 'all') {
					if (item.type === 'material') continue;
					if (item.viewMode === 'student' && item.myStatus !== statusFilter) {
						continue;
					}
				}
				rows.push(toClassroomRow(item));
			}
		}

		const groups = new Map<string, UnifiedWorkRow[]>();
		for (const row of rows) {
			const list = groups.get(row.topic) ?? [];
			list.push(row);
			groups.set(row.topic, list);
		}

		return [...groups.entries()]
			.sort(([a], [b]) => {
				if (a === 'Tanpa Topik') return -1;
				if (b === 'Tanpa Topik') return 1;
				return a.localeCompare(b);
			})
			.map(
				([topicName, groupRows]) =>
					[
						topicName,
						[...groupRows].sort((a, b) => b.createdMs - a.createdMs),
					] as const,
			);
	});

	function readClassroomCache(): ClassroomFeedData | null {
		if (typeof sessionStorage === 'undefined' || !auth.user?.id) return null;
		try {
			const raw = sessionStorage.getItem(
				`${CLASSROOM_CACHE_KEY}:${auth.user.id}`,
			);
			if (!raw) return null;
			return JSON.parse(raw) as ClassroomFeedData;
		} catch {
			return null;
		}
	}

	function writeClassroomCache(data: ClassroomFeedData) {
		if (typeof sessionStorage === 'undefined' || !auth.user?.id) return;
		try {
			sessionStorage.setItem(
				`${CLASSROOM_CACHE_KEY}:${auth.user.id}`,
				JSON.stringify(data),
			);
		} catch {
			// Ignore quota/storage errors.
		}
	}

	async function loadInternal() {
		loadingInternal = true;
		error = null;
		try {
			const response = await api.works.get({
				query: {
					limit: 50,
					...(statusFilter !== 'all'
						? { status: statusFilter as 'pending' | 'done' }
						: {}),
					...(typeFilter !== 'all'
						? { type: typeFilter as 'assignment' | 'question' | 'material' }
						: {}),
				},
			});
			internalData = unwrapApi(response).data as AssignmentsListData;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Daftar tugas belum bisa dimuat.';
		} finally {
			loadingInternal = false;
		}
	}

	async function loadClassroom(force = false) {
		if (force) refreshingClassroom = true;
		try {
			const response = await api.works.classroom.get({
				query: force ? { refresh: true } : {},
			});
			const next = unwrapApi(response).data as ClassroomFeedData;
			classroomFeed = next;
			if (next.status === 'ok') {
				writeClassroomCache(next);
			}
			if (force && next.status === 'ok') {
				toast.success('Data Classroom diperbarui.');
			} else if (force && next.message) {
				toast.error(next.message);
			}
		} catch {
			// Keep internal works visible even if Classroom fails transiently.
		} finally {
			refreshingClassroom = false;
		}
	}

	const STATUS_OPTIONS: readonly FilterPillOption[] = [
		{ value: 'all', label: 'Semua status' },
		{ value: 'pending', label: 'Belum' },
		{ value: 'done', label: 'Selesai' },
	];

	const TYPE_OPTIONS: readonly FilterPillOption[] = [
		{ value: 'all', label: 'Semua jenis' },
		{ value: 'assignment', label: 'Tugas' },
		{ value: 'question', label: 'Pertanyaan' },
		{ value: 'material', label: 'Materi' },
	];

	const SOURCE_OPTIONS: readonly FilterPillOption[] = [
		{ value: 'all', label: 'Semua sumber' },
		{ value: 'internal', label: 'Internal' },
		{ value: 'classroom', label: 'Classroom' },
	];

	let hasActiveFilters = $derived(
		statusFilter !== 'all' || typeFilter !== 'all' || sourceFilter !== 'all',
	);

	function resetFilters() {
		statusFilter = 'all';
		typeFilter = 'all';
		sourceFilter = 'all';
		void loadInternal();
	}

	function readDismissed(baseKey: string): boolean {
		if (typeof localStorage === 'undefined' || !auth.user?.id) return false;
		try {
			return localStorage.getItem(`${baseKey}:${auth.user.id}`) === '1';
		} catch {
			return false;
		}
	}

	function dismissBanner(baseKey: string) {
		if (baseKey === DISMISS_CONNECT_KEY) connectDismissed = true;
		if (baseKey === DISMISS_NOT_ENROLLED_KEY) notEnrolledDismissed = true;
		if (typeof localStorage === 'undefined' || !auth.user?.id) return;
		try {
			localStorage.setItem(`${baseKey}:${auth.user.id}`, '1');
		} catch {
			// Ignore storage errors.
		}
	}

	onMount(() => {
		connectDismissed = readDismissed(DISMISS_CONNECT_KEY);
		notEnrolledDismissed = readDismissed(DISMISS_NOT_ENROLLED_KEY);
		const cached = readClassroomCache();
		if (cached) classroomFeed = cached;
		void Promise.all([loadInternal(), loadClassroom(false)]);
	});

	$effect(() => {
		if (refreshKey > 0) void loadInternal();
	});
</script>

<div class="flex flex-col gap-8">
	<div class="flex items-center justify-between gap-2">
		<div class="flex min-w-0 flex-wrap items-center gap-2">
			{#if hasActiveFilters}
				<FilterClearButton onclick={resetFilters} />
			{/if}
			<FilterPill
				label="Status"
				options={STATUS_OPTIONS}
				bind:value={statusFilter}
				onChange={() => void loadInternal()}
			/>
			<FilterPill
				label="Jenis"
				options={TYPE_OPTIONS}
				bind:value={typeFilter}
				onChange={() => void loadInternal()}
			/>
			<FilterPill
				label="Sumber"
				options={SOURCE_OPTIONS}
				bind:value={sourceFilter}
			/>
		</div>

		<div class="flex shrink-0 items-center gap-2">
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="outline"
							size="icon"
							class="shrink-0"
							disabled={refreshingClassroom}
							aria-label="Muat ulang Classroom"
							onclick={() => void loadClassroom(true)}
						>
							{#if refreshingClassroom}
								<Spinner />
							{:else}
								<IconRefresh />
							{/if}
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Muat ulang Classroom</Tooltip.Content>
			</Tooltip.Root>
			{#if canCreate}
				<Button href="/works/new" class="hidden md:inline-flex">
					<IconPlus data-icon="inline-start" stroke={1.75} />
					Tambah
				</Button>
			{/if}
		</div>
	</div>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Title>Gagal memuat tugas</Alert.Title>
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={loadInternal}>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	{#if classroomFeed &&
		(classroomFeed.status === 'no_oauth' ||
			classroomFeed.status === 'not_connected') &&
		!connectDismissed}
		<div
			class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-4 py-3.5 sm:px-5"
		>
			<div class="flex min-w-0 items-center gap-3.5">
				<span
					class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted"
				>
					<GoogleClassroomIcon class="size-5" />
				</span>
				<div class="min-w-0">
					<p class="text-sm font-semibold text-foreground">Google Classroom</p>
					<p class="text-xs text-muted-foreground">
						Hubungkan dengan Classroom untuk melihat tugas-tugasnya di sini.
					</p>
				</div>
			</div>
			<div class="flex shrink-0 items-center gap-1.5">
				<Button href={classroomConnectUrl} size="sm">Hubungkan</Button>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Sembunyikan"
					onclick={() => dismissBanner(DISMISS_CONNECT_KEY)}
				>
					<IconX class="size-4" stroke={2} />
				</Button>
			</div>
		</div>
	{:else if classroomFeed &&
		classroomFeed.status === 'not_enrolled' &&
		!notEnrolledDismissed}
		<div
			class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card px-4 py-3.5 sm:px-5"
		>
			<div class="flex min-w-0 items-center gap-3.5">
				<span
					class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted"
				>
					<GoogleClassroomIcon class="size-5" />
				</span>
				<div class="min-w-0">
					<p class="text-sm font-semibold text-foreground">
						Kelas Tidak Ditemukan
					</p>
					<p class="text-xs text-muted-foreground">
						Kamu belum bergabung ke kelas Google Classroom ini.
					</p>
				</div>
			</div>
			<div class="flex shrink-0 items-center gap-1.5">
				{#if classroomFeed.joinUrl && auth.user?.role === 'student'}
					<Button
						href={classroomFeed.joinUrl}
						target="_blank"
						rel="noopener noreferrer"
						size="sm"
					>
						Gabung kelas
						<IconExternalLink data-icon="inline-end" stroke={1.75} />
					</Button>
				{/if}
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Sembunyikan"
					onclick={() => dismissBanner(DISMISS_NOT_ENROLLED_KEY)}
				>
					<IconX class="size-4" stroke={2} />
				</Button>
			</div>
		</div>
	{:else if classroomFeed &&
		classroomFeed.status !== 'ok' &&
		classroomFeed.status !== 'no_oauth' &&
		classroomFeed.status !== 'not_connected' &&
		classroomFeed.status !== 'not_enrolled' &&
		classroomFeed.message}
		<Alert.Root>
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span class="flex items-center gap-2">
					<GoogleClassroomIcon class="size-4 shrink-0" />
					<span>{classroomFeed.message}</span>
				</span>
				<Button
					variant="outline"
					size="sm"
					onclick={() => void loadClassroom(true)}
				>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	<section class="flex flex-col gap-6">
		{#if loadingInternal && !internalData && !classroomFeed}
			<div class="flex flex-col gap-3">
				<Skeleton class="h-16 w-full rounded-2xl" />
				<Skeleton class="h-16 w-full rounded-2xl" />
				<Skeleton class="h-16 w-full rounded-2xl" />
			</div>
		{:else if topicGroups.length === 0}
			<Empty.Root class="rounded-xl border border-dashed border-border py-10">
				<Empty.Header>
					<Empty.Media variant="icon"><IconClipboardList /></Empty.Media>
					<Empty.Title>Tidak ada tugas</Empty.Title>
					<Empty.Description>
						Belum ada tugas atau materi yang cocok dengan filter saat ini.
					</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else}
			{#each topicGroups as [topicName, rows] (topicName)}
				<div class="flex flex-col">
					{#if topicName !== 'Tanpa Topik'}
						<h2
							class="font-display border-b border-border pb-2.5 text-xl font-semibold uppercase tracking-wide text-foreground"
						>
							{topicName}
						</h2>
					{/if}
					<div class="flex flex-col divide-y divide-border/60">
						{#each rows as row (row.key)}
							<a
								href={row.href}
								class="group flex items-center gap-4 rounded-xl px-2 py-3.5 transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							>
								<div
									class="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-foreground"
								>
									{#if row.type === 'material'}
										<IconBook class="size-5" stroke={1.9} />
									{:else if row.type === 'question'}
										<IconMessageQuestion class="size-5" stroke={1.9} />
									{:else}
										<IconClipboardList class="size-5" stroke={1.9} />
									{/if}
								</div>

								<div class="min-w-0 flex-1">
									<div class="flex min-w-0 items-center gap-1.5">
										<p
											class="truncate text-base font-semibold text-foreground group-hover:text-brand-ink"
										>
											{row.title}
										</p>
										{#if row.kind === 'classroom'}
											<Tooltip.Root>
												<Tooltip.Trigger>
													{#snippet child({ props })}
														<span
															{...props}
															class="inline-flex shrink-0 items-center"
														>
															<GoogleClassroomIcon class="size-4.5 shrink-0" />
														</span>
													{/snippet}
												</Tooltip.Trigger>
												<Tooltip.Content>Dari Google Classroom</Tooltip.Content>
											</Tooltip.Root>
										{/if}
									</div>
									<p
										class="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-2 text-sm tabular-nums"
									>
										<span>{row.subtitle}</span>
										{#if row.attachmentCount > 0}
											<span class="inline-flex items-center gap-0.5">
												<IconPaperclip class="size-3.5 shrink-0" stroke={2} />
												{row.attachmentCount}
											</span>
										{/if}
									</p>
								</div>

								{#if row.statusLabel}
									<div
										class="flex shrink-0 flex-col items-end text-right tabular-nums"
									>
										<span
											class={row.statusTone === 'done'
												? 'text-sm font-semibold text-emerald-600 dark:text-emerald-400'
												: row.statusTone === 'graded'
													? 'text-sm font-semibold text-foreground'
													: 'text-muted-foreground text-sm font-medium'}
										>
											{row.statusLabel}
										</span>
										{#if row.isLate}
											<span class="text-muted-foreground text-xs">
												Terlambat
											</span>
										{/if}
									</div>
								{/if}
							</a>
						{/each}
					</div>
				</div>
			{/each}
		{/if}
	</section>
</div>
