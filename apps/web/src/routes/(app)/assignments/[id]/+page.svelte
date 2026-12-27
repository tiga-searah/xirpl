<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconExternalLink from '@tabler/icons-svelte-runes/icons/external-link';
	import IconPaperclip from '@tabler/icons-svelte-runes/icons/paperclip';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import MarkdownContent from '#lib/components/shared/MarkdownContent.svelte';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import AssignmentFormDialog from '#lib/features/assignments/AssignmentFormDialog.svelte';
	import type {
		AssignmentItem,
		AssignmentRosterData,
	} from '#lib/features/assignments/types.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const auth = getAuthContext();
	const gamification = getGamificationContext();

	let assignment = $state<AssignmentItem | null>(null);
	let roster = $state<AssignmentRosterData | null>(null);
	let loading = $state(true);
	let busyDone = $state(false);

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.length > 1) {
			window.history.back();
		} else {
			void goto('/assignments');
		}
	}
	let deleting = $state(false);
	let editOpen = $state(false);
	let deleteOpen = $state(false);
	let error = $state<string | null>(null);

	let assignmentId = $derived(page.params.id ?? '');
	let canUpdate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'assignments.update'),
	);
	let canDelete = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'assignments.delete'),
	);
	let canViewRoster = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'assignments.submissions.view',
		),
	);

	async function load(id: string) {
		if (!id) return;
		loading = true;
		error = null;
		try {
			const response = await api.assignments({ id }).get();
			assignment = unwrapApi(response).data as AssignmentItem;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Detail tugas belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function loadRoster(id: string) {
		try {
			const response = await api.assignments({ id }).submissions.get();
			roster = unwrapApi(response).data as AssignmentRosterData;
		} catch {
			roster = null;
		}
	}

	async function toggleDone() {
		if (!assignment) return;
		const isDone = assignment.mySubmission?.status === 'done';
		busyDone = true;
		try {
			const response = isDone
				? await api.assignments({ id: assignment.id }).done.delete()
				: await api.assignments({ id: assignment.id }).done.post();
			const result = unwrapApi(response);
			if (result.gamification) gamification.enqueue(result.gamification);
			toast.success(
				isDone
					? 'Status tugas dikembalikan ke belum selesai.'
					: 'Tugas ditandai selesai.',
			);
			await Promise.all([
				load(assignment.id),
				auth.load({ force: true }),
				canViewRoster ? loadRoster(assignment.id) : Promise.resolve(),
			]);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Status tugas gagal diubah.',
			);
		} finally {
			busyDone = false;
		}
	}

	async function handleDelete() {
		if (!assignment) return;
		deleting = true;
		try {
			unwrapApi(await api.assignments({ id: assignment.id }).delete());
			toast.success('Tugas dihapus.');
			await goto('/assignments');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Tugas gagal dihapus.',
			);
		} finally {
			deleting = false;
			deleteOpen = false;
		}
	}

	$effect(() => {
		void load(assignmentId);
	});

	$effect(() => {
		if (assignmentId && canViewRoster) void loadRoster(assignmentId);
	});
</script>

<svelte:head>
	<title>{assignment?.title ?? 'Detail Tugas'} | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<div class="flex flex-wrap items-center justify-between gap-2">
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

		{#if assignment && (canUpdate || canDelete)}
			<div class="flex items-center gap-2">
				{#if canUpdate}
					<Button variant="outline" size="sm" onclick={() => (editOpen = true)}>
						<IconPencil data-icon="inline-start" />
						Edit
					</Button>
				{/if}
				{#if canDelete}
					<Button
						variant="destructive"
						size="sm"
						onclick={() => (deleteOpen = true)}
					>
						<IconTrash data-icon="inline-start" />
						Hapus
					</Button>
				{/if}
			</div>
		{/if}
	</div>

	{#if loading && !assignment}
		<div class="flex flex-col gap-4">
			<Skeleton class="h-36 w-full rounded-3xl" />
			<Skeleton class="h-44 w-full rounded-2xl" />
		</div>
	{:else if error}
		<Alert.Root variant="destructive">
			<Alert.Title>Tugas tidak dapat dimuat</Alert.Title>
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={() => load(assignmentId)}>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if assignment}
		<article class="flex flex-col gap-6 border-y border-border py-5 sm:py-7">
			<div class="flex flex-col gap-2">
				<div class="flex flex-wrap items-center gap-2.5">
					<span class="text-xs font-medium text-muted-foreground">
						{assignment.source === 'classroom'
							? 'Google Classroom'
							: 'Tugas Internal'}
					</span>
					<span class="text-muted-foreground" aria-hidden="true">·</span>
					{#if assignment.mySubmission?.status === 'done'}
						<Badge variant="success">Selesai</Badge>
					{:else}
						<Badge variant="warning">Belum Selesai</Badge>
					{/if}
					{#if assignment.topic}
						<Badge variant="secondary">{assignment.topic}</Badge>
					{/if}
					{#if assignment.maxPoints !== null}
						<Badge variant="outline" class="tabular-nums">
							{assignment.maxPoints} poin
						</Badge>
					{/if}
				</div>
				<h1
					class="font-display text-2xl font-semibold text-foreground sm:text-3xl"
				>
					{assignment.title}
				</h1>
				<p class="text-muted-foreground text-sm tabular-nums">
					{#if assignment.deadline}
						Tenggat: {formatWibShortDate(assignment.deadline)} ·
						{formatWibTime(assignment.deadline)} WIB
					{:else}
						Tanpa tenggat waktu
					{/if}
				</p>
			</div>

			<div class="flex flex-col gap-5">
				{#if assignment.description}
					<MarkdownContent content={assignment.description} />
				{:else}
					<p class="text-muted-foreground text-sm">
						Tidak ada deskripsi tambahan.
					</p>
				{/if}

				{#if assignment.attachments.length > 0}
					<div class="flex flex-col gap-1.5">
						<h3 class="text-xs font-medium text-muted-foreground">Lampiran</h3>
						<div class="divide-y divide-border border-y border-border">
							{#each assignment.attachments as file (file.url)}
								<a
									href={file.url}
									target="_blank"
									rel="noreferrer"
									class="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/50"
								>
									<span class="flex min-w-0 items-center gap-2">
										<IconPaperclip
											class="size-4 shrink-0 text-muted-foreground"
										/>
										<span class="truncate">{file.title}</span>
									</span>
									<IconExternalLink
										class="size-4 shrink-0 text-muted-foreground"
									/>
								</a>
							{/each}
						</div>
					</div>
				{/if}
			</div>

			<div class="flex flex-wrap gap-2">
				{#if assignment.source === 'internal' &&
					can(
						auth.user?.role,
						auth.user?.effectivePermissions,
						'assignments.submit',
					)}
					<Button
						variant={assignment.mySubmission?.status === 'done'
							? 'outline'
							: 'success'}
						disabled={busyDone}
						onclick={toggleDone}
					>
						{#if busyDone}
							<Spinner data-icon="inline-start" />
						{:else}
							<IconCheck data-icon="inline-start" />
						{/if}
						{assignment.mySubmission?.status === 'done'
							? 'Batalkan Status Selesai'
							: 'Tandai Selesai'}
					</Button>
				{/if}
				{#if assignment.classroomUrl}
					<Button
						variant="outline"
						href={assignment.classroomUrl}
						target="_blank"
						rel="noreferrer"
					>
						<IconExternalLink data-icon="inline-start" />
						Buka di Classroom
					</Button>
				{/if}
			</div>
		</article>

		{#if canViewRoster && roster}
			<section class="flex flex-col gap-4">
				<SectionHeader
					title="Pengumpulan Kelas"
					desc={`${roster.doneCount} dari ${roster.totalStudents} siswa telah menyelesaikan tugas ini.`}
				/>
				<Progress
					value={roster.totalStudents > 0
						? Math.round((roster.doneCount / roster.totalStudents) * 100)
						: 0}
				/>
				<ul
					class="divide-y divide-border overflow-hidden rounded-xl border-2 border-border bg-card md:hidden"
				>
					{#each roster.students as row (row.user.id)}
						<li class="flex items-center justify-between gap-3 px-4 py-3">
							<a
								href={`/u/${row.user.username}`}
								class="flex min-w-0 flex-1 items-center gap-2.5 text-foreground hover:text-brand-ink"
							>
								<UserAvatar
									name={row.user.displayName}
									src={row.user.avatarUrl}
									size="sm"
								/>
								<div class="min-w-0">
									<p class="truncate text-sm font-semibold">
										{row.user.displayName}
									</p>
									{#if row.completedAt}
										<p class="text-muted-foreground text-xs tabular-nums">
											{formatWibShortDate(row.completedAt)} ·
											{formatWibTime(row.completedAt)}
										</p>
									{/if}
								</div>
							</a>
							<Badge
								variant={row.status === 'done' ? 'success' : 'outline'}
								class="shrink-0"
							>
								{row.status === 'done' ? 'Selesai' : 'Belum'}
							</Badge>
						</li>
					{/each}
				</ul>

				<div class="hidden md:block">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head>Siswa</Table.Head>
								<Table.Head>Status</Table.Head>
								<Table.Head>Waktu Selesai</Table.Head>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each roster.students as row (row.user.id)}
								<Table.Row>
									<Table.Cell>
										<a
											href={`/u/${row.user.username}`}
											class="flex items-center gap-2.5 font-semibold text-foreground hover:text-brand-ink"
										>
											<UserAvatar
												name={row.user.displayName}
												src={row.user.avatarUrl}
												size="sm"
											/>
											<span>{row.user.displayName}</span>
										</a>
									</Table.Cell>
									<Table.Cell>
										<Badge
											variant={row.status === 'done' ? 'success' : 'outline'}
										>
											{row.status === 'done' ? 'Selesai' : 'Belum'}
										</Badge>
									</Table.Cell>
									<Table.Cell
										class="text-muted-foreground text-sm tabular-nums"
									>
										{#if row.completedAt}
											{formatWibShortDate(row.completedAt)} ·
											{formatWibTime(row.completedAt)}
										{:else}
											—
										{/if}
									</Table.Cell>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				</div>
			</section>
		{/if}
	{/if}
</div>

<AssignmentFormDialog
	bind:open={editOpen}
	{assignment}
	onSaved={(saved) => {
		assignment = saved;
	}}
/>

<AlertDialog.Root bind:open={deleteOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus tugas ini?</AlertDialog.Title>
			<AlertDialog.Description>
				Tindakan ini akan menghapus tugas beserta data pengumpulannya secara
				permanen.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deleting}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={deleting}
				onclick={handleDelete}
			>
				{#if deleting}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
