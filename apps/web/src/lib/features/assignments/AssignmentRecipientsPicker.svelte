<script lang="ts">
	import { api } from '#lib/api/client.js';
	import { unwrapApi } from '#lib/api/envelope.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	interface StudentOption {
		id: string;
		displayName: string;
		username: string;
	}

	let {
		assignAll = $bindable(true),
		selectedRecipientIds = $bindable<string[]>([]),
		disabled = false,
	}: {
		assignAll: boolean;
		selectedRecipientIds: string[];
		disabled?: boolean;
	} = $props();

	let students = $state<StudentOption[]>([]);
	let loaded = $state(false);
	let loading = $state(false);

	async function loadStudents() {
		if (loaded || loading) return;
		loading = true;
		try {
			const res = await api.users.get({
				query: { role: 'student', limit: 100 },
			});
			students = unwrapApi(res).data.map((u) => ({
				id: u.id,
				displayName: u.displayName,
				username: u.username,
			}));
			loaded = true;
		} catch {
			students = [];
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		if (!assignAll) {
			void loadStudents();
		}
	});

	function toggleRecipient(userId: string) {
		selectedRecipientIds = selectedRecipientIds.includes(userId)
			? selectedRecipientIds.filter((id) => id !== userId)
			: [...selectedRecipientIds, userId];
	}
</script>

<div class="flex flex-col gap-2">
	<span class="text-sm font-medium text-foreground">Ditujukan kepada</span>
	<div class="grid grid-cols-2 gap-1.5">
		<Button
			type="button"
			variant={assignAll ? 'default' : 'outline'}
			size="xs"
			{disabled}
			onclick={() => (assignAll = true)}
		>
			Semua siswa
		</Button>
		<Button
			type="button"
			variant={!assignAll ? 'default' : 'outline'}
			size="xs"
			{disabled}
			onclick={() => (assignAll = false)}
		>
			Siswa tertentu
		</Button>
	</div>

	{#if !assignAll}
		<div class="max-h-48 overflow-y-auto rounded-xl border border-border p-2">
			{#if loading}
				<div class="flex flex-col gap-2 p-1">
					<Skeleton class="h-6 w-full rounded-md" />
					<Skeleton class="h-6 w-4/5 rounded-md" />
					<Skeleton class="h-6 w-5/6 rounded-md" />
				</div>
			{:else if students.length === 0}
				<p class="text-muted-foreground p-2 text-xs">
					Daftar siswa belum tersedia
				</p>
			{:else}
				<div class="flex flex-col gap-1">
					{#each students as student (student.id)}
						<label
							for={`recipient-${student.id}`}
							class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-muted/60"
						>
							<Checkbox
								id={`recipient-${student.id}`}
								checked={selectedRecipientIds.includes(student.id)}
								onCheckedChange={() => toggleRecipient(student.id)}
							/>
							<span class="truncate">{student.displayName}</span>
						</label>
					{/each}
				</div>
			{/if}
		</div>
		<p class="text-muted-foreground text-xs">
			{selectedRecipientIds.length} siswa dipilih
		</p>
	{/if}
</div>
