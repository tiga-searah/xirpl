<script lang="ts">
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import {
		type DraftLesson,
		formatPeriodLabel,
	} from './lesson-editor-utils.js';

	let {
		selectedDayLabel,
		pendingDelete = $bindable<DraftLesson | null>(null),
		resetConfirmOpen = $bindable(false),
		onConfirmDelete,
		onConfirmReset,
	}: {
		selectedDayLabel: string;
		pendingDelete: DraftLesson | null;
		resetConfirmOpen: boolean;
		onConfirmDelete: () => void;
		onConfirmReset: () => void;
	} = $props();
</script>

<AlertDialog.Root
	open={pendingDelete !== null}
	onOpenChange={(nextOpen) => {
		if (!nextOpen) pendingDelete = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus sesi pelajaran?</AlertDialog.Title>
			<AlertDialog.Description>
				{#if pendingDelete}
					Sesi <strong>{pendingDelete.subject}</strong> ({formatPeriodLabel(
						pendingDelete.startPeriod,
						pendingDelete.endPeriod,
					)}) akan dihapus dari daftar lokal hari {selectedDayLabel}. Perubahan
					baru berlaku setelah Anda menekan Simpan perubahan.
				{/if}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={onConfirmDelete}>
				Hapus sesi
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root bind:open={resetConfirmOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>
				Reset perubahan hari {selectedDayLabel}?
			</AlertDialog.Title>
			<AlertDialog.Description>
				Semua perubahan lokal pada hari {selectedDayLabel} akan dikembalikan ke
				data terakhir dari server. Perubahan di hari lain tetap tersimpan
				sementara.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={onConfirmReset}>
				Reset perubahan
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
