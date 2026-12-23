<script lang="ts">
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconSparkles from '@tabler/icons-svelte-runes/icons/sparkles';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import type {
		DayOfWeek,
		ScheduleDutyItem,
		SimpleMemberOption,
	} from './types.js';

	const DAYS: { key: DayOfWeek; label: string }[] = [
		{ key: 'monday', label: 'Senin' },
		{ key: 'tuesday', label: 'Selasa' },
		{ key: 'wednesday', label: 'Rabu' },
		{ key: 'thursday', label: 'Kamis' },
		{ key: 'friday', label: 'Jumat' },
	];

	const auth = getAuthContext();

	let duty = $state<ScheduleDutyItem[]>([]);
	let members = $state<SimpleMemberOption[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let editDay = $state<DayOfWeek | null>(null);
	let selectedUserIds = $state<string[]>([]);
	let saving = $state(false);

	let canManage = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'schedules.duty.update',
		),
	);

	let groupedDays = $derived(
		DAYS.map((day) => ({
			...day,
			items: duty.filter((item) => item.day === day.key),
		})),
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.schedules.duty.get();
			duty = unwrapApi(response).data as ScheduleDutyItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Jadwal piket belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function openEditor(day: DayOfWeek) {
		editDay = day;
		selectedUserIds = duty
			.filter((item) => item.day === day)
			.map((item) => item.userId);
		if (members.length === 0) {
			try {
				const response = await api.users.get({
					query: { limit: 100, role: 'student' },
				});
				const payload = unwrapApi(response).data as SimpleMemberOption[];
				members = payload;
			} catch {
				members = [];
			}
		}
	}

	function toggleUser(userId: string, checked: boolean) {
		if (checked) {
			if (!selectedUserIds.includes(userId)) {
				selectedUserIds = [...selectedUserIds, userId];
			}
		} else {
			selectedUserIds = selectedUserIds.filter((id) => id !== userId);
		}
	}

	async function saveDuty() {
		const targetDay = editDay;
		if (!targetDay) return;
		saving = true;
		try {
			unwrapApi(
				await api.schedules.duty.put({
					day: targetDay,
					items: selectedUserIds.map((userId) => ({ day: targetDay, userId })),
				}),
			);
			toast.success('Jadwal piket diperbarui.');
			editDay = null;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Jadwal piket gagal disimpan.',
			);
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<div class="flex flex-col gap-6">
	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	{#if loading && duty.length === 0}
		<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
			<Skeleton class="h-44 w-full rounded-2xl" />
			<Skeleton class="h-44 w-full rounded-2xl" />
			<Skeleton class="h-44 w-full rounded-2xl" />
		</div>
	{:else}
		<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
			{#each groupedDays as day (day.key)}
				<Card.Root>
					<Card.Header class="flex flex-row items-center justify-between gap-2">
						<Card.Title class="font-display text-lg">{day.label}</Card.Title>
						{#if canManage}
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={`Atur piket ${day.label}`}
								onclick={() => openEditor(day.key)}
							>
								<IconPencil />
							</Button>
						{/if}
					</Card.Header>
					<Card.Content>
						{#if day.items.length === 0}
							<Empty.Root class="py-4">
								<Empty.Header>
									<XiRplMascot
										pose="cheer"
										tool="broom"
										toolRight="bucket"
										size={88}
										class="h-auto w-22"
									/>
									<Empty.Description
										>Belum ada petugas piket.</Empty.Description
									>
								</Empty.Header>
							</Empty.Root>
						{:else}
							<div class="flex flex-col gap-2.5">
								{#each day.items as entry (entry.id)}
									<a
										href={entry.user ? `/users/${entry.user.username}` : '#'}
										class="flex items-center gap-2.5 rounded-xl border-2 border-border bg-muted/30 px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:border-brand"
									>
										<UserAvatar
											name={entry.user?.displayName ?? 'Siswa'}
											src={entry.user?.avatarUrl ?? null}
											size="sm"
										/>
										<span class="truncate">
											{entry.user?.displayName ?? 'Siswa'}
										</span>
									</a>
								{/each}
							</div>
						{/if}
					</Card.Content>
				</Card.Root>
			{/each}
		</div>
	{/if}
</div>

<Dialog.Root
	open={editDay !== null}
	onOpenChange={(isOpen) => {
		if (!isOpen) editDay = null;
	}}
>
	<Dialog.Content class="max-h-[85svh] overflow-y-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>
				Atur Piket {DAYS.find((d) => d.key === editDay)?.label ?? ''}
			</Dialog.Title>
			<Dialog.Description>
				Pilih siswa yang bertugas piket pada hari ini.
			</Dialog.Description>
		</Dialog.Header>

		<div class="flex flex-col gap-2">
			{#each members as member (member.id)}
				<label
					for={`duty-${member.id}`}
					class="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-border px-3 py-2 text-sm font-semibold"
				>
					<Checkbox
						id={`duty-${member.id}`}
						checked={selectedUserIds.includes(member.id)}
						onCheckedChange={(checked) =>
							toggleUser(member.id, Boolean(checked))}
					/>
					<UserAvatar
						name={member.displayName}
						src={member.avatarUrl}
						size="sm"
					/>
					<span class="truncate">{member.displayName}</span>
				</label>
			{/each}
		</div>

		<Dialog.Footer>
			<Button
				variant="outline"
				disabled={saving}
				onclick={() => (editDay = null)}
			>
				Batal
			</Button>
			<Button disabled={saving} onclick={saveDuty}>
				{#if saving}
					<Spinner data-icon="inline-start" />
				{/if}
				Simpan
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
