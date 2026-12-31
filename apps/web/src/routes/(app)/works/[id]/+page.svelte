<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconBook from '@tabler/icons-svelte-runes/icons/book';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClipboardList from '@tabler/icons-svelte-runes/icons/clipboard-list';
	import IconMessageQuestion from '@tabler/icons-svelte-runes/icons/message-question';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import MarkdownContent from '#lib/components/shared/MarkdownContent.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import AssignmentFormDialog from '#lib/features/works/AssignmentFormDialog.svelte';
	import AssignmentRosterSection from '#lib/features/works/AssignmentRosterSection.svelte';
	import {
		type AssignmentItem,
		type AssignmentRosterData,
		WORK_TYPE_LABELS,
	} from '#lib/features/works/types.js';
	import WorkAttachmentCard from '#lib/features/works/WorkAttachmentCard.svelte';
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
	let rosterLoading = $state(false);
	let loading = $state(true);
	let busyDone = $state(false);
	let deleting = $state(false);
	let editOpen = $state(false);
	let deleteOpen = $state(false);
	let error = $state<string | null>(null);

	let assignmentId = $derived(page.params.id ?? '');
	let canUpdate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'works.update'),
	);
	let canDelete = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'works.delete'),
	);
	let canSubmit = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'works.submit'),
	);
	let canViewRoster = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'works.class.view'),
	);
	let showSideCard = $derived(assignment?.type === 'material' || canSubmit);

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
			const response = await api.works({ id }).get();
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
		rosterLoading = true;
		try {
			const response = await api.works({ id }).submissions.get();
			roster = unwrapApi(response).data as AssignmentRosterData;
		} catch {
			roster = null;
		} finally {
			rosterLoading = false;
		}
	}

	async function toggleDone() {
		if (!assignment) return;
		const isDone = assignment.mySubmission?.status === 'done';
		busyDone = true;
		try {
			const response = isDone
				? await api.works({ id: assignment.id }).done.delete()
				: await api.works({ id: assignment.id }).done.post();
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
			unwrapApi(await api.works({ id: assignment.id }).delete());
			toast.success('Tugas dihapus.');
			await goto('/works');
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
		if (assignmentId && canViewRoster && assignment?.type !== 'material') {
			void loadRoster(assignmentId);
		}
	});
</script>

<Seo
	title={assignment?.title ?? 'Detail Tugas'}
	description="Detail tugas kelas XI RPL SMK N 1 Kandeman."
	noindex
/>

<div class="flex flex-col gap-6">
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
					<Button variant="outline" onclick={() => (editOpen = true)}>
						<IconPencil data-icon="inline-start" />
						Edit
					</Button>
				{/if}
				{#if canDelete}
					<Button variant="destructive" onclick={() => (deleteOpen = true)}>
						<IconTrash data-icon="inline-start" />
						Hapus
					</Button>
				{/if}
			</div>
		{/if}
	</div>

	{#if loading && !assignment}
		<div class="grid gap-6 lg:grid-cols-12">
			<Skeleton class="h-64 w-full rounded-2xl lg:col-span-9" />
			<Skeleton class="h-52 w-full rounded-2xl lg:col-span-3" />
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
							{#if assignment.type === 'material'}
								<IconBook class="size-5" stroke={1.9} />
							{:else if assignment.type === 'question'}
								<IconMessageQuestion class="size-5" stroke={1.9} />
							{:else}
								<IconClipboardList class="size-5" stroke={1.9} />
							{/if}
						</div>
						<div class="min-w-0 flex-1">
							<h1
								class="font-display text-2xl font-semibold text-foreground sm:text-3xl"
							>
								{assignment.title}
							</h1>
							<p class="text-muted-foreground mt-1 text-sm tabular-nums">
								{WORK_TYPE_LABELS[assignment.type]}
								{#if assignment.topic}
									· {assignment.topic}
								{/if}
								· {formatWibShortDate(assignment.createdAt)}
							</p>
						</div>
					</div>

					{#if assignment.type !== 'material'}
						<div
							class="flex flex-wrap items-center justify-between gap-2 pl-13.5 text-sm font-medium tabular-nums"
						>
							<span class="text-foreground">
								{assignment.maxPoints !== null
									? `${assignment.maxPoints} poin`
									: 'Tanpa poin'}
							</span>
							<span class="text-muted-foreground">
								{#if assignment.deadline}
									Batas waktu {formatWibShortDate(assignment.deadline)},
									{formatWibTime(assignment.deadline)}
								{:else}
									Tanpa batas waktu
								{/if}
							</span>
						</div>
					{/if}
				</header>

				<div class="flex flex-col gap-6">
					{#if assignment.description}
						<MarkdownContent
							content={assignment.description}
							size="base"
							class="leading-relaxed"
						/>
					{:else}
						<p class="text-muted-foreground text-base">
							Tidak ada instruksi tambahan.
						</p>
					{/if}

					{#if assignment.attachments.length > 0}
						<div class="flex flex-wrap gap-3">
							{#each assignment.attachments as file (file.url)}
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
								{assignment.type === 'material' ? 'Info Materi' : 'Tugas kamu'}
							</Card.Title>
							{#if assignment.type !== 'material'}
								{#if assignment.mySubmission?.status === 'done'}
									<span
										class="text-sm font-semibold text-emerald-600 dark:text-emerald-400"
									>
										Selesai
									</span>
								{:else}
									<span class="text-muted-foreground text-sm font-semibold">
										Belum
									</span>
								{/if}
							{/if}
						</Card.Header>
						<Card.Content class="flex flex-col gap-5 pb-5">
							{#if assignment.type === 'material'}
								<p class="text-muted-foreground text-sm leading-relaxed">
									Materi belajar ini hanya untuk dibaca dan tidak perlu
									dikumpulkan.
								</p>
							{:else if assignment.mySubmission?.status === 'done' &&
								assignment.mySubmission.completedAt}
								<p
									class="text-muted-foreground text-sm leading-relaxed tabular-nums"
								>
									Selesai pada
									{formatWibShortDate(assignment.mySubmission.completedAt)},
									{formatWibTime(assignment.mySubmission.completedAt)}
									{#if assignment.mySubmission.xpEarned > 0}
										· +{assignment.mySubmission.xpEarned} XP
									{/if}
								</p>
							{:else}
								<p class="text-muted-foreground text-sm leading-relaxed">
									Tandai selesai setelah kamu mengerjakan
									{assignment.type === 'question' ? 'pertanyaan' : 'tugas'} ini.
								</p>
							{/if}

							{#if assignment.type !== 'material' && canSubmit}
								<Button
									class="w-full"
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
										? 'Batalkan Selesai'
										: 'Tandai Selesai'}
								</Button>
							{/if}
						</Card.Content>
					</Card.Root>
				</aside>
			{/if}
		</div>
	{/if}

	{#if canViewRoster && assignment?.type !== 'material'}
		<AssignmentRosterSection
			{roster}
			loading={rosterLoading}
			extraTopSpace={(assignment?.attachments.length ?? 0) > 0}
		/>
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
