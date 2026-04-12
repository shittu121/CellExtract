/**
 * deltaWordExport.js
 * Generates and downloads a Word .doc file from a delta comparison result.
 */

function escHtml(v) {
    return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function tableHtml(title, columns, rows, renderRow) {
    if (rows.length === 0) return `<p style="color:#6b7280;font-style:italic">No rows in this category.</p>`;
    const headerCells = columns.map(c =>
        `<th style="border:1px solid #374151;padding:4px 8px;background:#374151;color:#fff;text-align:left;font-size:9pt">${escHtml(c)}</th>`
    ).join('');
    const bodyRows = rows.map((row, i) => renderRow(row, i, columns)).join('');
    return `<table style="border-collapse:collapse;width:100%;margin:4pt 0;font-size:9pt">
  <thead><tr>${headerCells}</tr></thead>
  <tbody>${bodyRows}</tbody>
</table>`;
}

function plainRow(row, i, columns) {
    const bg = i % 2 === 0 ? '#fff' : '#f9fafb';
    const cells = columns.map(c =>
        `<td style="border:1px solid #d1d5db;padding:3px 8px;background:${bg}">${escHtml(row[c])}</td>`
    ).join('');
    return `<tr>${cells}</tr>`;
}

function changedRow(entry, i, columns) {
    const bg = i % 2 === 0 ? '#fff' : '#f9fafb';
    const cells = columns.map(c => {
        const isDiff = entry.diffs.includes(c);
        const before = escHtml(entry.before[c]);
        const after  = escHtml(entry.after[c]);
        const content = isDiff
            ? `<span style="text-decoration:line-through;color:#ef4444">${before}</span> → <span style="background:#fef08a;color:#000;padding:0 2px">${after}</span>`
            : escHtml(entry.after[c]);
        return `<td style="border:1px solid #d1d5db;padding:3px 8px;background:${bg}">${content}</td>`;
    }).join('');
    return `<tr>${cells}</tr>`;
}

/**
 * Export a delta result to a Word .doc file.
 *
 * @param {string}  reportName  — used as filename and title
 * @param {object}  delta       — result from computeDelta()
 * @param {object}  baseUpload  — { filename }
 * @param {object}  compareUpload — { filename }
 * @param {object}  [branding]  — from brandingStorage.loadBranding()
 */
export function exportDeltaToWord(reportName, delta, baseUpload, compareUpload, branding = {}) {
    const {
        added, removed, changed, unchanged,
        keyColumns = [], allColumns = [],
    } = delta;

    const {
        companyName  = '',
        logoDataUrl  = null,
        primaryColor = '#0d9488',
        fontFamily   = 'Calibri',
    } = branding;

    const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });

    const brandHeader = (logoDataUrl || companyName) ? `
<div style="margin-bottom:16pt;padding-bottom:8pt;border-bottom:2px solid ${primaryColor}">
  ${logoDataUrl ? `<img src="${logoDataUrl}" style="max-height:55px;max-width:200px;display:block;margin-bottom:4pt">` : ''}
  ${companyName ? `<p style="font-weight:bold;font-size:12pt;margin:0;color:${primaryColor}">${companyName}</p>` : ''}
</div>` : '';

    const summaryTable = `
<table style="border-collapse:collapse;width:60%;margin:6pt 0;font-size:10pt">
  <tbody>
    <tr><td style="border:1px solid #000;padding:4px 10px;background:#f3f4f6;font-weight:600">Base file</td><td style="border:1px solid #000;padding:4px 10px">${escHtml(baseUpload?.filename)}</td></tr>
    <tr><td style="border:1px solid #000;padding:4px 10px;background:#f3f4f6;font-weight:600">Comparison file</td><td style="border:1px solid #000;padding:4px 10px">${escHtml(compareUpload?.filename)}</td></tr>
    <tr><td style="border:1px solid #000;padding:4px 10px;background:#f3f4f6;font-weight:600">Key column(s)</td><td style="border:1px solid #000;padding:4px 10px">${escHtml(keyColumns.join(', '))}</td></tr>
    <tr><td style="border:1px solid #000;padding:4px 10px;background:#dcfce7;font-weight:600;color:#166534">Rows Added</td><td style="border:1px solid #000;padding:4px 10px;font-weight:bold">${added.length}</td></tr>
    <tr><td style="border:1px solid #000;padding:4px 10px;background:#fee2e2;font-weight:600;color:#991b1b">Rows Removed</td><td style="border:1px solid #000;padding:4px 10px;font-weight:bold">${removed.length}</td></tr>
    <tr><td style="border:1px solid #000;padding:4px 10px;background:#fef9c3;font-weight:600;color:#713f12">Rows Changed</td><td style="border:1px solid #000;padding:4px 10px;font-weight:bold">${changed.length}</td></tr>
    <tr><td style="border:1px solid #000;padding:4px 10px;background:#f3f4f6;font-weight:600">Rows Unchanged</td><td style="border:1px solid #000;padding:4px 10px">${unchanged.length}</td></tr>
  </tbody>
</table>`;

    const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office'
  xmlns:w='urn:schemas-microsoft-com:office:word'
  xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset='utf-8'>
  <title>${escHtml(reportName)}</title>
  <style>
    @page { margin: 2.54cm; }
    body { font-family: "${fontFamily}", Arial, sans-serif; font-size: 11pt; color: #000; line-height: 1.5; }
    h1 { font-size: 20pt; font-weight: bold; margin: 12pt 0 6pt; color: ${primaryColor}; }
    h2 { font-size: 14pt; font-weight: bold; margin: 14pt 0 4pt; color: ${primaryColor}; }
    p  { margin: 0 0 5pt; }
    hr { border: none; border-top: 1px solid #ccc; margin: 10pt 0; }
  </style>
</head>
<body>
${brandHeader}
<h1>${escHtml(reportName || 'Change / Delta Report')}</h1>
<p style="color:#6b7280">Generated: ${dateStr}</p>
<hr>

<h2>Summary</h2>
${summaryTable}

<h2 style="color:#166534">1. Added Rows (${added.length})</h2>
<p>Rows present in the comparison file but not in the base file.</p>
${tableHtml('Added', allColumns, added, plainRow)}

<h2 style="color:#991b1b">2. Removed Rows (${removed.length})</h2>
<p>Rows present in the base file but missing from the comparison file.</p>
${tableHtml('Removed', allColumns, removed, plainRow)}

<h2 style="color:#713f12">3. Changed Rows (${changed.length})</h2>
<p>Rows present in both files but with at least one different cell value. Changed cells are highlighted.</p>
${tableHtml('Changed', allColumns, changed, changedRow)}

<hr>
<p style="font-size:8pt;color:#9ca3af;text-align:right">
  Generated by CellExtract · ${dateStr}
</p>
</body>
</html>`;

    const blob = new Blob(['\uFEFF' + html], { type: 'application/msword;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `${(reportName || 'delta-report').replace(/[/\\?%*:|"<>]/g, '-')}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
}
