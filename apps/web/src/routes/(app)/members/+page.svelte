<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconRestore from '@tabler/icons-svelte-runes/icons/restore';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import MemberFormDialog from '#lib/features/members/MemberFormDialog.svelte';
	import OrgChart from '#lib/features/members/OrgChart.svelte';
	import StructureNodeDialog from '#lib/features/members/StructureNodeDialog.svelte';
	import {
		flattenStructure,
		type StructureNode,
	} from '#lib/features/members/tree.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { can } from '#lib/utils/permissions.js';

	const auth = getAuthContext();

	let members = $state<MemberItem[]>([]);
	let structureRoots = $state<StructureNode[]>([]);
	let officers = $derived(flattenStructure(structureRoots));
	let search = $state('');
	let includeDeleted = $state(false);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let memberDialogOpen = $state(false);
	let editingMember = $state<MemberItem | null>(null);
	let nodeDialogOpen = $state(false);
	let editingNode = $state<StructureNode | null>(null);
	let deleteMemberTarget = $state<MemberItem | null>(null);
	let deleteNodeTarget = $state<StructureNode | null>(null);
	let deleting = $state(false);

	let canListAdmin = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'users.list'),
	);
	let canCreateUser = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'users.create'),
	);
	let canUpdateUser = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'users.update'),
	);
	let canDeleteUser = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'users.delete'),
	);
	let canManageStructure = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'users.structure.manage',
		),
	);

	let filteredMembers = $derived.by(() => {
		const keyword = search.trim().toLowerCase();
		if (!keyword) return members;
		return members.filter(
			(item) =>
				item.displayName.toLowerCase().includes(keyword) ||
				item.username.toLowerCase().includes(keyword) ||
				(item.nis?.toLowerCase().includes(keyword) ?? false) ||
				item.positions.some((p) => p.title.toLowerCase().includes(keyword)),
		);
	});

	async function load() {
		loading = true;
		error = null;
		try {
			const [usersRes, structRes] = await Promise.all([
				api.users.get({
					query: {
						limit: 100,
						...(canListAdmin && includeDeleted
							? { includeDeleted: 'true' }
							: {}),
					},
				}),
				api.users.structure.get(),
			]);
			members = unwrapApi(usersRes).data;
			const tree = unwrapApi(structRes).data as StructureNode[];
			structureRoots = Array.isArray(tree) ? tree : [];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Daftar anggota belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function restoreMember(member: MemberItem) {
		try {
			unwrapApi(await api.users({ id: member.id }).patch({ deletedAt: null }));
			toast.success(`${member.displayName} diaktifkan kembali.`);
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal mengaktifkan anggota.',
			);
		}
	}

	async function confirmDeleteMember() {
		if (!deleteMemberTarget) return;
		deleting = true;
		try {
			unwrapApi(await api.users({ id: deleteMemberTarget.id }).delete());
			toast.success(`${deleteMemberTarget.displayName} dinonaktifkan.`);
			deleteMemberTarget = null;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menonaktifkan anggota.',
			);
		} finally {
			deleting = false;
		}
	}

	async function confirmDeleteNode() {
		if (!deleteNodeTarget) return;
		deleting = true;
		try {
			unwrapApi(
				await api.users.structure({ id: deleteNodeTarget.id }).delete(),
			);
			toast.success(`Jabatan "${deleteNodeTarget.title}" dihapus.`);
			deleteNodeTarget = null;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus jabatan.',
			);
		} finally {
			deleting = false;
		}
	}

	onMount(() => {
		void load();
	});

	type MemberItem = Treaty.Data<typeof api.users.get>['data'][number];
</script>

<svelte:head>
	<title>Anggota | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Members"
		title="Struktur & Anggota Kelas"
		desc="Struktur pengurus dan daftar anggota kelas XI RPL"
	>
		<XiRplMascot
			pose="wave"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && members.length === 0}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			<Skeleton class="h-28 w-full rounded-2xl" />
			<Skeleton class="h-28 w-full rounded-2xl" />
			<Skeleton class="h-28 w-full rounded-2xl" />
		</div>
	{:else}
		{#if officers.length > 0 || canManageStructure}
			<section class="flex flex-col gap-4">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<SectionHeader
						title="Struktur Kelas"
						desc="Wali kelas dan jajaran pengurus XI RPL."
					/>
					{#if canManageStructure}
						<Button
							variant="outline"
							size="sm"
							onclick={() => {
								editingNode = null;
								nodeDialogOpen = true;
							}}
						>
							<IconPlus data-icon="inline-start" />
							Tambah
						</Button>
					{/if}
				</div>

				{#if officers.length === 0}
					<Empty.Root class="border-y border-dashed border-border py-8">
						<Empty.Header>
							<Empty.Title>Belum ada struktur kelas</Empty.Title>
						</Empty.Header>
					</Empty.Root>
				{:else}
					<OrgChart
						nodes={structureRoots}
						canManage={canManageStructure}
						onEdit={(node) => {
							editingNode = node;
							nodeDialogOpen = true;
						}}
						onDelete={(node) => (deleteNodeTarget = node)}
					/>
				{/if}
			</section>
		{/if}

		<section class="flex flex-col gap-4">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<SectionHeader
					title="Semua Anggota"
					desc={`${members.length} anggota terdaftar di kelas.`}
				/>
				<div class="flex w-full flex-wrap items-center gap-3 sm:w-auto">
					{#if canListAdmin}
						<label
							for="members-include-deleted"
							class="flex cursor-pointer items-center gap-2 text-xs font-semibold text-muted-foreground"
						>
							<Checkbox
								id="members-include-deleted"
								bind:checked={includeDeleted}
								onCheckedChange={() => void load()}
							/>
							Tampilkan nonaktif
						</label>
					{/if}
					<Input
						type="search"
						bind:value={search}
						placeholder="Cari nama, username, atau NIS..."
						class="w-full sm:w-60"
					/>
					{#if canCreateUser}
						<Button
							size="sm"
							class="hidden md:inline-flex"
							onclick={() => {
								editingMember = null;
								memberDialogOpen = true;
							}}
						>
							<IconPlus data-icon="inline-start" stroke={1.75} />
							Tambah
						</Button>
					{/if}
				</div>
			</div>

			{#if filteredMembers.length === 0}
				<Empty.Root class="border-y border-dashed border-border py-10">
					<Empty.Header>
						<Empty.Media variant="icon"><IconUsers /></Empty.Media>
						<Empty.Title>Anggota tidak ditemukan</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="grid border-y border-border sm:grid-cols-2 lg:grid-cols-3">
					{#each filteredMembers as member (member.id)}
						<div
							class={cn(
								'flex items-center gap-3 border-b border-border/70 px-4 py-3 transition-colors hover:bg-muted/35 sm:odd:border-r sm:odd:border-border/70 lg:odd:border-r-0 lg:not-[:nth-child(3n)]:border-r lg:not-[:nth-child(3n)]:border-border/70',
								member.deletedAt && 'opacity-65',
							)}
						>
							<a
								href={`/u/${member.username}`}
								class="flex min-w-0 flex-1 items-center gap-3"
							>
								<UserAvatar
									name={member.displayName}
									src={member.avatarUrl}
									size="default"
								/>
								<div class="min-w-0 flex-1">
									<div class="flex items-center gap-1.5">
										<p class="truncate text-sm font-semibold text-foreground">
											{member.displayName}
										</p>
										{#if member.deletedAt}
											<span
												class="shrink-0 text-xs font-medium text-danger-ink"
											>
												Nonaktif
											</span>
										{/if}
									</div>
									<p class="truncate text-xs text-muted-foreground">
										@{member.username}
										{#if member.positions[0]}
											· {member.positions[0].title}
										{/if}
									</p>
								</div>
							</a>

							<div class="flex shrink-0 items-center gap-1">
								{#if typeof member.xp === 'number' &&
									!canUpdateUser &&
									!canDeleteUser}
									<span
										class="text-xs font-semibold text-muted-foreground tabular-nums"
									>
										{member.xp} XP
									</span>
								{/if}
								{#if canUpdateUser}
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													type="button"
													variant="ghost"
													size="icon-sm"
													aria-label="Edit anggota"
													onclick={() => {
														editingMember = member;
														memberDialogOpen = true;
													}}
												>
													<IconPencil />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>Edit anggota</Tooltip.Content>
									</Tooltip.Root>
								{/if}
								{#if member.deletedAt && canUpdateUser}
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													type="button"
													variant="ghost"
													size="icon-sm"
													aria-label="Aktifkan kembali"
													onclick={() => restoreMember(member)}
												>
													<IconRestore />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>Aktifkan kembali</Tooltip.Content>
									</Tooltip.Root>
								{:else if !member.deletedAt &&
									canDeleteUser &&
									auth.user?.id !== member.id}
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													type="button"
													variant="ghost"
													size="icon-sm"
													aria-label="Nonaktifkan anggota"
													onclick={() => (deleteMemberTarget = member)}
												>
													<IconTrash />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>Nonaktifkan</Tooltip.Content>
									</Tooltip.Root>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</section>
	{/if}
</div>

{#if canCreateUser}
	<FloatingActionButton
		label="Tambah"
		onclick={() => {
			editingMember = null;
			memberDialogOpen = true;
		}}
	/>
{/if}

<MemberFormDialog
	bind:open={memberDialogOpen}
	member={editingMember}
	onSaved={() => void load()}
/>

<StructureNodeDialog
	bind:open={nodeDialogOpen}
	node={editingNode}
	members={members.filter((m) => !m.deletedAt)}
	allNodes={officers}
	roots={structureRoots}
	onSaved={() => void load()}
/>

<AlertDialog.Root
	open={deleteMemberTarget !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen) deleteMemberTarget = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Nonaktifkan anggota?</AlertDialog.Title>
			<AlertDialog.Description>
				Akun {deleteMemberTarget?.displayName} akan dinonaktifkan (soft-delete)
				dan sesi aktifnya dicabut. Akun masih bisa diaktifkan kembali.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deleting}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={deleting}
				onclick={confirmDeleteMember}
			>
				{#if deleting}
					<Spinner data-icon="inline-start" />
				{/if}
				Nonaktifkan
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root
	open={deleteNodeTarget !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen) deleteNodeTarget = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus jabatan?</AlertDialog.Title>
			<AlertDialog.Description>
				Jabatan "{deleteNodeTarget?.title}" akan dihapus. Jabatan anak tetap
				tersimpan di tingkat atas.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deleting}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={deleting}
				onclick={confirmDeleteNode}
			>
				{#if deleting}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
