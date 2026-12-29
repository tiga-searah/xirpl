<script lang="ts">
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils/cn.js';

	let {
		swatches,
		profileColor = $bindable(''),
		validProfileColor,
		isColorValid,
		disabled = false,
	}: {
		swatches: readonly string[];
		profileColor: string;
		validProfileColor: string | null;
		isColorValid: boolean;
		disabled?: boolean;
	} = $props();

	let trimmedColor = $derived(profileColor.trim());
</script>

<section class="flex flex-col gap-3 py-6">
	<div class="flex items-center justify-between gap-2">
		<label
			for="profile-color-hex"
			class="text-sm font-semibold text-foreground"
		>
			Warna profil
		</label>
		<span class="text-xs text-muted-foreground">
			Dipakai saat tanpa banner
		</span>
	</div>

	<div class="flex flex-wrap items-center gap-2">
		{#each swatches as swatch (swatch)}
			<button
				type="button"
				{disabled}
				aria-label={`Pilih warna ${swatch}`}
				aria-pressed={trimmedColor.toLowerCase() === swatch}
				onclick={() => (profileColor = swatch)}
				class={cn(
					'size-7 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
					trimmedColor.toLowerCase() === swatch
						? 'border-foreground ring-2 ring-ring ring-offset-2 ring-offset-background'
						: 'border-border hover:border-foreground/40',
				)}
				style:background-color={swatch}
			></button>
		{/each}

		<div class="ml-auto flex items-center gap-2">
			<input
				type="color"
				aria-label="Pilih warna profil kustom"
				{disabled}
				value={validProfileColor ?? '#10b981'}
				oninput={(event) => {
					profileColor = (event.currentTarget as HTMLInputElement).value;
				}}
				class="size-8 cursor-pointer rounded-md border border-border bg-transparent p-0.5 disabled:opacity-50"
			>
			<input
				id="profile-color-hex"
				type="text"
				{disabled}
				bind:value={profileColor}
				placeholder="#10b981"
				maxlength={7}
				class={cn(
					'h-8 w-24 rounded-md border bg-background px-2 font-mono text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring',
					isColorValid ? 'border-input' : 'border-destructive',
				)}
			>
			{#if profileColor}
				<Button
					type="button"
					variant="ghost"
					size="icon-xs"
					{disabled}
					aria-label="Hapus warna profil"
					onclick={() => (profileColor = '')}
				>
					<IconX stroke={2} />
				</Button>
			{/if}
		</div>
	</div>

	{#if !isColorValid}
		<p class="text-xs font-medium text-destructive" role="alert">
			Masukkan kode warna hex 6 digit (contoh: #10b981)
		</p>
	{/if}
</section>
