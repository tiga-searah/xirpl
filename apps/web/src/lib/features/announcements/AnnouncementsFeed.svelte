<script lang="ts">
	import IconBell from '@tabler/icons-svelte-runes/icons/bell';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';
	import { can } from '#lib/utils/permissions.js';
	import AnnouncementFormDialog from './AnnouncementFormDialog.svelte';
	import type { AnnouncementDetail, AnnouncementItem } from './types.js';

	let { refreshKey = 0 }: { refreshKey?: number } = $props();

	const auth = getAuthContext();
	const gamification = getGamificationContext();

	let items = $state<AnnouncementItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let busyKey = $state<string | null>(null);
	let editing = $state<AnnouncementItem | null>(null);
	let editOpen = $state(false);
	let deleteTarget = $state<AnnouncementItem | null>(null);
	let deleting = $state(false);
	let attendeesOpen = $state(false);
	let attendeesLoading = $state(false);
	let attendeesDetail = $state<AnnouncementDetail | null>(null);

	async function openAttendees(item: AnnouncementItem) {
		attendeesOpen = true;
		attendeesLoading = true;
		attendeesDetail = null;
		try {
			attendeesDetail = unwrapApi(
				await api.announcements({ id: item.id }).get(),
			).data;
		} catch (err) {
			toast.error(
				err instanceof ApiError
					? err.message
					: 'Daftar peserta belum bisa dimuat.',
			);
			attendeesOpen = false;
		} finally {
			attendeesLoading = false;
		}
	}

	let canUpdate = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'announcements.update',
		),
	);
	let canDelete = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'announcements.delete',
		),
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.announcements.get({
				query: { page: 1, limit: 30 },
			});
			items = unwrapApi(response).data as AnnouncementItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Pengumuman belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function toggleTodo(
		announcementId: string,
		todoId: string,
		checked: boolean,
	) {
		busyKey = `${announcementId}:${todoId}`;
		try {
			const result = unwrapApi(
				await api
					.announcements({ id: announcementId })
					.todos({ todoId })
					.patch({ checked }),
			);
			if (result.gamification) gamification.enqueue(result.gamification);
			items = items.map((item) =>
				item.id === announcementId
					? {
							...item,
							todos: item.todos.map((todo) =>
								todo.id === todoId ? { ...todo, checked } : todo,
							),
						}
					: item,
			);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal memperbarui ceklis.',
			);
		} finally {
			busyKey = null;
		}
	}

	async function toggleRsvp(item: AnnouncementItem) {
		busyKey = `rsvp:${item.id}`;
		try {
			const result = unwrapApi(
				await api.announcements({ id: item.id }).rsvp.post(),
			);
			if (result.gamification) gamification.enqueue(result.gamification);
			const payload = result.data as { rsvped: boolean; rsvpCount: number };
			items = items.map((entry) =>
				entry.id === item.id
					? {
							...entry,
							myRsvp: payload.rsvped,
							rsvpCount: payload.rsvpCount,
						}
					: entry,
			);
			toast.success(
				payload.rsvped
					? 'Kamu terdaftar ikut!'
					: 'Konfirmasi kehadiran dibatalkan.',
			);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'RSVP gagal diperbarui.',
			);
		} finally {
			busyKey = null;
		}
	}

	async function handleDelete() {
		if (!deleteTarget) return;
		deleting = true;
		try {
			unwrapApi(await api.announcements({ id: deleteTarget.id }).delete());
			items = items.filter((item) => item.id !== deleteTarget?.id);
			toast.success('Pengumuman dihapus.');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus pengumuman.',
			);
		} finally {
			deleting = false;
			deleteTarget = null;
		}
	}

	onMount(() => {
		void load();
	});

	$effect(() => {
		if (refreshKey > 0) void load();
	});
</script>

<div class="flex flex-col gap-5">
	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	{#if loading && items.length === 0}
		<div class="flex flex-col gap-4">
			<Skeleton class="h-40 w-full rounded-2xl" />
			<Skeleton class="h-40 w-full rounded-2xl" />
		</div>
	{:else if items.length === 0}
		<Empty.Root class="rounded-xl border border-dashed border-border py-12">
			<Empty.Header>
				<Empty.Media variant="icon"><IconBell /></Empty.Media>
				<Empty.Title>Belum ada pengumuman</Empty.Title>
				<Empty.Description>
					Informasi kelas terbaru akan muncul di sini.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="flex flex-col gap-4">
			{#each items as item (item.id)}
				<article
					class="flex flex-col gap-4 border-b border-border py-5 sm:py-6"
				>
					<div class="flex flex-col gap-3">
						<div class="flex items-start justify-between gap-3">
							<div class="flex min-w-0 items-center gap-2.5">
								<UserAvatar
									name={item.creator?.displayName ?? 'XI RPL'}
									src={item.creator?.avatarUrl ?? null}
									size="sm"
								/>
								<div class="min-w-0">
									<p class="truncate text-sm font-semibold text-foreground">
										{item.creator?.displayName ?? 'XI RPL'}
									</p>
									<p class="text-muted-foreground text-xs tabular-nums">
										{formatWibShortDate(item.createdAt)} ·
										{formatWibTime(item.createdAt)} WIB
									</p>
								</div>
							</div>

							{#if canUpdate || canDelete}
								<div class="flex shrink-0 items-center gap-1">
									{#if canUpdate}
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label="Edit pengumuman"
											onclick={() => {
												editing = item;
												editOpen = true;
											}}
										>
											<IconPencil />
										</Button>
									{/if}
									{#if canDelete}
										<Button
											variant="ghost"
											size="icon-sm"
											aria-label="Hapus pengumuman"
											onclick={() => (deleteTarget = item)}
										>
											<IconTrash />
										</Button>
									{/if}
								</div>
							{/if}
						</div>

						<div class="flex flex-col gap-1">
							<h3 class="font-display text-xl font-semibold text-foreground">
								{item.title}
							</h3>
							{#if item.reminderAt}
								<p
									class="text-xs font-medium text-amber-700 tabular-nums dark:text-amber-400"
								>
									Pengingat: {formatWibShortDate(item.reminderAt)} ·
									{formatWibTime(item.reminderAt)} WIB
								</p>
							{/if}
						</div>
					</div>

					<p
						class="whitespace-pre-line text-sm leading-relaxed text-foreground/90"
					>
						{item.content}
					</p>

					{#if item.todos.length > 0}
						<div class="flex flex-col gap-2 border-l-2 border-border pl-4">
							<span class="text-xs font-medium text-muted-foreground">
								Ceklis Persiapan Pribadi
							</span>
							{#each item.todos as todo (todo.id)}
								<label
									for={`todo-${todo.id}`}
									class="flex min-h-10 cursor-pointer items-center gap-2.5 py-1.5 text-sm font-medium text-foreground"
								>
									<Checkbox
										id={`todo-${todo.id}`}
										checked={todo.checked}
										disabled={busyKey === `${item.id}:${todo.id}`}
										onCheckedChange={(checked) =>
											toggleTodo(item.id, todo.id, Boolean(checked))}
									/>
									<span
										class={todo.checked
											? 'text-muted-foreground line-through'
											: ''}
									>
										{todo.label}
									</span>
								</label>
							{/each}
						</div>
					{/if}

					{#if item.rsvpEnabled}
						<div class="flex flex-wrap items-center justify-between gap-2 pt-1">
							<Button
								type="button"
								variant="ghost"
								size="sm"
								class="text-muted-foreground hover:text-foreground tabular-nums"
								onclick={() => openAttendees(item)}
							>
								<IconUsers data-icon="inline-start" />
								{item.rsvpCount} ikut
							</Button>

							{#if can(
								auth.user?.role,
								auth.user?.effectivePermissions,
								'announcements.rsvp',
							)}
								<Button
									variant={item.myRsvp ? 'outline' : 'success'}
									size="sm"
									disabled={busyKey === `rsvp:${item.id}`}
									onclick={() => toggleRsvp(item)}
								>
									{#if busyKey === `rsvp:${item.id}`}
										<Spinner data-icon="inline-start" />
									{:else if item.myRsvp}
										<IconCheck data-icon="inline-start" />
									{/if}
									{item.myRsvp ? 'Sudah Ikut' : 'Ikut'}
								</Button>
							{/if}
						</div>
					{/if}
				</article>
			{/each}
		</div>
	{/if}
</div>

<AnnouncementFormDialog
	bind:open={editOpen}
	announcement={editing}
	onSaved={() => void load()}
/>

<Dialog.Root bind:open={attendeesOpen}>
	<Dialog.Content class="max-h-[80svh] overflow-y-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Daftar Peserta</Dialog.Title>
			<Dialog.Description>
				{attendeesDetail?.title ?? 'Anggota yang mengonfirmasi kehadiran.'}
			</Dialog.Description>
		</Dialog.Header>

		{#if attendeesLoading}
			<div class="flex flex-col gap-2">
				<Skeleton class="h-12 w-full rounded-xl" />
				<Skeleton class="h-12 w-full rounded-xl" />
			</div>
		{:else if !attendeesDetail || attendeesDetail.attendees.length === 0}
			<Empty.Root class="rounded-xl border border-dashed border-border py-8">
				<Empty.Header>
					<Empty.Media variant="icon"><IconUsers /></Empty.Media>
					<Empty.Title>Belum ada peserta</Empty.Title>
				</Empty.Header>
			</Empty.Root>
		{:else}
			<div class="divide-y divide-border">
				{#each attendeesDetail.attendees as attendee (attendee.id)}
					<a
						href={`/u/${attendee.username}`}
						onclick={() => (attendeesOpen = false)}
						class="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/50"
					>
						<UserAvatar
							name={attendee.displayName}
							src={attendee.avatarUrl}
							size="sm"
						/>
						<div class="min-w-0 flex-1">
							<p class="truncate text-sm font-semibold text-foreground">
								{attendee.displayName}
							</p>
							<p class="truncate text-xs text-muted-foreground">
								@{attendee.username}
							</p>
						</div>
						<span
							class="text-muted-foreground text-xs whitespace-nowrap tabular-nums"
						>
							{formatWibShortDate(attendee.rsvpedAt)}
						</span>
					</a>
				{/each}
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<AlertDialog.Root
	open={deleteTarget !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen) deleteTarget = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus pengumuman?</AlertDialog.Title>
			<AlertDialog.Description>
				Pengumuman ini akan dihapus permanen beserta ceklis dan RSVP-nya.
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
