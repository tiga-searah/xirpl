<script lang="ts">
	import IconCode from '@tabler/icons-svelte-runes/icons/code';
	import { API_BASE_URL } from '#lib/api/client.js';
	import { animatedImage } from '#lib/assets/images.js';
	import { resolveDayTheme } from '#lib/utils/day-theme.js';

	let {
		inline = false,
	}: {
		inline?: boolean;
	} = $props();

	let isYellow = $state(false);

	$effect(() => {
		const update = () => {
			isYellow = resolveDayTheme() === 'yellow';
		};
		update();
		window.addEventListener('day-theme-change', update);
		window.addEventListener('storage', update);
		return () => {
			window.removeEventListener('day-theme-change', update);
			window.removeEventListener('storage', update);
		};
	});
</script>

{#if inline}
	<div class="grid grid-cols-3 items-center gap-2 px-1">
		<div class="flex items-center justify-start gap-0.5">
			<a
				href="https://github.com/tiga-searah/xirpl"
				target="_blank"
				rel="noopener noreferrer"
				aria-label="GitHub XI RPL"
				class="text-muted-foreground hover:bg-secondary hover:text-foreground flex size-9 items-center justify-center rounded-xl border-2 border-transparent transition-colors"
			>
				<span class="sr-only">GitHub XI RPL</span>
				<svg
					viewBox="0 0 1024 1024"
					fill="none"
					xmlns="http://www.w3.org/2000/svg"
					aria-hidden="true"
					class="size-4 shrink-0"
				>
					<path
						fill-rule="evenodd"
						clip-rule="evenodd"
						d="M8 0C3.58 0 0 3.58 0 8C0 11.54 2.29 14.53 5.47 15.59C5.87 15.66 6.02 15.42 6.02 15.21C6.02 15.02 6.01 14.39 6.01 13.72C4 14.09 3.48 13.23 3.32 12.78C3.23 12.55 2.84 11.84 2.5 11.65C2.22 11.5 1.82 11.13 2.49 11.12C3.12 11.11 3.57 11.7 3.72 11.94C4.44 13.15 5.59 12.81 6.05 12.6C6.12 12.08 6.33 11.73 6.56 11.53C4.78 11.33 2.92 10.64 2.92 7.58C2.92 6.71 3.23 5.99 3.74 5.43C3.66 5.23 3.38 4.41 3.82 3.31C3.82 3.31 4.49 3.1 6.02 4.13C6.66 3.95 7.34 3.86 8.02 3.86C8.7 3.86 9.38 3.95 10.02 4.13C11.55 3.09 12.22 3.31 12.22 3.31C12.66 4.41 12.38 5.23 12.3 5.43C12.81 5.99 13.12 6.7 13.12 7.58C13.12 10.65 11.25 11.33 9.47 11.53C9.76 11.78 10.01 12.26 10.01 13.01C10.01 14.08 10 14.94 10 15.21C10 15.42 10.15 15.67 10.55 15.59C13.71 14.53 16 11.53 16 8C16 3.58 12.42 0 8 0Z"
						transform="scale(64)"
						fill="currentColor"
					/>
				</svg>
			</a>
			<a
				href={`${API_BASE_URL}/docs`}
				target="_blank"
				rel="noopener noreferrer"
				aria-label="Dokumentasi API XI RPL"
				class="text-muted-foreground hover:bg-secondary hover:text-foreground flex size-9 items-center justify-center rounded-xl border-2 border-transparent transition-colors"
			>
				<IconCode class="size-5" />
			</a>
		</div>
		<p
			class="text-muted-foreground text-center text-xs font-medium tabular-nums"
		>
			v{__APP_VERSION__}
		</p>
		<p
			class="text-muted-foreground text-right text-xs font-medium whitespace-nowrap tabular-nums"
		>
			© 2026 TigaSearah
		</p>
	</div>
	<div
		class="text-muted-foreground mt-1.5 flex items-center justify-center gap-2 text-xs"
	>
		<a href="/privacy" class="hover:text-foreground transition-colors">
			Privacy Policy
		</a>
		<span aria-hidden="true">·</span>
		<a href="/terms" class="hover:text-foreground transition-colors">
			Terms of Service
		</a>
	</div>
{:else}
	{#if isYellow}
		<div class="mb-1 flex justify-center">
			<img
				src={animatedImage('/images/nailong-9.webp')}
				alt="Nailong"
				width="56"
				height="56"
				class="h-14 w-14 object-contain"
			>
		</div>
	{/if}
	<div class="flex items-center justify-center gap-1">
		<a
			href="https://github.com/tiga-searah/xirpl"
			target="_blank"
			rel="noopener noreferrer"
			aria-label="GitHub XI RPL"
			class="text-muted-foreground hover:bg-secondary hover:text-foreground flex size-9 items-center justify-center rounded-xl border-2 border-transparent transition-colors"
		>
			<span class="sr-only">GitHub XI RPL</span>
			<svg
				viewBox="0 0 1024 1024"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
				aria-hidden="true"
				class="size-4 shrink-0"
			>
				<path
					fill-rule="evenodd"
					clip-rule="evenodd"
					d="M8 0C3.58 0 0 3.58 0 8C0 11.54 2.29 14.53 5.47 15.59C5.87 15.66 6.02 15.42 6.02 15.21C6.02 15.02 6.01 14.39 6.01 13.72C4 14.09 3.48 13.23 3.32 12.78C3.23 12.55 2.84 11.84 2.5 11.65C2.22 11.5 1.82 11.13 2.49 11.12C3.12 11.11 3.57 11.7 3.72 11.94C4.44 13.15 5.59 12.81 6.05 12.6C6.12 12.08 6.33 11.73 6.56 11.53C4.78 11.33 2.92 10.64 2.92 7.58C2.92 6.71 3.23 5.99 3.74 5.43C3.66 5.23 3.38 4.41 3.82 3.31C3.82 3.31 4.49 3.1 6.02 4.13C6.66 3.95 7.34 3.86 8.02 3.86C8.7 3.86 9.38 3.95 10.02 4.13C11.55 3.09 12.22 3.31 12.22 3.31C12.66 4.41 12.38 5.23 12.3 5.43C12.81 5.99 13.12 6.7 13.12 7.58C13.12 10.65 11.25 11.33 9.47 11.53C9.76 11.78 10.01 12.26 10.01 13.01C10.01 14.08 10 14.94 10 15.21C10 15.42 10.15 15.67 10.55 15.59C13.71 14.53 16 11.53 16 8C16 3.58 12.42 0 8 0Z"
					transform="scale(64)"
					fill="currentColor"
				/>
			</svg>
		</a>
		<a
			href={`${API_BASE_URL}/docs`}
			target="_blank"
			rel="noopener noreferrer"
			aria-label="Dokumentasi API XI RPL"
			class="text-muted-foreground hover:bg-secondary hover:text-foreground flex size-9 items-center justify-center rounded-xl border-2 border-transparent transition-colors"
		>
			<IconCode class="size-5" />
		</a>
	</div>
	<p
		class="text-muted-foreground mt-1 text-center text-xs font-medium tabular-nums"
	>
		v{__APP_VERSION__}
	</p>
	<p
		class="text-muted-foreground mt-1 text-center text-xs font-medium tabular-nums"
	>
		© 2026 TigaSearah
	</p>
	<div
		class="text-muted-foreground mt-1.5 flex items-center justify-center gap-2 text-xs"
	>
		<a href="/privacy" class="hover:text-foreground transition-colors">
			Privacy Policy
		</a>
		<span aria-hidden="true">·</span>
		<a href="/terms" class="hover:text-foreground transition-colors">
			Terms of Service
		</a>
	</div>
{/if}
