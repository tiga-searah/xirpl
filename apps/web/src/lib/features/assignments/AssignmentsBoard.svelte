<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClipboardList from '@tabler/icons-svelte-runes/icons/clipboard-list';
	import IconExternalLink from '@tabler/icons-svelte-runes/icons/external-link';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconRefresh from '@tabler/icons-svelte-runes/icons/refresh';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';
	import type {
		AssignmentItem,
		AssignmentsListData,
		ClassroomSyncInfo,
		ExternalClassroomItem,
	} from './types.js';

	let { refreshKey = 0 }: { refreshKey?: number } = $props();

	const auth = getAuthContext();
	const gamification = getGamificationContext();

	const STATUS_LABELS: Record<string, string> = {
		all: 'Semua',
		pending: 'Belum',
		done: 'Selesai',
	};
	const SOURCE_LABELS: Record<string, string> = {
		all: 'Semua',
		internal: 'Internal',
		classroom: 'Classroom',
	};

	let statusFilter = $state('all');
	let sourceFilter = $state('all');
	let data = $state<AssignmentsListData | null>(null);
	let loading = $state(true);
	let syncing = $state(false);
	let busyId = $state<string | null>(null);
	let importingId = $state<string | null>(null);
	let error = $state<string | null>(null);

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'assignments.create'),
	);
	let canSubmit = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'assignments.submit'),
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.assignments.get({
				query: {
					limit: 50,
					...(statusFilter !== 'all'
						? { status: statusFilter as 'pending' | 'done' }
						: {}),
					...(sourceFilter !== 'all'
						? { source: sourceFilter as 'internal' | 'classroom' }
						: {}),
				},
			});
			data = unwrapApi(response).data as AssignmentsListData;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Daftar tugas belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function syncClassroom() {
		syncing = true;
		try {
			const response = await api.assignments['sync-classroom'].post();
			const info = unwrapApi(response).data as ClassroomSyncInfo;
			toast.success(info.message ?? 'Sinkronisasi Classroom selesai.');
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Sinkronisasi Classroom gagal.',
			);
		} finally {
			syncing = false;
		}
	}

	async function toggleDone(item: AssignmentItem) {
		const isDone = item.mySubmission?.status === 'done';
		busyId = item.id;
		try {
			const response = isDone
				? await api.assignments({ id: item.id }).done.delete()
				: await api.assignments({ id: item.id }).done.post();
			const result = unwrapApi(response);
			if (result.gamification) gamification.enqueue(result.gamification);
			toast.success(
				isDone
					? 'Status tugas dikembalikan ke belum selesai.'
					: 'Tugas ditandai selesai.',
			);
			await Promise.all([load(), auth.load({ force: true })]);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Status tugas gagal diubah.',
			);
		} finally {
			busyId = null;
		}
	}

	async function importClassroomItem(item: ExternalClassroomItem) {
		importingId = item.classroomItemId;
		try {
			const response = await api.assignments.post({
				title: item.title,
				description: item.description,
				deadline:
					item.deadline instanceof Date
						? item.deadline.toISOString()
						: item.deadline,
				source: 'classroom',
				classroomCourseId: item.classroomCourseId,
				classroomItemId: item.classroomItemId,
				classroomUrl: item.classroomUrl,
				attachments: item.attachments,
			});
			unwrapApi(response);
			toast.success('Tugas Classroom ditambahkan ke kelas.');
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal mengimpor tugas.',
			);
		} finally {
			importingId = null;
		}
	}

	onMount(() => {
		void load();
	});

	$effect(() => {
		if (refreshKey > 0) void load();
	});
</script>

<div class="flex flex-col gap-8">
	<div class="flex items-center justify-between gap-2">
		<div class="flex min-w-0 flex-wrap items-center gap-2">
			<Select.Root
				type="single"
				value={statusFilter}
				onValueChange={(value) => {
					if (!value) return;
					statusFilter = value;
					void load();
				}}
			>
				<Select.Trigger size="sm" aria-label="Filter status">
					Status: {STATUS_LABELS[statusFilter] ?? 'Semua'}
				</Select.Trigger>
				<Select.Content align="start" class="w-40">
					<Select.Item value="all" label="Semua">Semua</Select.Item>
					<Select.Item value="pending" label="Belum">Belum</Select.Item>
					<Select.Item value="done" label="Selesai">Selesai</Select.Item>
				</Select.Content>
			</Select.Root>

			<Select.Root
				type="single"
				value={sourceFilter}
				onValueChange={(value) => {
					if (!value) return;
					sourceFilter = value;
					void load();
				}}
			>
				<Select.Trigger size="sm" aria-label="Filter sumber">
					Sumber: {SOURCE_LABELS[sourceFilter] ?? 'Semua'}
				</Select.Trigger>
				<Select.Content align="start" class="w-44">
					<Select.Item value="all" label="Semua">Semua</Select.Item>
					<Select.Item value="internal" label="Internal">Internal</Select.Item>
					<Select.Item value="classroom" label="Classroom">
						Classroom
					</Select.Item>
				</Select.Content>
			</Select.Root>
		</div>

		<div class="flex shrink-0 items-center gap-2">
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="outline"
							size="icon-sm"
							class="shrink-0"
							disabled={syncing}
							aria-label="Sinkron Classroom"
							onclick={syncClassroom}
						>
							{#if syncing}
								<Spinner />
							{:else}
								<IconRefresh />
							{/if}
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Sinkron Classroom</Tooltip.Content>
			</Tooltip.Root>
			{#if canCreate}
				<Button size="sm" href="/assignments/new" class="hidden md:inline-flex">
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
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	<section class="flex flex-col gap-4">
		{#if loading && !data}
			<div class="flex flex-col gap-3">
				<Skeleton class="h-20 w-full rounded-2xl" />
				<Skeleton class="h-20 w-full rounded-2xl" />
				<Skeleton class="h-20 w-full rounded-2xl" />
			</div>
		{:else if (data?.items.length ?? 0) === 0}
			<Empty.Root class="rounded-xl border border-dashed border-border py-10">
				<Empty.Header>
					<Empty.Media variant="icon"><IconClipboardList /></Empty.Media>
					<Empty.Title>Tidak ada tugas</Empty.Title>
					<Empty.Description>
						Belum ada tugas yang cocok dengan filter saat ini.
					</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else if data}
			<div class="divide-y divide-border border-y border-border">
				{#each data.items as item (item.id)}
					<article
						class="group/assignment relative flex flex-col gap-3 px-2 py-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
					>
						<div class="min-w-0 flex-1">
							<div class="flex min-w-0 flex-wrap items-center gap-2">
								<a
									href={`/assignments/${item.id}`}
									class="font-display min-w-0 max-w-full truncate text-lg font-semibold text-foreground outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring group-hover/assignment:text-brand-ink"
								>
									{item.title}
								</a>
								{#if item.mySubmission?.status === 'done'}
									<Badge variant="success" class="relative z-10 shrink-0">
										Selesai
									</Badge>
								{/if}
							</div>
							<p class="text-muted-foreground mt-1 text-sm tabular-nums">
								<span
									>{item.source === 'classroom'
										? 'Classroom'
										: 'Internal'}</span
								>
								·
								{#if item.deadline}
									Tenggat {formatWibShortDate(item.deadline)} ·
									{formatWibTime(item.deadline)}
								{:else}
									Tanpa tenggat waktu
								{/if}
								{#if item.attachments.length > 0}
									· {item.attachments.length} lampiran
								{/if}
							</p>
						</div>

						<div class="relative z-10 flex shrink-0 items-center gap-2">
							{#if item.source === 'internal' && canSubmit}
								<Button
									variant={item.mySubmission?.status === 'done'
										? 'outline'
										: 'success'}
									size="sm"
									disabled={busyId === item.id}
									onclick={() => toggleDone(item)}
								>
									{#if busyId === item.id}
										<Spinner data-icon="inline-start" />
									{:else}
										<IconCheck data-icon="inline-start" />
									{/if}
									{item.mySubmission?.status === 'done'
										? 'Batal Selesai'
										: 'Selesai'}
								</Button>
							{:else if item.classroomUrl}
								<Button
									variant="outline"
									size="sm"
									href={item.classroomUrl}
									target="_blank"
									rel="noreferrer"
								>
									<IconExternalLink data-icon="inline-start" />
									Buka
								</Button>
							{/if}
						</div>
					</article>
				{/each}
			</div>
		{/if}
	</section>

	{#if data && data.externalClassroom.length > 0}
		<section class="flex flex-col gap-4">
			<SectionHeader
				title="Google Classroom (Belum Diimpor)"
				desc="Tugas aktif dari Classroom milikmu yang belum masuk daftar kelas."
			/>

			<div class="divide-y divide-border border-y border-border">
				{#each data.externalClassroom as item (item.classroomItemId)}
					<article
						class="flex flex-col gap-3 px-2 py-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
					>
						<div class="min-w-0 flex-1">
							<div class="flex min-w-0 flex-wrap items-center gap-2">
								<p
									class="font-display min-w-0 max-w-full truncate text-base font-semibold text-foreground"
								>
									{item.title}
								</p>
								{#if item.myStatus === 'done'}
									<Badge variant="success" class="shrink-0">Diserahkan</Badge>
								{/if}
							</div>
							<p class="text-muted-foreground mt-1 text-sm tabular-nums">
								<span>{item.courseName}</span>
								·
								{#if item.deadline}
									Tenggat {formatWibShortDate(item.deadline)} ·
									{formatWibTime(item.deadline)}
								{:else}
									Tanpa tenggat waktu
								{/if}
							</p>
						</div>

						<div class="flex shrink-0 items-center gap-2">
							<Button
								variant="outline"
								size="sm"
								href={item.classroomUrl}
								target="_blank"
								rel="noreferrer"
							>
								<IconExternalLink data-icon="inline-start" />
								Classroom
							</Button>
							{#if canCreate}
								<Button
									size="sm"
									disabled={importingId === item.classroomItemId}
									onclick={() => importClassroomItem(item)}
								>
									{#if importingId === item.classroomItemId}
										<Spinner data-icon="inline-start" />
									{:else}
										<IconPlus data-icon="inline-start" />
									{/if}
									Impor
								</Button>
							{/if}
						</div>
					</article>
				{/each}
			</div>
		</section>
	{/if}
</div>
