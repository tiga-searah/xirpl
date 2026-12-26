<script lang="ts">
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { IsMobile } from '#lib/hooks/is-mobile.svelte.js';
	import ProfileEditorForm from './ProfileEditorForm.svelte';
	import type {
		DecorationItem,
		EquippedDecoration,
		UserProfile,
	} from './types.js';

	let {
		open = $bindable(false),
		profile,
		decorations,
		initialSection = 'profile',
		onSaved,
	}: {
		open?: boolean;
		profile: UserProfile;
		decorations: DecorationItem[];
		initialSection?: 'profile' | 'avatar' | 'banner' | 'frame';
		onSaved: (updated: {
			profile?: Partial<UserProfile>;
			equippedDecorations?: EquippedDecoration[];
		}) => void;
	} = $props();

	const isMobile = new IsMobile();

	function handleSaved(updated: {
		profile?: Partial<UserProfile>;
		equippedDecorations?: EquippedDecoration[];
	}) {
		open = false;
		onSaved(updated);
	}

	function handleCancel() {
		open = false;
	}
</script>

{#if isMobile.current}
	<Sheet.Root bind:open>
		<Sheet.Content
			side="bottom"
			class="max-h-[90dvh] overflow-y-auto rounded-t-2xl px-4 pt-4 pb-6"
		>
			<Sheet.Header class="pb-3">
				<Sheet.Title>Edit profil</Sheet.Title>
				<Sheet.Description>
					Perbarui foto, banner, bio, gaya, dan visibilitas profilmu.
				</Sheet.Description>
			</Sheet.Header>
			<ProfileEditorForm
				{profile}
				{decorations}
				{initialSection}
				onSaved={handleSaved}
				onCancel={handleCancel}
			/>
		</Sheet.Content>
	</Sheet.Root>
{:else}
	<Dialog.Root bind:open>
		<Dialog.Content
			class="max-h-[90dvh] overflow-y-auto sm:max-w-2xl md:max-w-3xl lg:max-w-4xl"
		>
			<Dialog.Header>
				<Dialog.Title>Edit profil</Dialog.Title>
				<Dialog.Description>
					Perbarui foto, banner, bio, gaya, dan visibilitas profilmu.
				</Dialog.Description>
			</Dialog.Header>
			<ProfileEditorForm
				{profile}
				{decorations}
				{initialSection}
				onSaved={handleSaved}
				onCancel={handleCancel}
			/>
		</Dialog.Content>
	</Dialog.Root>
{/if}
