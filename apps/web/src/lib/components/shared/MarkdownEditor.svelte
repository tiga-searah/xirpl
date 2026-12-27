<script lang="ts">
	import IconBold from '@tabler/icons-svelte-runes/icons/bold';
	import IconClearFormatting from '@tabler/icons-svelte-runes/icons/clear-formatting';
	import IconEye from '@tabler/icons-svelte-runes/icons/eye';
	import IconItalic from '@tabler/icons-svelte-runes/icons/italic';
	import IconLink from '@tabler/icons-svelte-runes/icons/link';
	import IconList from '@tabler/icons-svelte-runes/icons/list';
	import IconUnderline from '@tabler/icons-svelte-runes/icons/underline';
	import { tick } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { renderMarkdownHighlight } from './markdown.js';
	import MarkdownContent from './MarkdownContent.svelte';

	let {
		id,
		value = $bindable(''),
		placeholder = 'Tulis instruksi (mendukung Markdown)...',
		rows = 5,
	}: {
		id?: string;
		value?: string;
		placeholder?: string;
		rows?: number;
	} = $props();

	let textareaRef = $state<HTMLTextAreaElement | null>(null);
	let backdropRef = $state<HTMLDivElement | null>(null);
	let preview = $state(false);
	let highlightedHtml = $derived(renderMarkdownHighlight(value));

	function syncScroll() {
		if (!textareaRef || !backdropRef) return;
		backdropRef.scrollTop = textareaRef.scrollTop;
		backdropRef.scrollLeft = textareaRef.scrollLeft;
	}

	function isExactItalicMarker(text: string, index: number): boolean {
		return (
			text[index] === '*' &&
			text[index - 1] !== '*' &&
			text[index + 1] !== '*'
		);
	}

	async function wrapSelection(
		prefix: string,
		suffix: string,
		fallbackText: string,
	) {
		const el = textareaRef;
		if (!el) return;
		const start = el.selectionStart;
		const end = el.selectionEnd;
		const selected = value.slice(start, end);
		const pLen = prefix.length;
		const sLen = suffix.length;

		// Case 1: markers sit directly outside the current selection.
		const hasOuter =
			start >= pLen &&
			end + sLen <= value.length &&
			value.slice(start - pLen, start) === prefix &&
			value.slice(end, end + sLen) === suffix &&
			(prefix !== '*' ||
				(isExactItalicMarker(value, start - 1) &&
					isExactItalicMarker(value, end)));

		if (hasOuter) {
			value = `${value.slice(0, start - pLen)}${selected}${value.slice(end + sLen)}`;
			await tick();
			el.focus();
			el.setSelectionRange(start - pLen, end - pLen);
			return;
		}

		// Case 2: markers are included inside the current selection.
		const hasInner =
			selected.length >= pLen + sLen &&
			selected.startsWith(prefix) &&
			selected.endsWith(suffix) &&
			(prefix !== '*' ||
				(!selected.startsWith('**') && !selected.endsWith('**')));

		if (hasInner) {
			const unwrapped = selected.slice(pLen, selected.length - sLen);
			value = `${value.slice(0, start)}${unwrapped}${value.slice(end)}`;
			await tick();
			el.focus();
			el.setSelectionRange(start, start + unwrapped.length);
			return;
		}

		// Case 3: wrap selection (or insert fallback text).
		const text = selected || fallbackText;
		value = `${value.slice(0, start)}${prefix}${text}${suffix}${value.slice(end)}`;
		await tick();
		el.focus();
		el.setSelectionRange(start + pLen, start + pLen + text.length);
	}

	async function toggleBulletList() {
		const el = textareaRef;
		if (!el) return;
		const start = el.selectionStart;
		const end = el.selectionEnd;
		const lineStart = value.lastIndexOf('\n', start - 1) + 1;
		const rawEnd = value.indexOf('\n', end);
		const lineEnd = rawEnd === -1 ? value.length : rawEnd;
		const block = value.slice(lineStart, lineEnd);
		const lines = block.split('\n');
		const allBulleted = lines.every((l) => l.startsWith('- '));
		const nextBlock = lines
			.map((l) => (allBulleted ? l.slice(2) : `- ${l}`))
			.join('\n');
		value = `${value.slice(0, lineStart)}${nextBlock}${value.slice(lineEnd)}`;
		await tick();
		el.focus();
		el.setSelectionRange(lineStart, lineStart + nextBlock.length);
	}

	async function insertLink() {
		const el = textareaRef;
		if (!el) return;
		const start = el.selectionStart;
		const end = el.selectionEnd;
		const selected = value.slice(start, end) || 'teks tautan';
		const snippet = `[${selected}](https://)`;
		value = `${value.slice(0, start)}${snippet}${value.slice(end)}`;
		await tick();
		el.focus();
		const urlStart = start + selected.length + 3;
		el.setSelectionRange(urlStart, urlStart + 'https://'.length);
	}

	async function clearFormatting() {
		const el = textareaRef;
		if (!el) return;
		const start = el.selectionStart;
		const end = el.selectionEnd;
		if (start === end) return;
		const cleaned = value
			.slice(start, end)
			.replace(/\*\*([^*]+)\*\*/g, '$1')
			.replace(/\*([^*]+)\*/g, '$1')
			.replace(/<u>([\s\S]*?)<\/u>/g, '$1')
			.replace(/^[-*]\s+/gm, '')
			.replace(/^\d+\.\s+/gm, '');
		value = `${value.slice(0, start)}${cleaned}${value.slice(end)}`;
		await tick();
		el.focus();
		el.setSelectionRange(start, start + cleaned.length);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
		const key = event.key.toLowerCase();
		if (key === 'b' && !event.shiftKey) {
			event.preventDefault();
			void wrapSelection('**', '**', 'teks tebal');
		} else if (key === 'i' && !event.shiftKey) {
			event.preventDefault();
			void wrapSelection('*', '*', 'teks miring');
		} else if (key === 'u' && !event.shiftKey) {
			event.preventDefault();
			void wrapSelection('<u>', '</u>', 'teks garis bawah');
		}
	}
</script>

<div class="overflow-hidden rounded-xl border border-border bg-card">
	<div
		class="flex flex-wrap items-center justify-between gap-1 border-b border-border bg-muted/40 px-2 py-1.5"
	>
		<div class="flex flex-wrap items-center gap-0.5">
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Tebal (Ctrl+B)"
							disabled={preview}
							onclick={() => void wrapSelection('**', '**', 'teks tebal')}
						>
							<IconBold class="size-4" />
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Tebal (Ctrl+B)</Tooltip.Content>
			</Tooltip.Root>

			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Miring (Ctrl+I)"
							disabled={preview}
							onclick={() => void wrapSelection('*', '*', 'teks miring')}
						>
							<IconItalic class="size-4" />
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Miring (Ctrl+I)</Tooltip.Content>
			</Tooltip.Root>

			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Garis bawah (Ctrl+U)"
							disabled={preview}
							onclick={() =>
								void wrapSelection('<u>', '</u>', 'teks garis bawah')}
						>
							<IconUnderline class="size-4" />
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Garis bawah (Ctrl+U)</Tooltip.Content>
			</Tooltip.Root>

			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Daftar poin"
							disabled={preview}
							onclick={() => void toggleBulletList()}
						>
							<IconList class="size-4" />
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Daftar poin</Tooltip.Content>
			</Tooltip.Root>

			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Sisipkan tautan"
							disabled={preview}
							onclick={() => void insertLink()}
						>
							<IconLink class="size-4" />
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Sisipkan tautan</Tooltip.Content>
			</Tooltip.Root>

			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label="Hapus format"
							disabled={preview}
							onclick={() => void clearFormatting()}
						>
							<IconClearFormatting class="size-4" />
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Hapus format</Tooltip.Content>
			</Tooltip.Root>
		</div>

		<Button
			type="button"
			variant={preview ? 'secondary' : 'ghost'}
			size="xs"
			onclick={() => (preview = !preview)}
		>
			<IconEye data-icon="inline-start" />
			{preview ? 'Edit' : 'Pratinjau'}
		</Button>
	</div>

	{#if preview}
		<div class="min-h-28 px-3 py-2.5">
			{#if value.trim()}
				<MarkdownContent content={value} />
			{:else}
				<p class="text-muted-foreground text-xs">Tidak ada pratinjau.</p>
			{/if}
		</div>
	{:else}
		<div class="grid min-h-28">
			<div
				bind:this={backdropRef}
				aria-hidden="true"
				class="pointer-events-none col-start-1 row-start-1 overflow-hidden whitespace-pre-wrap wrap-break-word px-3 py-2 text-sm leading-relaxed text-foreground"
			>
				{#if value}
					<!-- eslint-disable-next-line svelte/no-at-html-tags -->
					{@html highlightedHtml}
				{:else}
					<span class="text-muted-foreground">{placeholder}</span>
				{/if}
			</div>
			<textarea
				{id}
				bind:this={textareaRef}
				bind:value
				{rows}
				aria-label="Instruksi tugas"
				onscroll={syncScroll}
				onkeydown={handleKeydown}
				class="col-start-1 row-start-1 w-full resize-y border-0 bg-transparent px-3 py-2 text-sm leading-relaxed text-transparent caret-foreground outline-none selection:bg-brand/25 selection:text-transparent focus-visible:ring-0"
			></textarea>
		</div>
	{/if}
</div>
