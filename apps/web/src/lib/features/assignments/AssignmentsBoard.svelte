<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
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
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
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
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-2">
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="outline" size="sm">
							Status: {STATUS_LABELS[statusFilter] ?? 'Semua'}
							<IconChevronDown data-icon="inline-end" stroke={2} />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start" class="w-40">
					<DropdownMenu.RadioGroup
						value={statusFilter}
						onValueChange={(value) => {
							if (!value) return;
							statusFilter = value;
							void load();
						}}
					>
						<DropdownMenu.RadioItem value="all">Semua</DropdownMenu.RadioItem>
						<DropdownMenu.RadioItem value="pending"
							>Belum</DropdownMenu.RadioItem
						>
						<DropdownMenu.RadioItem value="done"
							>Selesai</DropdownMenu.RadioItem
						>
					</DropdownMenu.RadioGroup>
				</DropdownMenu.Content>
			</DropdownMenu.Root>

			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="outline" size="sm">
							Sumber: {SOURCE_LABELS[sourceFilter] ?? 'Semua'}
							<IconChevronDown data-icon="inline-end" stroke={2} />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start" class="w-44">
					<DropdownMenu.RadioGroup
						value={sourceFilter}
						onValueChange={(value) => {
							if (!value) return;
							sourceFilter = value;
							void load();
						}}
					>
						<DropdownMenu.RadioItem value="all">Semua</DropdownMenu.RadioItem>
						<DropdownMenu.RadioItem value="internal"
							>Internal</DropdownMenu.RadioItem
						>
						<DropdownMenu.RadioItem value="classroom"
							>Classroom</DropdownMenu.RadioItem
						>
					</DropdownMenu.RadioGroup>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</div>

		<Button
			variant="outline"
			size="sm"
			disabled={syncing}
			onclick={syncClassroom}
		>
			{#if syncing}
				<Spinner data-icon="inline-start" />
			{:else}
				<IconRefresh data-icon="inline-start" />
			{/if}
			Sinkron Classroom
		</Button>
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
		<SectionHeader
			title="Tugas Kelas"
			desc="Klik judul untuk melihat detail, lampiran, dan status pengumpulan."
		/>

		{#if loading && !data}
			<div class="flex flex-col gap-3">
				<Skeleton class="h-20 w-full rounded-2xl" />
				<Skeleton class="h-20 w-full rounded-2xl" />
				<Skeleton class="h-20 w-full rounded-2xl" />
			</div>
		{:else if (data?.items.length ?? 0) === 0}
			<Empty.Root
				class="rounded-2xl border-2 border-dashed border-border py-10"
			>
				<Empty.Header>
					<Empty.Media variant="icon"><IconClipboardList /></Empty.Media>
					<Empty.Title>Tidak ada tugas</Empty.Title>
					<Empty.Description>
						Belum ada tugas yang cocok dengan filter saat ini.
					</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else if data}
			<div class="flex flex-col">
				{#each data.items as item, idx (item.id)}
					{#if idx > 0}
						<Separator />
					{/if}
					<article
						class="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
					>
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<a
									href={`/assignments/${item.id}`}
									class="font-display truncate text-lg font-bold text-foreground hover:text-brand-ink"
								>
									{item.title}
								</a>
								<Badge
									variant={item.source === 'classroom'
										? 'secondary'
										: 'outline'}
								>
									{item.source === 'classroom' ? 'Classroom' : 'Internal'}
								</Badge>
								{#if item.mySubmission?.status === 'done'}
									<Badge variant="success">Selesai</Badge>
								{/if}
							</div>
							<p class="text-muted-foreground mt-1 text-sm tabular-nums">
								{#if item.deadline}
									Tenggat {formatWibShortDate(item.deadline)} ·
									{formatWibTime(item.deadline)} WIB
								{:else}
									Tanpa tenggat waktu
								{/if}
								{#if item.attachments.length > 0}
									· {item.attachments.length} lampiran
								{/if}
							</p>
						</div>

						<div class="flex shrink-0 items-center gap-2">
							{#if item.source === 'internal'}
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

			<div class="flex flex-col">
				{#each data.externalClassroom as item, idx (item.classroomItemId)}
					{#if idx > 0}
						<Separator />
					{/if}
					<article
						class="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
					>
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<p
									class="font-display truncate text-base font-bold text-foreground"
								>
									{item.title}
								</p>
								<Badge variant="outline">{item.courseName}</Badge>
								{#if item.myStatus === 'done'}
									<Badge variant="success">Diserahkan</Badge>
								{/if}
							</div>
							<p class="text-muted-foreground mt-1 text-sm tabular-nums">
								{#if item.deadline}
									Tenggat {formatWibShortDate(item.deadline)} ·
									{formatWibTime(item.deadline)} WIB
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
