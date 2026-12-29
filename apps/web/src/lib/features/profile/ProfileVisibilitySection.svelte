<script lang="ts">
	import IconEye from '@tabler/icons-svelte-runes/icons/eye';
	import IconEyeOff from '@tabler/icons-svelte-runes/icons/eye-off';
	import { cn } from '#lib/utils/cn.js';

	type VisibilityKey =
		| 'showStats'
		| 'showAchievements'
		| 'showBadges'
		| 'showPositions'
		| 'showActivity';

	interface VisibilityOption {
		key: VisibilityKey;
		label: string;
		hint: string;
	}

	let {
		options,
		visibility,
		disabled = false,
		onToggle,
	}: {
		options: readonly VisibilityOption[];
		visibility: Record<VisibilityKey, boolean>;
		disabled?: boolean;
		onToggle: (key: VisibilityKey) => void;
	} = $props();
</script>

<section class="flex flex-col gap-3 py-6">
	<div class="flex flex-col gap-0.5">
		<h3 class="text-sm font-semibold text-foreground">Visibilitas publik</h3>
		<p class="text-xs text-muted-foreground">
			Pilih bagian yang tampil ke anggota lain
		</p>
	</div>

	<ul class="divide-y divide-border/70 border-t border-border/70">
		{#each options as option (option.key)}
			<li
				class="flex items-center justify-between gap-3 py-3 first:pt-2.5 last:pb-0"
			>
				<div class="min-w-0 flex-1">
					<p class="text-sm font-medium text-foreground">{option.label}</p>
					<p class="text-xs text-muted-foreground">{option.hint}</p>
				</div>
				<button
					type="button"
					{disabled}
					aria-pressed={visibility[option.key]}
					aria-label={visibility[option.key]
						? `Sembunyikan ${option.label} dari publik`
						: `Tampilkan ${option.label} ke publik`}
					onclick={() => onToggle(option.key)}
					class={cn(
						'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
						visibility[option.key]
							? 'border-brand/50 bg-brand-soft/40 text-brand-ink'
							: 'border-border bg-muted/60 text-muted-foreground',
					)}
				>
					{#if visibility[option.key]}
						<IconEye class="size-3.5" stroke={2} aria-hidden="true" />
						Tampil
					{:else}
						<IconEyeOff class="size-3.5" stroke={2} aria-hidden="true" />
						Tersembunyi
					{/if}
				</button>
			</li>
		{/each}
	</ul>
</section>
