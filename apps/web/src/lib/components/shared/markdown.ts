function escapeHtml(text: string): string {
	return text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

function formatInline(escaped: string): string {
	return escaped
		.replace(/`([^`]+)`/g, '<code>$1</code>')
		.replace(
			/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
			'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
		)
		.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
		.replace(/\*([^*]+)\*/g, '<em>$1</em>')
		.replace(/&lt;u&gt;([\s\S]*?)&lt;\/u&gt;/g, '<u>$1</u>');
}

/**
 * Renders a safe subset of Markdown to HTML (all raw HTML is escaped first).
 * Supports headings, bold, italic, underline (`<u>`), inline code, links (http/https), and lists.
 */
export function renderSafeMarkdown(input: string): string {
	const lines = escapeHtml(input).split(/\r?\n/);
	const out: string[] = [];
	let listType: 'ul' | 'ol' | null = null;
	const paragraph: string[] = [];

	const flushParagraph = () => {
		if (paragraph.length > 0) {
			out.push(`<p>${paragraph.map(formatInline).join('<br>')}</p>`);
			paragraph.length = 0;
		}
	};

	const closeList = () => {
		if (listType) {
			out.push(`</${listType}>`);
			listType = null;
		}
	};

	for (const rawLine of lines) {
		const trimmed = rawLine.trim();

		if (!trimmed) {
			flushParagraph();
			closeList();
			continue;
		}

		const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
		if (headingMatch) {
			flushParagraph();
			closeList();
			const level = headingMatch[1]?.length ?? 3;
			out.push(`<h${level}>${formatInline(headingMatch[2] ?? '')}</h${level}>`);
			continue;
		}

		const ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
		if (ulMatch) {
			flushParagraph();
			if (listType !== 'ul') {
				closeList();
				listType = 'ul';
				out.push('<ul>');
			}
			out.push(`<li>${formatInline(ulMatch[1] ?? '')}</li>`);
			continue;
		}

		const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
		if (olMatch) {
			flushParagraph();
			if (listType !== 'ol') {
				closeList();
				listType = 'ol';
				out.push('<ol>');
			}
			out.push(`<li>${formatInline(olMatch[1] ?? '')}</li>`);
			continue;
		}

		closeList();
		paragraph.push(rawLine);
	}

	flushParagraph();
	closeList();
	return out.join('');
}

/**
 * Renders text with identical character metrics to a plain textarea, styling
 * Markdown symbols with low opacity so the editor overlay stays caret-aligned.
 */
export function renderMarkdownHighlight(input: string): string {
	const escaped = escapeHtml(input);
	const lines = escaped.split(/\r?\n/);

	const highlighted = lines.map((line) => {
		let next = line;

		// Line-start markers (keep same font-size so caret metrics stay 1:1)
		next = next.replace(
			/^(#{1,3})(\s+)(.*)$/,
			'<span class="opacity-35">$1</span>$2<span class="font-bold">$3</span>',
		);
		next = next.replace(
			/^([-*])(\s+)(.*)$/,
			'<span class="opacity-45 font-bold">$1</span>$2$3',
		);

		// Inline formatting (keep markers in flow with low opacity)
		next = next
			.replace(
				/`([^`]+)`/g,
				'<span class="opacity-35">`</span><span class="rounded bg-muted">$1</span><span class="opacity-35">`</span>',
			)
			.replace(
				/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
				'<span class="opacity-35">[</span><span class="text-brand-ink underline">$1</span><span class="opacity-35">]($2)</span>',
			)
			.replace(
				/\*\*([^*]+)\*\*/g,
				'<span class="opacity-35 font-normal">**</span><strong class="font-bold">$1</strong><span class="opacity-35 font-normal">**</span>',
			)
			.replace(
				/(^|[^*])\*([^*]+)\*(?!\*)/g,
				'$1<span class="opacity-35 font-normal">*</span><em class="italic">$2</em><span class="opacity-35 font-normal">*</span>',
			)
			.replace(
				/&lt;u&gt;([\s\S]*?)&lt;\/u&gt;/g,
				'<span class="opacity-35">&lt;u&gt;</span><span class="underline">$1</span><span class="opacity-35">&lt;/u&gt;</span>',
			);

		return next;
	});

	// Preserve trailing newline height so caret aligns on blank last lines
	return `${highlighted.join('\n')}\n`;
}
