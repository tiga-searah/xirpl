<script lang="ts">
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import IconUpload from '@tabler/icons-svelte-runes/icons/upload';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { toast } from 'svelte-sonner';
	import { toastError } from '#lib/api/error-report.js';
	import { uploadPrivateProof } from '#lib/api/upload.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getPrivateProofSrc } from './journal-dates.js';

	let {
		id,
		label,
		value = null,
		disabled = false,
		onChange,
	}: {
		id: string;
		label: string;
		value: string | null;
		disabled?: boolean;
		onChange: (nextKey: string | null) => void;
	} = $props();

	let uploading = $state(false);
	let stage = $state<'idle' | 'compressing' | 'uploading'>('idle');
	let compressProgress = $state(0);
	let progress = $state(0);
	let inputEl = $state<HTMLInputElement | null>(null);
	let previewSrc = $derived(value ? getPrivateProofSrc(value) : null);

	async function handleFileChange(event: Event) {
		const target = event.currentTarget as HTMLInputElement;
		const file = target.files?.[0];
		target.value = '';
		if (!file) return;

		if (!file.type.startsWith('image/')) {
			toast.error('Pilih file gambar (JPG, PNG, atau WebP).');
			return;
		}
		if (file.type === 'image/gif' && file.size > 10 * 1024 * 1024) {
			toast.error('Ukuran gambar maksimal 10 MB.');
			return;
		}

		uploading = true;
		stage = 'compressing';
		compressProgress = 0;
		progress = 0;
		try {
			const uploaded = await uploadPrivateProof(file, {
				onStageChange: (nextStage) => {
					stage = nextStage;
				},
				onCompressProgress: (pct) => {
					compressProgress = pct;
				},
				onProgress: (pct) => {
					progress = pct;
				},
			});
			onChange(uploaded.objectKey);
			toast.success('Bukti berhasil diunggah.');
		} catch (err) {
			toastError(err, 'Gagal mengunggah bukti.');
		} finally {
			uploading = false;
			stage = 'idle';
			compressProgress = 0;
			progress = 0;
		}
	}
</script>

<div class="flex flex-col gap-2">
	<span class="text-sm font-semibold text-foreground">{label}</span>

	<input
		bind:this={inputEl}
		{id}
		type="file"
		accept="image/*"
		class="sr-only"
		disabled={disabled || uploading}
		onchange={(event) => void handleFileChange(event)}
	>

	{#if previewSrc}
		<div
			class="relative overflow-hidden rounded-xl border border-border/80 bg-muted/20"
		>
			<a href={previewSrc} target="_blank" rel="noreferrer" class="block">
				<img
					src={previewSrc}
					alt={label}
					class="aspect-video w-full object-cover"
					loading="lazy"
				>
			</a>
			{#if !disabled}
				<Button
					type="button"
					variant="destructive"
					size="icon-xs"
					aria-label={`Hapus ${label}`}
					class="absolute top-2 right-2"
					onclick={() => onChange(null)}
				>
					<IconX stroke={2.5} />
				</Button>
			{/if}
		</div>
	{:else if disabled}
		<div
			class="flex items-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 py-5 text-sm text-muted-foreground"
		>
			<IconPhoto class="size-4 shrink-0" stroke={2} />
			<span>Tidak ada bukti terlampir</span>
		</div>
	{:else}
		<button
			type="button"
			disabled={uploading}
			onclick={() => inputEl?.click()}
			class="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/10 px-4 py-6 text-center transition-colors outline-none hover:bg-muted/30 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-60"
		>
			{#if uploading}
				<Spinner class="size-5 text-brand-ink" />
				{#if stage === 'compressing'}
					<span class="text-sm font-semibold text-foreground">
						Mengompres gambar... {compressProgress}%
					</span>
					<Progress value={compressProgress} max={100} class="h-2 w-40" />
				{:else}
					<span class="text-sm font-semibold text-foreground">
						Mengunggah... {progress}%
					</span>
					<Progress value={progress} max={100} class="h-2 w-40" />
				{/if}
			{:else}
				<IconUpload class="text-muted-foreground size-5" stroke={2} />
				<span class="text-sm font-semibold text-foreground">
					Pilih foto bukti
				</span>
				<span class="text-muted-foreground text-xs">
					JPG, PNG, atau WebP · Maks 10 MB
				</span>
			{/if}
		</button>
	{/if}
</div>
