<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import type { api } from '#lib/api/client.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';

	type AlbumDetail = Treaty.Data<ReturnType<typeof api.albums>['get']>['data'];
	type AlbumMedia = AlbumDetail['media'][number];

	let {
		albumTitle,
		mediaCount,
		deleteAlbumOpen = $bindable(false),
		deletingAlbum,
		pendingDeleteMedia = $bindable<AlbumMedia | null>(null),
		deletingMedia,
		bulkDeleteOpen = $bindable(false),
		bulkDeleting,
		selectedCount,
		onConfirmDeleteAlbum,
		onConfirmDeleteMedia,
		onConfirmBulkDelete,
	}: {
		albumTitle: string;
		mediaCount: number;
		deleteAlbumOpen: boolean;
		deletingAlbum: boolean;
		pendingDeleteMedia: AlbumMedia | null;
		deletingMedia: boolean;
		bulkDeleteOpen: boolean;
		bulkDeleting: boolean;
		selectedCount: number;
		onConfirmDeleteAlbum: () => void;
		onConfirmDeleteMedia: () => void;
		onConfirmBulkDelete: () => void;
	} = $props();
</script>

<AlertDialog.Root bind:open={deleteAlbumOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus album ini?</AlertDialog.Title>
			<AlertDialog.Description>
				Album <strong>{albumTitle}</strong> beserta seluruh {mediaCount} media
				di dalamnya akan dihapus permanen.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deletingAlbum}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={deletingAlbum}
				onclick={onConfirmDeleteAlbum}
			>
				{#if deletingAlbum}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus Album
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root
	open={pendingDeleteMedia !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen && !deletingMedia) pendingDeleteMedia = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus media ini?</AlertDialog.Title>
			<AlertDialog.Description>
				{pendingDeleteMedia?.type === 'video' ? 'Video' : 'Foto'} ini akan
				dihapus permanen dari album {albumTitle}.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deletingMedia}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={deletingMedia}
				onclick={onConfirmDeleteMedia}
			>
				{#if deletingMedia}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus Media
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root
	open={bulkDeleteOpen}
	onOpenChange={(isOpen) => {
		if (!isOpen && !bulkDeleting) bulkDeleteOpen = false;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>
				Hapus {selectedCount} media terpilih?
			</AlertDialog.Title>
			<AlertDialog.Description>
				Media yang dipilih akan dihapus permanen dari album {albumTitle}.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={bulkDeleting}>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				disabled={bulkDeleting}
				onclick={onConfirmBulkDelete}
			>
				{#if bulkDeleting}
					<Spinner data-icon="inline-start" />
				{/if}
				Hapus ({selectedCount})
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
