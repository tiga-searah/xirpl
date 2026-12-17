import { isBonusMonth } from '@xirpl/shared';
import type { MonthlyJournalXlsxRecap } from '../service';
import {
  buildDrawingRelsXml,
  buildDrawingXml,
  buildPieChartXml,
  buildTrendChartXml,
} from './charts';
import { METADATA_XML, STYLES_XML, THEME_XML } from './theme-styles';
import { buildZip, type ZipEntry } from './zip';

const CHECK_DONE = '🗹';
const CHECK_SKIP = '☒';
const CHECK_EMPTY = '☐';

function escXml(v: string | number): string {
  return String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function excelMonthSerial(year: number, monthNo: number): number {
  const utc = Date.UTC(year, monthNo - 1, 1);
  const epoch = Date.UTC(1899, 11, 30);
  return Math.floor((utc - epoch) / 86_400_000);
}

function maxStreak(scores: number[]): number {
  let cur = 0;
  let best = 0;
  for (const s of scores) {
    cur = s === 30 ? cur + 1 : 0;
    if (cur > best) best = cur;
  }
  return best;
}

class SharedStrings {
  private map = new Map<string, number>();
  private list: string[] = [];
  private count = 0;

  idx(str: string): number {
    this.count++;
    const existing = this.map.get(str);
    if (existing !== undefined) return existing;
    const id = this.list.length;
    this.map.set(str, id);
    this.list.push(str);
    return id;
  }

  toXml(): string {
    const items = this.list.map((s) => `<si><t>${escXml(s)}</t></si>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${this.count}" uniqueCount="${this.list.length}">${items}</sst>`;
  }
}

function cellStr(ref: string, s: number | null, sstIdx: number): string {
  const sAttr = s !== null ? ` s="${s}"` : '';
  return `<c r="${ref}"${sAttr} t="s"><v>${sstIdx}</v></c>`;
}

function cellNum(ref: string, s: number | null, val: number): string {
  const sAttr = s !== null ? ` s="${s}"` : '';
  return `<c r="${ref}"${sAttr}><v>${val}</v></c>`;
}

function cellEmpty(ref: string, s: number): string {
  return `<c r="${ref}" s="${s}"/>`;
}

function cellFormula(
  ref: string,
  s: number | null,
  formula: string,
  cached: number,
  extraAttr = '',
): string {
  const sAttr = s !== null ? ` s="${s}"` : '';
  return `<c r="${ref}"${sAttr}${extraAttr}><f>${escXml(formula)}</f><v>${cached}</v></c>`;
}

function cellArrayFormula(
  ref: string,
  s: number,
  formula: string,
  cached: number,
): string {
  return `<c r="${ref}" s="${s}" cm="1"><f t="array" ref="${ref}">${escXml(formula)}</f><v>${cached}</v></c>`;
}

export async function renderJournalXlsx(
  recap: MonthlyJournalXlsxRecap,
): Promise<Uint8Array> {
  const sst = new SharedStrings();
  const rowsXml: string[] = [];
  const merges: string[] = ['A1:T1', 'A2:T2'];
  const condFormats: string[] = [];
  const studentBases: number[] = [];
  const chartEntries: ZipEntry[] = [];

  // Row 1 & Row 2: Title and Month
  const titleCells = [
    cellStr('A1', 1, sst.idx('Rekap Jurnal Kebiasaan')),
    ...'BCDEFGHIJKLMNOPQRST'.split('').map((col) => cellEmpty(`${col}1`, 1)),
  ].join('');
  rowsXml.push(`<row r="1" ht="15.6">${titleCells}</row>`);

  const serial = excelMonthSerial(recap.year, recap.monthNo);
  const monthCells = [
    cellNum('A2', 2, serial),
    ...'BCDEFGHIJKLMNOPQRST'.split('').map((col) => cellEmpty(`${col}2`, 2)),
  ].join('');
  rowsXml.push(`<row r="2" ht="15.6">${monthCells}</row>`);

  const blockStride = recap.daysInMonth + 4;
  const bonus = isBonusMonth(recap.month);
  let cfPriority = 1;

  for (let idx = 0; idx < recap.students.length; idx++) {
    const student = recap.students[idx]!;
    const base = 4 + idx * blockStride;
    const h1 = base + 1;
    const h2 = base + 2;
    const dStart = base + 3;
    const dEnd = base + 2 + recap.daysInMonth;
    const rPie = base + 17;
    const rStat = dEnd - 3;

    studentBases.push(base);

    // Merges for student block
    merges.push(
      `C${base}:T${base}`,
      `A${h1}:A${h2}`,
      `B${h1}:B${h2}`,
      `C${h1}:E${h1}`,
      `F${h1}:J${h1}`,
      `K${h1}:O${h1}`,
      `P${h1}:T${h1}`,
    );

    // Student header row
    const nisStr = String(student.nis);
    const nisNum = /^\d+$/.test(nisStr) ? Number(nisStr) : null;
    const headerRowCells = [
      cellNum(`A${base}`, 4, idx + 1),
      nisNum !== null
        ? cellNum(`B${base}`, 4, nisNum)
        : cellStr(`B${base}`, 4, sst.idx(nisStr)),
      cellStr(`C${base}`, 5, sst.idx(student.name.toUpperCase())),
      ...'DEFGHIJKLMNOPQRST'
        .split('')
        .map((col) => cellEmpty(`${col}${base}`, 5)),
    ].join('');
    rowsXml.push(
      `<row r="${base}" ht="19.8" customHeight="1">${headerRowCells}</row>`,
    );

    // Table header row 1
    const h1Cells = [
      cellStr(`A${h1}`, 6, sst.idx('Tgl')),
      cellStr(`B${h1}`, 6, sst.idx('Total Poin')),
      cellStr(`C${h1}`, 7, sst.idx('Kehadiran')),
      cellEmpty(`D${h1}`, 7),
      cellEmpty(`E${h1}`, 7),
      cellStr(`F${h1}`, 11, sst.idx('Ibadah')),
      ...'GHIJ'.split('').map((col) => cellEmpty(`${col}${h1}`, 11)),
      cellStr(`K${h1}`, 12, sst.idx('Olahraga')),
      ...'LMNO'.split('').map((col) => cellEmpty(`${col}${h1}`, 12)),
      cellStr(`P${h1}`, 14, sst.idx('Belajar')),
      ...'QRST'.split('').map((col) => cellEmpty(`${col}${h1}`, 14)),
    ].join('');
    rowsXml.push(`<row r="${h1}">${h1Cells}</row>`);

    // Table header row 2
    const h2Cells = [
      cellEmpty(`A${h2}`, 6),
      cellEmpty(`B${h2}`, 6),
      cellStr(`C${h2}`, 8, sst.idx('Waktu')),
      cellStr(`D${h2}`, 8, sst.idx('Status')),
      cellStr(`E${h2}`, 8, sst.idx('Poin')),
      cellStr(`F${h2}`, 10, sst.idx('Tahajud')),
      cellStr(`G${h2}`, 10, sst.idx('Dhuha')),
      cellStr(`H${h2}`, 10, sst.idx('Q. Subuh')),
      cellStr(`I${h2}`, 10, sst.idx('B. Isya')),
      cellStr(`J${h2}`, 10, sst.idx('Poin')),
      cellStr(`K${h2}`, 13, sst.idx('#')),
      cellStr(`L${h2}`, 13, sst.idx('Jenis')),
      cellStr(`M${h2}`, 13, sst.idx('Durasi')),
      cellStr(`N${h2}`, 13, sst.idx('Alasan')),
      cellStr(`O${h2}`, 13, sst.idx('Poin')),
      cellStr(`P${h2}`, 15, sst.idx('#')),
      cellStr(`Q${h2}`, 15, sst.idx('Topik')),
      cellStr(`R${h2}`, 15, sst.idx('Media')),
      cellStr(`S${h2}`, 15, sst.idx('Alasan')),
      cellStr(`T${h2}`, 15, sst.idx('Poin')),
    ].join('');
    rowsXml.push(`<row r="${h2}" ht="14.4" customHeight="1">${h2Cells}</row>`);

    // Precompute student totals for cached formula values and chart caches
    const totalSeries: number[] = [];
    const checkinSeries: number[] = [];
    const ibadahSeries: number[] = [];
    const olahragaSeries: number[] = [];
    const belajarSeries: number[] = [];

    for (const d of student.days) {
      totalSeries.push(d.total);
      checkinSeries.push(d.checkin.score);
      ibadahSeries.push(d.ibadah.score);
      olahragaSeries.push(d.olahraga.score);
      belajarSeries.push(d.belajar.score);
    }

    const sumCheckin = checkinSeries.reduce((a, b) => a + b, 0);
    const sumIbadah = ibadahSeries.reduce((a, b) => a + b, 0);
    const sumOlahraga = olahragaSeries.reduce((a, b) => a + b, 0);
    const sumBelajar = belajarSeries.reduce((a, b) => a + b, 0);
    const sumTotal = totalSeries.reduce((a, b) => a + b, 0);
    const streak = maxStreak(checkinSeries);
    const lateCount = checkinSeries.filter((s) => s < 30).length;
    const absentCount = checkinSeries.filter((s) => s === 0).length;
    const avgDailyPct = sumTotal / recap.daysInMonth / 100;

    // Data rows (days 1..daysInMonth)
    for (let i = 0; i < student.days.length; i++) {
      const d = student.days[i]!;
      const r = dStart + i;
      const totalFormula = bonus
        ? `MIN(100,ROUND(SUM(T${r},O${r},J${r},E${r})*1.5,0))`
        : `SUM(T${r},O${r},J${r},E${r})`;
      const cells: string[] = [
        cellNum(`A${r}`, 3, d.day),
        cellFormula(`B${r}`, 3, totalFormula, d.total),
        d.checkin.timeFraction !== null
          ? cellNum(`C${r}`, 18, d.checkin.timeFraction)
          : cellEmpty(`C${r}`, 3),
        d.checkin.status
          ? cellStr(`D${r}`, 3, sst.idx(d.checkin.status))
          : cellEmpty(`D${r}`, 3),
        cellNum(`E${r}`, 3, d.checkin.score),
        cellStr(
          `F${r}`,
          9,
          sst.idx(d.ibadah.tahajud ? CHECK_DONE : CHECK_EMPTY),
        ),
        cellStr(`G${r}`, 9, sst.idx(d.ibadah.dhuha ? CHECK_DONE : CHECK_EMPTY)),
        cellStr(
          `H${r}`,
          9,
          sst.idx(d.ibadah.qabliyahSubuh ? CHECK_DONE : CHECK_EMPTY),
        ),
        cellStr(
          `I${r}`,
          9,
          sst.idx(d.ibadah.badiyahIsya ? CHECK_DONE : CHECK_EMPTY),
        ),
        cellNum(`J${r}`, 3, d.ibadah.score),
        cellStr(
          `K${r}`,
          9,
          sst.idx(
            d.olahraga.state === 'done'
              ? CHECK_DONE
              : d.olahraga.state === 'skipped'
                ? CHECK_SKIP
                : CHECK_EMPTY,
          ),
        ),
        d.olahraga.jenis
          ? cellStr(`L${r}`, 3, sst.idx(d.olahraga.jenis))
          : cellEmpty(`L${r}`, 3),
        d.olahraga.durasi
          ? cellStr(`M${r}`, 3, sst.idx(d.olahraga.durasi))
          : cellEmpty(`M${r}`, 3),
        d.olahraga.alasan
          ? cellStr(`N${r}`, 3, sst.idx(d.olahraga.alasan))
          : cellEmpty(`N${r}`, 3),
        cellNum(`O${r}`, 3, d.olahraga.score),
        cellStr(
          `P${r}`,
          9,
          sst.idx(
            d.belajar.state === 'done'
              ? CHECK_DONE
              : d.belajar.state === 'skipped'
                ? CHECK_SKIP
                : CHECK_EMPTY,
          ),
        ),
        d.belajar.topik
          ? cellStr(`Q${r}`, 3, sst.idx(d.belajar.topik))
          : cellEmpty(`Q${r}`, 3),
        d.belajar.media
          ? cellStr(`R${r}`, 3, sst.idx(d.belajar.media))
          : cellEmpty(`R${r}`, 3),
        d.belajar.alasan
          ? cellStr(`S${r}`, 3, sst.idx(d.belajar.alasan))
          : cellEmpty(`S${r}`, 3),
        cellNum(`T${r}`, 3, d.belajar.score),
      ];

      // Hidden pie chart data (behind Distribusi Modul chart at rPie..rPie+3)
      if (r === rPie) {
        cells.push(
          cellStr(`V${r}`, null, sst.idx('Kehadiran')),
          cellFormula(`W${r}`, null, `SUM(E${dStart}:E${dEnd})`, sumCheckin),
        );
      } else if (r === rPie + 1) {
        cells.push(
          cellStr(`V${r}`, null, sst.idx('Ibadah')),
          cellFormula(`W${r}`, null, `SUM(J${dStart}:J${dEnd})`, sumIbadah),
        );
      } else if (r === rPie + 2) {
        cells.push(
          cellStr(`V${r}`, null, sst.idx('Olahraga')),
          cellFormula(`W${r}`, null, `SUM(O${dStart}:O${dEnd})`, sumOlahraga),
        );
      } else if (r === rPie + 3) {
        cells.push(
          cellStr(`V${r}`, null, sst.idx('Belajar')),
          cellFormula(`W${r}`, null, `SUM(T${dStart}:T${dEnd})`, sumBelajar),
        );
      }

      // Summary stats (at rStat..rStat+2)
      if (r === rStat) {
        cells.push(
          cellStr(`V${r}`, 3, sst.idx('Streak Maks.')),
          cellArrayFormula(
            `W${r}`,
            16,
            `MAX(_xlfn.SCAN(0,E${dStart}:E${dEnd},_xlfn.LAMBDA(_xlpm.a,_xlpm.v,IF(_xlpm.v=30,_xlpm.a+1,0))))`,
            streak,
          ),
          cellStr(`Y${r}`, 3, sst.idx('Terlambat')),
          cellFormula(
            `Z${r}`,
            16,
            `COUNTIF(E${dStart}:E${dEnd},"<30")`,
            lateCount,
          ),
        );
      } else if (r === rStat + 1) {
        cells.push(
          cellStr(`V${r}`, 3, sst.idx('Total Poin')),
          cellFormula(`W${r}`, 16, `SUM(B${dStart}:B${dEnd})`, sumTotal),
          cellStr(`Y${r}`, 3, sst.idx('Absen')),
          cellFormula(
            `Z${r}`,
            16,
            `COUNTIF(E${dStart}:E${dEnd},"0")`,
            absentCount,
          ),
        );
      } else if (r === rStat + 2) {
        cells.push(
          cellStr(`V${r}`, 3, sst.idx('Rata-rata Harian')),
          cellFormula(
            `W${r}`,
            17,
            `AVERAGE(B${dStart}:B${dEnd})/100`,
            avgDailyPct,
          ),
        );
      }

      rowsXml.push(`<row r="${r}">${cells.join('')}</row>`);
    }

    // Conditional formatting (ISEVEN(ROW()) zebra stripes)
    const cfSpecs: [string, number][] = [
      [`A${dStart}:B${dEnd}`, 0],
      [`C${dStart}:E${dEnd}`, 1],
      [`F${dStart}:J${dEnd}`, 2],
      [`K${dStart}:K${dEnd}`, 3],
      [`L${dStart}:O${dEnd}`, 3],
      [`P${dStart}:P${dEnd}`, 4],
      [`Q${dStart}:T${dEnd}`, 4],
      [`V${rStat}:W${rStat + 2}`, 0],
      [`Y${rStat}:Z${rStat + 1}`, 0],
    ];
    for (const [sqref, dxfId] of cfSpecs) {
      condFormats.push(
        `<conditionalFormatting sqref="${sqref}"><cfRule type="expression" dxfId="${dxfId}" priority="${cfPriority++}"><formula>ISEVEN(ROW())</formula></cfRule></conditionalFormatting>`,
      );
    }

    // Charts for this student
    const trendChartNum = idx * 2 + 1;
    const pieChartNum = idx * 2 + 2;
    chartEntries.push(
      {
        name: `xl/charts/chart${trendChartNum}.xml`,
        data: buildTrendChartXml({
          dStart,
          dEnd,
          series: {
            total: totalSeries,
            checkin: checkinSeries,
            ibadah: ibadahSeries,
            olahraga: olahragaSeries,
            belajar: belajarSeries,
          },
        }),
      },
      {
        name: `xl/charts/chart${pieChartNum}.xml`,
        data: buildPieChartXml({
          rPie,
          pie: {
            checkin: sumCheckin,
            ibadah: sumIbadah,
            olahraga: sumOlahraga,
            belajar: sumBelajar,
          },
        }),
      },
    );
  }

  const hasCharts = chartEntries.length > 0;

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheetViews>
    <sheetView tabSelected="1" zoomScale="89" zoomScaleNormal="85" workbookViewId="0"/>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="14.4"/>
  <cols>
    <col min="1" max="1" width="3.77734375" customWidth="1"/>
    <col min="2" max="2" width="7.21875" customWidth="1"/>
    <col min="5" max="5" width="5.77734375" customWidth="1"/>
    <col min="6" max="9" width="8.5546875" customWidth="1"/>
    <col min="10" max="10" width="5.77734375" customWidth="1"/>
    <col min="11" max="11" width="3.88671875" customWidth="1"/>
    <col min="14" max="14" width="8.88671875" customWidth="1"/>
    <col min="15" max="15" width="5.77734375" customWidth="1"/>
    <col min="16" max="16" width="3.88671875" customWidth="1"/>
    <col min="18" max="19" width="8.88671875" customWidth="1"/>
    <col min="20" max="20" width="5.77734375" customWidth="1"/>
    <col min="21" max="21" width="3.109375" customWidth="1"/>
    <col min="22" max="22" width="14.44140625" bestFit="1" customWidth="1"/>
    <col min="23" max="23" width="8.88671875" customWidth="1"/>
    <col min="24" max="24" width="3.109375" customWidth="1"/>
    <col min="25" max="25" width="9.109375" bestFit="1" customWidth="1"/>
    <col min="26" max="26" width="8.88671875" customWidth="1"/>
    <col min="30" max="30" width="8.88671875" customWidth="1"/>
  </cols>
  <sheetData>${rowsXml.join('')}</sheetData>
  <mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>
  ${condFormats.join('')}
  <pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>
  <pageSetup orientation="portrait"/>
  ${hasCharts ? '<drawing r:id="rId1"/>' : ''}
</worksheet>`;

  const chartOverrides = chartEntries
    .map(
      (c) =>
        `<Override PartName="/${c.name}" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`,
    )
    .join('');

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>
  <Override PartName="/xl/metadata.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheetMetadata+xml"/>
  ${hasCharts ? '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' : ''}
  ${chartOverrides}
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <workbookPr defaultThemeVersion="202300"/>
  <bookViews><workbookView xWindow="0" yWindow="0" windowWidth="23256" windowHeight="14616"/></bookViews>
  <sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets>
  <calcPr calcId="191029" fullCalcOnLoad="1"/>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="theme/theme1.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>
  <Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sheetMetadata" Target="metadata.xml"/>
</Relationships>`;

  const sheetRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${hasCharts ? '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>' : ''}
</Relationships>`;

  const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>Rekap Jurnal Kebiasaan</dc:title>
  <dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString()}</dcterms:created>
</cp:coreProperties>`;

  const appXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>XIRPL Journal Recap</Application>
</Properties>`;

  const entries: ZipEntry[] = [
    { name: '[Content_Types].xml', data: contentTypesXml },
    { name: '_rels/.rels', data: rootRelsXml },
    { name: 'xl/workbook.xml', data: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', data: workbookRelsXml },
    { name: 'xl/worksheets/sheet1.xml', data: sheetXml },
    { name: 'xl/worksheets/_rels/sheet1.xml.rels', data: sheetRelsXml },
    { name: 'xl/theme/theme1.xml', data: THEME_XML },
    { name: 'xl/styles.xml', data: STYLES_XML },
    { name: 'xl/sharedStrings.xml', data: sst.toXml() },
    { name: 'xl/metadata.xml', data: METADATA_XML },
    { name: 'docProps/core.xml', data: coreXml },
    { name: 'docProps/app.xml', data: appXml },
  ];

  if (hasCharts) {
    entries.push(
      { name: 'xl/drawings/drawing1.xml', data: buildDrawingXml(studentBases) },
      {
        name: 'xl/drawings/_rels/drawing1.xml.rels',
        data: buildDrawingRelsXml(chartEntries.length),
      },
      ...chartEntries,
    );
  }

  return buildZip(entries);
}
