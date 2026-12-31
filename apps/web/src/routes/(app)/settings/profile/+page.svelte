<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import ProfileEditorForm from '#lib/features/profile/ProfileEditorForm.svelte';
	import type {
		DecorationItem,
		EquippedDecoration,
		UserProfile,
	} from '#lib/features/profile/types.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	type EditorSection = 'profile' | 'avatar' | 'banner' | 'frame';

	const VALID_SECTIONS = new Set<EditorSection>([
		'profile',
		'avatar',
		'banner',
		'frame',
	]);

	const auth = getAuthContext();

	let profile = $state<UserProfile | null>(null);
	let decorations = $state<DecorationItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let initialSection = $derived.by<EditorSection>(() => {
		const raw = page.url.searchParams.get('section') as EditorSection | null;
		return raw && VALID_SECTIONS.has(raw) ? raw : 'profile';
	});

	let backHref = $derived(
		profile?.username
			? `/u/${profile.username}`
			: auth.user?.username
				? `/u/${auth.user.username}`
				: '/settings',
	);

	async function load(username: string) {
		if (!username) return;
		loading = true;
		error = null;
		try {
			const [profileRes, decorationsRes] = await Promise.all([
				api.users({ id: username }).get(),
				api.gamification.decorations.get(),
			]);
			profile = unwrapApi(profileRes).data;
			decorations = unwrapApi(decorationsRes).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Data profil belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function handleSaved(updated: {
		profile?: Partial<UserProfile>;
		equippedDecorations?: EquippedDecoration[];
	}) {
		const nextUsername = updated.profile?.username ?? profile?.username;
		if (profile) {
			profile = {
				...profile,
				...(updated.profile ?? {}),
				equippedDecorations:
					updated.equippedDecorations ?? profile.equippedDecorations,
			};
		}
		await auth.load({ force: true });
		if (nextUsername) {
			void goto(`/u/${nextUsername}`);
			return;
		}
		toast.success('Profil diperbarui.');
	}

	function handleCancel() {
		void goto(backHref);
	}

	$effect(() => {
		const username = auth.user?.username;
		if (username) {
			void load(username);
		}
	});
</script>

<Seo
	title="Edit Profil"
	description="Ubah tampilan profil, bio, foto, dan dekorasi XI RPL."
	noindex
/>

<div class="flex flex-col gap-8 pb-8">
	<PageHero pill="Profile" title="Edit Profil">
		<XiRplMascot
			pose="study"
			tool="pencil"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button
					variant="outline"
					size="sm"
					onclick={() => auth.user?.username && load(auth.user.username)}
				>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && !profile}
		<div class="space-y-4">
			<Skeleton class="h-44 w-full rounded-2xl" />
			<Skeleton class="h-72 w-full rounded-2xl" />
		</div>
	{:else if profile}
		<ProfileEditorForm
			{profile}
			{decorations}
			{initialSection}
			onSaved={handleSaved}
			onCancel={handleCancel}
		/>
	{/if}
</div>
