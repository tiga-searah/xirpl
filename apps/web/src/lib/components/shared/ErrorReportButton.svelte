<script lang="ts">
	import IconBug from '@tabler/icons-svelte-runes/icons/bug';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import { toast } from 'svelte-sonner';
	import { sendErrorReport } from '#lib/api/error-report.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';

	let {
		error,
		status,
		code,
		message,
		details,
		variant = 'outline',
		size = 'default',
		class: className,
	}: {
		error?: unknown;
		status?: number;
		code?: string;
		message?: string;
		details?: unknown;
		variant?: 'outline' | 'secondary' | 'ghost' | 'default' | 'destructive';
		size?: 'sm' | 'default' | 'lg';
		class?: string;
	} = $props();

	let sending = $state(false);
	let reportedId = $state<string | null>(null);

	async function handleReport() {
		if (sending || reportedId) return;
		sending = true;
		try {
			const data = await sendErrorReport({
				error,
				status,
				code,
				message,
				details,
			});
			reportedId = data.reportId;
			toast.success(
				data.delivered
					? `Laporan terkirim ke admin (#${data.reportId}).`
					: `Laporan tercatat (#${data.reportId}).`,
			);
		} catch {
			toast.error('Gagal mengirim laporan error.');
		} finally {
			sending = false;
		}
	}
</script>

<Button
	type="button"
	{variant}
	{size}
	class={className}
	disabled={sending || Boolean(reportedId)}
	onclick={() => void handleReport()}
>
	{#if sending}
		<Spinner data-icon="inline-start" />
		Mengirim...
	{:else if reportedId}
		<IconCheck data-icon="inline-start" stroke={2.25} />
		Dilaporkan (#{reportedId})
	{:else}
		<IconBug data-icon="inline-start" stroke={2} />
		Laporkan masalah
	{/if}
</Button>
