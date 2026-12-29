<script lang="ts">
	import IconLink from '@tabler/icons-svelte-runes/icons/link';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUpload from '@tabler/icons-svelte-runes/icons/upload';
	import { toast } from 'svelte-sonner';
	import { ApiError } from '#lib/api/envelope.js';
	import { uploadPublicFile } from '#lib/api/upload.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import type { AssignmentAttachment } from '#lib/features/assignments/types.js';

	let {
		attachments = $bindable<AssignmentAttachment[]>([]),
		uploading = $bindable(false),
		disabled = false,
		onError,
	}: {
		attachments: AssignmentAttachment[];
		uploading: boolean;
		disabled?: boolean;
		onError: (msg: string | null) => void;
	} = $props();

	let uploadStage = $state<'idle' | 'compressing' | 'uploading'>('idle');
	let uploadProgress = $state(0);
	let fileInputEl = $state<HTMLInputElement | null>(null);

	function addAttachment() {
		attachments = [...attachments, { title: '', url: '', type: 'link' }];
	}

	function removeAttachment(index: number) {
		attachments = attachments.filter((_, idx) => idx !== index);
	}

	async function handleFileSelected(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;

		uploading = true;
		uploadStage = 'compressing';
		uploadProgress = 0;
		onError(null);
		try {
			const uploaded = await uploadPublicFile(file, 'attachment', {
				onStageChange: (nextStage) => {
					uploadStage = nextStage;
				},
				onCompressProgress: (pct) => {
					uploadProgress = pct;
				},
				onProgress: (pct) => {
					uploadProgress = pct;
				},
			});
			if (!uploaded.publicUrl) {
				throw new Error('URL publik file tidak tersedia.');
			}
			attachments = [
				...attachments,
				{
					title: file.name,
					url: uploaded.publicUrl,
					type: 'file',
				},
			];
			toast.success(`File "${file.name}" berhasil diunggah.`);
		} catch (err) {
			onError(
				err instanceof ApiError
					? err.message
					: err instanceof Error
						? err.message
						: 'File belum bisa diunggah.',
			);
		} finally {
			uploading = false;
			uploadStage = 'idle';
			uploadProgress = 0;
		}
	}
</script>

<section class="flex flex-col gap-4 py-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-2">
			<h2 class="text-sm font-semibold text-foreground">Lampiran</h2>
			{#if attachments.length > 0}
				<span class="text-xs text-muted-foreground tabular-nums">
					{attachments.length}
				</span>
			{/if}
		</div>
		<div class="flex items-center gap-2">
			<input
				bind:this={fileInputEl}
				type="file"
				class="sr-only"
				aria-label="Unggah file lampiran"
				onchange={handleFileSelected}
			>
			<Button
				type="button"
				variant="outline"
				size="sm"
				disabled={disabled || uploading}
				onclick={() => fileInputEl?.click()}
			>
				{#if uploading}
					<Spinner data-icon="inline-start" />
					{uploadStage === 'compressing'
						? `Mengompres ${uploadProgress}%`
						: `Mengunggah ${uploadProgress}%`}
				{:else}
					<IconUpload data-icon="inline-start" stroke={1.75} />
					Upload
				{/if}
			</Button>
			<Button
				type="button"
				variant="outline"
				size="sm"
				{disabled}
				onclick={addAttachment}
			>
				<IconLink data-icon="inline-start" stroke={1.75} />
				Tautan
			</Button>
		</div>
	</div>

	{#if uploading}
		<div class="flex items-center gap-3">
			<span class="text-xs font-medium text-muted-foreground">
				{uploadStage === 'compressing'
					? 'Mengompres gambar...'
					: 'Mengunggah file...'}
			</span>
			<Progress value={uploadProgress} max={100} class="h-1.5 flex-1" />
			<span class="text-xs font-medium text-muted-foreground tabular-nums">
				{uploadProgress}%
			</span>
		</div>
	{/if}

	{#if attachments.length === 0}
		<p class="text-xs text-muted-foreground">
			Belum ada file atau tautan lampiran
		</p>
	{:else}
		<div class="divide-y divide-border/70 border-t border-border/70 pt-1">
			{#each attachments as attachment, index (index)}
				<div
					class="grid gap-3 py-3 last:pb-0 sm:grid-cols-[1fr_1.4fr_auto] sm:items-center"
				>
					<Input
						bind:value={attachment.title}
						placeholder="Judul lampiran"
						aria-label="Judul lampiran"
						{disabled}
					/>
					<Input
						bind:value={attachment.url}
						type="url"
						placeholder="https://example.com/materi"
						aria-label="URL lampiran"
						{disabled}
					/>
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						aria-label="Hapus lampiran"
						{disabled}
						class="text-muted-foreground hover:text-destructive"
						onclick={() => removeAttachment(index)}
					>
						<IconTrash stroke={1.75} />
					</Button>
				</div>
			{/each}
		</div>
	{/if}
</section>
