import { escapeXml } from '#lib/utils/treasury';
import { buildZip } from './zip';

/**
 * Converts a 0-based column index into an Excel column reference (`A`, `B`, ... `AA`).
 * @param index Zero-based column index.
 */
function colName(index: number) {
	let n = index + 1;
	let name = '';
	while (n > 0) {
		const rem = (n - 1) % 26;
		name = String.fromCharCode(65 + rem) + name;
		n = Math.floor((n - 1) / 26);
	}
	return name;
}

/**
 * Encodes an inline-string cell XML element.
 * @param ref Cell address (e.g. `A1`).
 * @param value Text value to embed safely.
 * @param style Style index in `styles.xml`.
 */
function textCell(ref: string, value: string, style = 0) {
	return `<c r="${ref}" t="inlineStr" s="${style}"><is><t>${escapeXml(value)}</t></is></c>`;
}

/**
 * Encodes a numeric cell XML element.
 * @param ref Cell address (e.g. `B2`).
 * @param value Numeric value.
 * @param style Style index in `styles.xml`.
 */
function numberCell(ref: string, value: number, style = 2) {
	return `<c r="${ref}" s="${style}"><v>${value}</v></c>`;
}

/**
 * Builds a minimal valid OOXML `.xlsx` workbook with `Summary` and `Transactions` sheets.
 * Reuses the zero-dependency `buildZip` archiver from Daily Journals.
 * @param data Treasury summary metadata and ordered transactions list.
 * @returns `.xlsx` archive bytes.
 */
export function buildTreasuryWorkbook(data: TreasuryWorkbookData): Uint8Array {
	const periodLabel =
		data.from && data.to
			? `${data.from} to ${data.to}`
			: data.from
				? `From ${data.from}`
				: data.to
					? `Up to ${data.to}`
					: 'All time';

	const summaryRows = [
		`<row r="1">${textCell('A1', 'XI RPL Class Treasury Recap', 1)}</row>`,
		`<row r="2">${textCell('A2', 'Period', 1)}${textCell('B2', periodLabel)}</row>`,
		`<row r="3">${textCell('A3', 'Weekly Fee (IDR)', 1)}${numberCell('B3', data.weeklyFee)}</row>`,
		`<row r="4">${textCell('A4', 'Total Income (IDR)', 1)}${numberCell('B4', data.totalIncome)}</row>`,
		`<row r="5">${textCell('A5', 'Total Expenses (IDR)', 1)}${numberCell('B5', data.totalExpenses)}</row>`,
		`<row r="6">${textCell('A6', 'Balance (IDR)', 1)}${numberCell('B6', data.balance)}</row>`,
		`<row r="7">${textCell('A7', 'Transactions Count', 1)}${numberCell('B7', data.transactions.length, 0)}</row>`,
	].join('');

	const summarySheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols><col min="1" max="1" width="26" customWidth="1"/><col min="2" max="2" width="26" customWidth="1"/></cols>
  <sheetData>${summaryRows}</sheetData>
</worksheet>`;

	const headers = [
		'Date',
		'Type',
		'Income Source',
		'Title',
		'Description',
		'Student',
		'Amount (IDR)',
		'Recorded By',
	];
	const txRows = [
		`<row r="1">${headers.map((h, i) => textCell(`${colName(i)}1`, h, 1)).join('')}</row>`,
		...data.transactions.map((tx, idx) => {
			const r = idx + 2;
			const sourceLabel =
				tx.type === 'income'
					? tx.incomeSource === 'dues'
						? 'Dari Kas'
						: 'Dari Luar'
					: '';
			return `<row r="${r}">${[
				textCell(`A${r}`, tx.transactionDate),
				textCell(`B${r}`, tx.type),
				textCell(`C${r}`, sourceLabel),
				textCell(`D${r}`, tx.title),
				textCell(`E${r}`, tx.description ?? ''),
				textCell(`F${r}`, tx.studentName ?? ''),
				numberCell(`G${r}`, tx.amount),
				textCell(`H${r}`, tx.recordedByName ?? ''),
			].join('')}</row>`;
		}),
	].join('');

	const txSheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="14" customWidth="1"/>
    <col min="2" max="2" width="10" customWidth="1"/>
    <col min="3" max="3" width="14" customWidth="1"/>
    <col min="4" max="4" width="28" customWidth="1"/>
    <col min="5" max="5" width="32" customWidth="1"/>
    <col min="6" max="6" width="22" customWidth="1"/>
    <col min="7" max="7" width="16" customWidth="1"/>
    <col min="8" max="8" width="22" customWidth="1"/>
  </cols>
  <sheetData>${txRows}</sheetData>
</worksheet>`;

	const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

	const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

	const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Summary" sheetId="1" r:id="rId1"/>
    <sheet name="Transactions" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`;

	const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

	const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="#,##0"/>
  </numFmts>
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/></font>
  </fonts>
  <fills count="2">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>`;

	return buildZip([
		{ name: '[Content_Types].xml', data: contentTypes },
		{ name: '_rels/.rels', data: rootRels },
		{ name: 'xl/workbook.xml', data: workbook },
		{ name: 'xl/_rels/workbook.xml.rels', data: workbookRels },
		{ name: 'xl/styles.xml', data: styles },
		{ name: 'xl/worksheets/sheet1.xml', data: summarySheet },
		{ name: 'xl/worksheets/sheet2.xml', data: txSheet },
	]);
}

interface TreasuryWorkbookData {
	from: string | null;
	to: string | null;
	weeklyFee: number;
	totalIncome: number;
	totalExpenses: number;
	balance: number;
	transactions: Array<{
		transactionDate: string;
		type: 'income' | 'expense';
		incomeSource: 'dues' | 'external' | null;
		title: string;
		description: string | null;
		studentName: string | null;
		amount: number;
		recordedByName: string | null;
	}>;
}
