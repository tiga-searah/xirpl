<script lang="ts">
	import { onMount } from 'svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		type DayTheme,
		type DayThemeMode,
		getDayThemeLabel,
		getDayThemeMode,
		resolveDayTheme,
		setDayThemeMode,
	} from '#lib/utils/day-theme.js';

	const THEME_OPTIONS: {
		mode: DayThemeMode;
		label: string;
		swatchClass: string;
	}[] = [
		{
			mode: 'dynamic',
			label: 'Dinamis',
			swatchClass:
				'bg-[conic-gradient(from_180deg,#2563eb_0deg_120deg,#16a34a_120deg_240deg,#eab308_240deg_360deg)]',
		},
		{ mode: 'blue', label: 'Biru', swatchClass: 'bg-sky-500' },
		{ mode: 'green', label: 'Hijau', swatchClass: 'bg-emerald-500' },
		{ mode: 'yellow', label: 'Kuning', swatchClass: 'bg-amber-400' },
	];

	let dayThemeMode = $state<DayThemeMode>('dynamic');
	let activeDayTheme = $state<DayTheme>('blue');
	let activeDayThemeLabel = $state('Biru (Default)');

	function syncThemeState() {
		const mode = getDayThemeMode();
		dayThemeMode = mode;
		activeDayTheme = resolveDayTheme(new Date(), mode);
		activeDayThemeLabel = getDayThemeLabel(new Date(), mode);
	}

	function selectDayThemeMode(mode: DayThemeMode) {
		setDayThemeMode(mode);
		syncThemeState();
	}

	function themeBadgeVariant(theme: DayTheme) {
		if (theme === 'green') return 'success' as const;
		if (theme === 'yellow') return 'warning' as const;
		return 'secondary' as const;
	}

	onMount(() => {
		syncThemeState();
		window.addEventListener('day-theme-change', syncThemeState);
		window.addEventListener('storage', syncThemeState);
		return () => {
			window.removeEventListener('day-theme-change', syncThemeState);
			window.removeEventListener('storage', syncThemeState);
		};
	});
</script>

<section class="lg:col-span-5">
	<header class="pt-1 pb-4">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2
				class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
			>
				Tema Harian
			</h2>
			<Badge variant={themeBadgeVariant(activeDayTheme)}>
				{activeDayThemeLabel}
			</Badge>
		</div>
		<p class="mt-1 text-sm text-muted-foreground">
			Sesuaikan warna aksen aplikasi secara otomatis berdasarkan hari.
		</p>
	</header>
	<div class="border-t border-border pt-4">
		<fieldset aria-label="Pilih tema harian" class="grid grid-cols-4 gap-3">
			{#each THEME_OPTIONS as option (option.mode)}
				{const active = $derived(dayThemeMode === option.mode)}
				<button
					type="button"
					aria-pressed={active}
					onclick={() => selectDayThemeMode(option.mode)}
					class={cn(
						'flex flex-col items-center gap-2 rounded-xl px-2 py-2.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
						active
							? 'bg-muted/70 text-foreground'
							: 'text-muted-foreground hover:bg-muted/40 hover:text-foreground',
					)}
				>
					<span
						class={cn(
							'size-9 rounded-full border transition-shadow',
							option.swatchClass,
							active
								? 'border-foreground ring-2 ring-ring ring-offset-2 ring-offset-background'
								: 'border-border/60',
						)}
						aria-hidden="true"
					></span>
					<span class="text-xs font-medium">{option.label}</span>
				</button>
			{/each}
		</fieldset>
		<p class="mt-3 text-xs text-muted-foreground">
			Mode Dinamis mengikuti hari: Selasa hijau, Jumat &amp; 25 Nov kuning, hari
			lain biru. Disimpan di perangkat ini.
		</p>
	</div>
</section>
