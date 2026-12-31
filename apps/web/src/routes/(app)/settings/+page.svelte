<script lang="ts">
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconShieldLock from '@tabler/icons-svelte-runes/icons/shield-lock';
	import IconUserEdit from '@tabler/icons-svelte-runes/icons/user-edit';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import AppearanceSettingsSection from '#lib/features/settings/AppearanceSettingsSection.svelte';
	import NotificationSettingsSection from '#lib/features/settings/NotificationSettingsSection.svelte';
</script>

<Seo
	title="Pengaturan"
	description="Kelola akun, profil, hari libur, dan izin akses kelas XI RPL."
	noindex
/>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Settings"
		title="Pengaturan"
		desc="Kelola akun, profil, tampilan, dan preferensi notifikasi"
	>
		<XiRplMascot
			pose="cool"
			tool="gear"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	<div class="grid gap-3 md:grid-cols-2">
		<a
			href="/settings/profile"
			class="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
		>
			<div class="flex min-w-0 items-center gap-3.5">
				<span
					class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink"
				>
					<IconUserEdit class="size-5" aria-hidden="true" />
				</span>
				<div class="min-w-0">
					<p class="font-display text-base font-semibold text-foreground">
						Edit Profil
					</p>
					<p class="truncate text-xs text-muted-foreground">
						Foto, banner, bio, warna, bingkai, gelar, dan visibilitas.
					</p>
				</div>
			</div>
			<IconChevronRight
				class="size-4 shrink-0 text-muted-foreground"
				aria-hidden="true"
			/>
		</a>

		<a
			href="/settings/account"
			class="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card px-5 py-4 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
		>
			<div class="flex min-w-0 items-center gap-3.5">
				<span
					class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-ink"
				>
					<IconShieldLock class="size-5" aria-hidden="true" />
				</span>
				<div class="min-w-0">
					<p class="font-display text-base font-semibold text-foreground">
						Akun & Masuk
					</p>
					<p class="truncate text-xs text-muted-foreground">
						Username, kata sandi, Google OAuth, dan Classroom.
					</p>
				</div>
			</div>
			<IconChevronRight
				class="size-4 shrink-0 text-muted-foreground"
				aria-hidden="true"
			/>
		</a>
	</div>

	<div class="grid gap-6 lg:grid-cols-12 lg:items-start">
		<AppearanceSettingsSection />
		<NotificationSettingsSection />
	</div>
</div>
