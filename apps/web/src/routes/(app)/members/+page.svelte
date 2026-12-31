<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import FloatingActionButton from '#lib/components/shared/FloatingActionButton.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import MemberFormDialog from '#lib/features/members/MemberFormDialog.svelte';
	import MembersGridSection from '#lib/features/members/MembersGridSection.svelte';
	import OrgChart from '#lib/features/members/OrgChart.svelte';
	import StructureNodeDialog from '#lib/features/members/StructureNodeDialog.svelte';
	import {
		flattenStructure,
		type StructureNode,
	} from '#lib/features/members/tree.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';

	type MemberItem = Treaty.Data<typeof api.users.get>['data'][number];

	const auth = getAuthContext();

	let members = $state<MemberItem[]>([]);
	let membersLoading = $state(true);
	let membersError = $state<string | null>(null);

	let structureRoots = $state<StructureNode[]>([]);
	let structureLoading = $state(true);
	let officers = $derived(flattenStructure(structureRoots));

	let search = $state('');
	let includeDeleted = $state(false);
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

	async function loadMembers() {
		membersLoading = true;
		membersError = null;
		try {
			const res = await api.users.get({
				query: {
					limit: 100,
					...(canListAdmin && includeDeleted ? { includeDeleted: 'true' } : {}),
				},
			});
			members = unwrapApi(res).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			membersError =
				err instanceof ApiError
					? err.message
					: 'Daftar anggota belum bisa dimuat.';
		} finally {
			membersLoading = false;
		}
	}

	async function loadStructure() {
		structureLoading = true;
		try {
			const tree = unwrapApi(await api.users.structure.get())
				.data as StructureNode[];
			structureRoots = Array.isArray(tree) ? tree : [];
		} catch {
			structureRoots = [];
		} finally {
			structureLoading = false;
		}
	}

	function loadAll() {
		void loadMembers();
		void loadStructure();
	}

	async function restoreMember(member: MemberItem) {
		try {
			unwrapApi(await api.users({ id: member.id }).patch({ deletedAt: null }));
			toast.success(`${member.displayName} diaktifkan kembali.`);
			loadAll();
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
			loadAll();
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
			void loadStructure();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menghapus jabatan.',
			);
		} finally {
			deleting = false;
		}
	}

	onMount(() => {
		loadAll();
	});
</script>

<Seo
	title="Anggota"
	description="Daftar siswa, wali kelas, guru, dan struktur pengurus kelas XI RPL SMK N 1 Kandeman."
/>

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

	{#if structureLoading || officers.length > 0 || canManageStructure}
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

			{#if structureLoading && officers.length === 0}
				<Skeleton class="h-44 w-full rounded-2xl" />
			{:else if officers.length === 0}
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

	<MembersGridSection
		{members}
		loading={membersLoading}
		error={membersError}
		bind:search
		bind:includeDeleted
		currentUserId={auth.user?.id}
		{canListAdmin}
		{canCreateUser}
		{canUpdateUser}
		{canDeleteUser}
		onRetry={() => void loadMembers()}
		onIncludeDeletedChange={() => void loadMembers()}
		onAdd={() => {
			editingMember = null;
			memberDialogOpen = true;
		}}
		onEdit={(member) => {
			void goto(`/u/${encodeURIComponent(member.username)}/manage`);
		}}
		onRestore={(member) => void restoreMember(member)}
		onRequestDelete={(member) => (deleteMemberTarget = member)}
	/>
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
	onSaved={loadAll}
/>

<StructureNodeDialog
	bind:open={nodeDialogOpen}
	node={editingNode}
	members={members.filter((m) => !m.deletedAt)}
	allNodes={officers}
	roots={structureRoots}
	onSaved={() => void loadStructure()}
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
