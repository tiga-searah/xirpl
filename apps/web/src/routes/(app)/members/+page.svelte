<script lang="ts">
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconRestore from '@tabler/icons-svelte-runes/icons/restore';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUserPlus from '@tabler/icons-svelte-runes/icons/user-plus';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import MemberFormDialog from '#lib/features/members/MemberFormDialog.svelte';
	import StructureNodeDialog from '#lib/features/members/StructureNodeDialog.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { can } from '#lib/utils/permissions.js';

	const auth = getAuthContext();

	let members = $state<MemberItem[]>([]);
	let officers = $state<StructureNode[]>([]);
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

	function flattenStructure(nodes: StructureNode[]): StructureNode[] {
		const out: StructureNode[] = [];
		for (const node of nodes) {
			out.push(node);
			if (node.children?.length) {
				out.push(...flattenStructure(node.children));
			}
		}
		return out;
	}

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
			officers = Array.isArray(tree) ? flattenStructure(tree) : [];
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

	interface PositionRef {
		id: string;
		title: string;
	}

	interface MemberItem {
		id: string;
		username: string;
		displayName: string;
		nis: string | null;
		role: 'student' | 'teacher' | 'admin';
		avatarUrl: string | null;
		positions: PositionRef[];
		email?: string;
		rfidUid?: string | null;
		xp?: number;
		streakCount?: number;
		deletedAt?: string | Date | null;
	}

	interface StructureNode {
		id: string;
		title: string;
		userId: string | null;
		parentId: string | null;
		order: number;
		user?: {
			username: string;
			displayName: string;
			avatarUrl: string | null;
		} | null;
		children?: StructureNode[];
	}
</script>

<svelte:head>
	<title>Anggota · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-10">
	<PageHero
		pill="Anggota"
		title="Struktur & Anggota Kelas"
		desc="Pengurus kelas, wali kelas, dan seluruh siswa XI RPL beserta profil dan pencapaiannya."
	>
		{#if canCreateUser}
			<Button
				onclick={() => {
					editingMember = null;
					memberDialogOpen = true;
				}}
			>
				<IconUserPlus data-icon="inline-start" />
				Tambah Anggota
			</Button>
		{/if}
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
							Tambah Jabatan
						</Button>
					{/if}
				</div>

				{#if officers.length === 0}
					<Empty.Root
						class="rounded-2xl border-2 border-dashed border-border py-8"
					>
						<Empty.Header>
							<Empty.Title>Belum ada struktur kelas</Empty.Title>
						</Empty.Header>
					</Empty.Root>
				{:else}
					<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{#each officers as node (node.id)}
							<Card.Root class="h-full transition-colors hover:border-brand">
								<Card.Header class="flex flex-row items-center gap-3">
									<a
										href={node.user ? `/users/${node.user.username}` : '#'}
										class="flex min-w-0 flex-1 items-center gap-3"
									>
										<UserAvatar
											name={node.user?.displayName ?? node.title}
											src={node.user?.avatarUrl ?? null}
											size="lg"
										/>
										<div class="min-w-0">
											<Badge class="mb-1">{node.title}</Badge>
											<Card.Title class="truncate text-base">
												{node.user?.displayName ?? 'Belum diisi'}
											</Card.Title>
											{#if node.user}
												<Card.Description class="truncate">
													@{node.user.username}
												</Card.Description>
											{/if}
										</div>
									</a>

									{#if canManageStructure}
										<div class="flex shrink-0 flex-col gap-1">
											<Tooltip.Root>
												<Tooltip.Trigger>
													{#snippet child({ props })}
														<Button
															{...props}
															type="button"
															variant="ghost"
															size="icon-sm"
															aria-label="Edit jabatan"
															onclick={() => {
																editingNode = node;
																nodeDialogOpen = true;
															}}
														>
															<IconPencil />
														</Button>
													{/snippet}
												</Tooltip.Trigger>
												<Tooltip.Content>Edit jabatan</Tooltip.Content>
											</Tooltip.Root>
											<Tooltip.Root>
												<Tooltip.Trigger>
													{#snippet child({ props })}
														<Button
															{...props}
															type="button"
															variant="ghost"
															size="icon-sm"
															aria-label="Hapus jabatan"
															onclick={() => (deleteNodeTarget = node)}
														>
															<IconTrash />
														</Button>
													{/snippet}
												</Tooltip.Trigger>
												<Tooltip.Content>Hapus jabatan</Tooltip.Content>
											</Tooltip.Root>
										</div>
									{/if}
								</Card.Header>
							</Card.Root>
						{/each}
					</div>
				{/if}
			</section>
		{/if}

		<section class="flex flex-col gap-4">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<SectionHeader
					title="Semua Anggota"
					desc={`${members.length} anggota terdaftar di kelas.`}
				/>
				<div class="flex flex-wrap items-center gap-3">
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
						class="w-60"
					/>
				</div>
			</div>

			{#if filteredMembers.length === 0}
				<Empty.Root
					class="rounded-2xl border-2 border-dashed border-border py-10"
				>
					<Empty.Header>
						<Empty.Media variant="icon"><IconUsers /></Empty.Media>
						<Empty.Title>Anggota tidak ditemukan</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each filteredMembers as member (member.id)}
						<Card.Root
							class={cn(
								'h-full transition-colors hover:border-brand',
								member.deletedAt && 'opacity-65',
							)}
						>
							<Card.Header class="flex flex-row items-center gap-3">
								<a
									href={`/users/${member.username}`}
									class="flex min-w-0 flex-1 items-center gap-3"
								>
									<UserAvatar
										name={member.displayName}
										src={member.avatarUrl}
										size="default"
									/>
									<div class="min-w-0 flex-1">
										<div class="flex items-center gap-1.5">
											<Card.Title class="truncate text-base">
												{member.displayName}
											</Card.Title>
											{#if member.deletedAt}
												<Badge variant="destructive">Nonaktif</Badge>
											{/if}
										</div>
										<Card.Description class="truncate">
											@{member.username}
											{#if member.positions[0]}
												· {member.positions[0].title}
											{/if}
										</Card.Description>
									</div>
								</a>

								<div class="flex shrink-0 items-center gap-1">
									{#if typeof member.xp === 'number' &&
										!canUpdateUser &&
										!canDeleteUser}
										<Badge variant="outline" class="tabular-nums">
											{member.xp} XP
										</Badge>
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
							</Card.Header>
						</Card.Root>
					{/each}
				</div>
			{/if}
		</section>
	{/if}
</div>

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
			<AlertDialog.Action disabled={deleting} onclick={confirmDeleteMember}>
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
			<AlertDialog.Action disabled={deleting} onclick={confirmDeleteNode}>
				{#if deleting}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
