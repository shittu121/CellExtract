/**
 * wordExport.js
 * Exports the block-based Word-like report to a .doc file.
 * HTML .doc format — Word, LibreOffice, and WPS open it natively offline.
 * Accepts optional branding settings to customise colours, fonts, and logo.
 */

import { describeFilters } from './filterLogic';
import { computeSummaryTable } from './summaryLogic';

function dataBlockToHtml(block, primaryColor) {
    const { dataType, upload, column, columns, filters, rows = [], headers = [] } = block;
    const filterDesc = describeFilters(filters);
    const displayCols = dataType === 'values'
        ? [column]
        : (columns?.length > 0 ? columns : headers);

    const caption = dataType === 'values'
        ? `${column} from ${upload?.filename}${filterDesc ? ' · ' + filterDesc : ''} · ${rows.length} record(s)`
        : `Table: ${upload?.filename}${filterDesc ? ' · ' + filterDesc : ''} · ${rows.length} row(s)`;

    let body = '';
    if (dataType === 'values') {
        const values = rows.map(r => r[column]).filter(v => v != null && String(v).trim());
        body = `<p style="margin:4pt 0">${values.join(', ')}</p>`;
    } else {
        const headerCells = displayCols.map(c =>
            `<th style="border:1px solid #374151;padding:4px 8px;background:${primaryColor};color:#fff;font-weight:600;text-align:left">${c}</th>`
        ).join('');
        const dataRows = rows.map((row, i) =>
            `<tr style="background:${i % 2 === 0 ? '#fff' : '#f9fafb'}">${
                displayCols.map(c =>
                    `<td style="border:1px solid #d1d5db;padding:3px 8px">${row[c] ?? ''}</td>`
                ).join('')
            }</tr>`
        ).join('');
        body = `<table style="border-collapse:collapse;width:100%;margin:4pt 0;font-size:10pt">
  <thead><tr>${headerCells}</tr></thead>
  <tbody>${dataRows}</tbody>
</table>`;
    }

    return `<div style="margin:8pt 0;border:1px solid #9ca3af;background:#f9fafb">
  <div style="padding:3px 8px;background:#e5e7eb;border-bottom:1px solid #9ca3af;font-size:9pt;color:#374151;font-style:italic">${caption}</div>
  <div style="padding:6px 8px">${body}</div>
</div>`;
}

function summaryBlockToHtml(block, primaryColor) {
    const { tableTitle, upload, metrics, rows = [] } = block;
    const computed = computeSummaryTable(rows, metrics);
    const dataRows = computed.map((row, i) =>
        `<tr style="background:${i % 2 === 0 ? '#fff' : '#f9fafb'}">
          <td style="border:1px solid #d1d5db;padding:4px 10px">${row.label}</td>
          <td style="border:1px solid #d1d5db;padding:4px 10px;text-align:right;font-weight:600">${row.value}</td>
        </tr>`
    ).join('');
    return `<div style="margin:8pt 0;border:1px solid #9ca3af;background:#f9fafb">
  <div style="padding:3px 8px;background:#e5e7eb;border-bottom:1px solid #9ca3af;font-size:9pt;color:#374151;font-style:italic">Summary: ${tableTitle} — ${upload?.filename}</div>
  <div style="padding:6px 8px">
    <p style="font-size:11pt;font-weight:bold;margin:0 0 4pt">${tableTitle}</p>
    <table style="border-collapse:collapse;width:100%">
      <thead><tr>
        <th style="border:1px solid #374151;padding:5px 10px;background:${primaryColor};color:#fff;text-align:left;font-weight:600">Description</th>
        <th style="border:1px solid #374151;padding:5px 10px;background:${primaryColor};color:#fff;text-align:right;font-weight:600;width:120px">Value</th>
      </tr></thead>
      <tbody>${dataRows}</tbody>
    </table>
  </div>
</div>`;
}

/**
 * Export all blocks to a Word .doc file and trigger download.
 *
 * @param {string} reportName
 * @param {Array<{ type:'text'|'data'|'summary', html?, ...dataFields }>} blocks
 * @param {object} [branding]  — from brandingStorage.loadBranding()
 */
export function exportBlocksToWord(reportName, blocks, branding = {}) {
    const {
        companyName  = '',
        logoDataUrl  = null,
        primaryColor = '#f97316',
        fontFamily   = 'Calibri',
    } = branding;

    const bodyParts = blocks.map(block => {
        if (block.type === 'text')    return block.html || '';
        if (block.type === 'data')    return dataBlockToHtml(block, primaryColor);
        if (block.type === 'summary') return summaryBlockToHtml(block, primaryColor);
        return '';
    }).filter(Boolean);

    // Build branded document header (logo + company name)
    const brandHeader = (logoDataUrl || companyName) ? `
<div style="margin-bottom:16pt;padding-bottom:8pt;border-bottom:2px solid ${primaryColor}">
  ${logoDataUrl ? `<img src="${logoDataUrl}" style="max-height:55px;max-width:200px;display:block;margin-bottom:4pt">` : ''}
  ${companyName ? `<p style="font-weight:bold;font-size:12pt;margin:0;color:${primaryColor}">${companyName}</p>` : ''}
</div>` : '';

    const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office'
  xmlns:w='urn:schemas-microsoft-com:office:word'
  xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset='utf-8'>
  <title>${reportName || 'Report'}</title>
  <!--[if gte mso 9]>
  <xml><w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
    <w:DoNotOptimizeForBrowser/>
  </w:WordDocument></xml>
  <![endif]-->
  <style>
    @page { margin: 2.54cm; }
    body {
      font-family: "${fontFamily}", "Segoe UI", Arial, sans-serif;
      font-size: 11pt;
      color: #000;
      line-height: 1.6;
    }
    h1 { font-size: 24pt; font-weight: bold; margin: 12pt 0 6pt; color: ${primaryColor}; }
    h2 { font-size: 16pt; font-weight: bold; margin: 10pt 0 4pt; color: ${primaryColor}; }
    h3 { font-size: 13pt; font-weight: bold; margin: 8pt 0 3pt; }
    p  { margin: 0 0 6pt; line-height: 1.6; }
    ul, ol { margin: 4pt 0 4pt 24pt; }
    li { margin: 1pt 0; }
    table { border-collapse: collapse; width: 100%; }
    hr { border: none; border-top: 1px solid #000; margin: 8pt 0; }
  </style>
</head>
<body>
${brandHeader}
${bodyParts.join('\n')}
<p>&nbsp;</p>
<hr style="border:none;border-top:1px solid #ccc;margin-top:24pt">
<p style="font-size:8pt;color:#9ca3af;text-align:right">
  Generated by CellExtract · ${new Date().toLocaleDateString('en-GB', { day:'2-digit', month:'long', year:'numeric' })}
</p>
</body>
</html>`;

    const blob = new Blob(['\uFEFF' + html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(reportName || 'report').replace(/[/\\?%*:|"<>]/g, '-')}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
}
