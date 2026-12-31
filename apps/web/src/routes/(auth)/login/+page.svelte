<script lang="ts">
	import IconAlertCircle from '@tabler/icons-svelte-runes/icons/alert-circle';
	import IconBrandGoogle from '@tabler/icons-svelte-runes/icons/brand-google';
	import { API_BASE_URL, api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PasswordInput from '#lib/components/shared/PasswordInput.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { sanitizeNextPath } from '#lib/utils/format.js';
	import { page } from '$app/state';

	let nextPath = $derived(sanitizeNextPath(page.url.searchParams.get('next')));
	let googleHref = $derived(
		`${API_BASE_URL}/auth/google?redirect_to=${encodeURIComponent(nextPath)}`,
	);

	let identifier = $state('');
	let password = $state('');
	let submitting = $state(false);
	let errorMessage = $state('');
	let fieldErrors = $state<Record<string, string>>({});

	async function handleLogin(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		errorMessage = '';
		fieldErrors = {};

		if (!identifier.trim() || !password) {
			if (!identifier.trim()) fieldErrors.identifier = 'Wajib diisi.';
			if (!password) fieldErrors.password = 'Wajib diisi.';
			errorMessage = 'Masukkan email/username dan kata sandi.';
			return;
		}

		submitting = true;
		try {
			const response = await api.auth.login.post({
				identifier: identifier.trim(),
				password,
			});
			unwrapApi(response);
			window.location.assign(nextPath);
		} catch (error) {
			if (error instanceof ApiError) {
				errorMessage = error.message;
				fieldErrors = error.fieldErrors ?? {};
			} else {
				errorMessage = 'Gagal masuk. Silakan coba lagi.';
			}
		} finally {
			submitting = false;
		}
	}
</script>

<Seo
	title="Masuk"
	description="Masuk ke portal kelas XI RPL SMK N 1 Kandeman menggunakan Google atau username."
	noindex
/>

<main
	class="flex min-h-svh flex-col items-center justify-center gap-6 p-4 py-8"
>
	<header class="animate-spring-pop flex items-center gap-2.5">
		<img
			src="/favicon.ico"
			alt="Logo"
			width="38"
			height="38"
			class="size-9 rounded-xl"
		>
		<span class="font-display text-2xl font-semibold text-foreground">
			XI RPL
		</span>
	</header>
	<Card.Root class="anim-enter w-[min(92vw,24rem)] rounded-2xl">
		<Card.Header class="justify-items-center gap-2 pt-2 text-center">
			<XiRplMascot
				pose="happy"
				size={128}
				withLaptop
				class="h-auto w-28 shrink-0 sm:w-32"
			/>
			<Card.Title class="font-display text-2xl font-semibold tracking-tight">
				<h1>XI RPL</h1>
			</Card.Title>
			<Card.Description>Masuk menggunakan akun kelasmu.</Card.Description>
		</Card.Header>

		<Card.Content class="flex flex-col gap-5">
			<Button href={googleHref} size="lg" class="w-full">
				<IconBrandGoogle data-icon="inline-start" stroke={2.25} />
				Lanjutkan dengan Google
			</Button>

			<div class="flex items-center gap-3">
				<Separator class="flex-1" />
				<span class="text-muted-foreground text-xs font-semibold">atau</span>
				<Separator class="flex-1" />
			</div>

			<form class="flex flex-col gap-4" onsubmit={handleLogin}>
				<Field.FieldGroup>
					<Field.Field
						data-invalid={fieldErrors.identifier ? true : undefined}
						data-disabled={submitting || undefined}
					>
						<Field.FieldLabel for="identifier">
							Email atau username
						</Field.FieldLabel>
						<Input
							id="identifier"
							name="identifier"
							autocomplete="username"
							placeholder="kamu@contoh.com"
							aria-invalid={fieldErrors.identifier ? true : undefined}
							bind:value={identifier}
							disabled={submitting}
						/>
						{#if fieldErrors.identifier}
							<Field.FieldError>{fieldErrors.identifier}</Field.FieldError>
						{/if}
					</Field.Field>

					<Field.Field
						data-invalid={fieldErrors.password ? true : undefined}
						data-disabled={submitting || undefined}
					>
						<Field.FieldLabel for="password">Kata sandi</Field.FieldLabel>
						<PasswordInput
							id="password"
							name="password"
							autocomplete="current-password"
							placeholder="••••••••"
							ariaInvalid={Boolean(fieldErrors.password)}
							bind:value={password}
							disabled={submitting}
						/>
						{#if fieldErrors.password}
							<Field.FieldError>{fieldErrors.password}</Field.FieldError>
						{/if}
					</Field.Field>
				</Field.FieldGroup>

				{#if errorMessage}
					<Alert.Root variant="destructive">
						<IconAlertCircle stroke={2} />
						<Alert.Description>{errorMessage}</Alert.Description>
					</Alert.Root>
				{/if}

				<Button
					type="submit"
					variant="secondary"
					class="w-full"
					disabled={submitting}
				>
					{#if submitting}
						<Spinner data-icon="inline-start" />
						Sedang masuk...
					{:else}
						Masuk dengan kata sandi
					{/if}
				</Button>
			</form>
		</Card.Content>
	</Card.Root>

	<p class="text-muted-foreground text-center text-xs">
		<a
			href="/privacy"
			class="hover:text-foreground underline-offset-4 hover:underline"
		>
			Privacy Policy
		</a>
		<span class="mx-2" aria-hidden="true">·</span>
		<a
			href="/terms"
			class="hover:text-foreground underline-offset-4 hover:underline"
		>
			Terms of Service
		</a>
	</p>
</main>
