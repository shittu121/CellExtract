/**
 * exportValidation.js
 * Pre-export checks that run against the report blocks before downloading.
 * Returns { warnings: string[], errors: string[] } — never throws.
 */

// Keywords that suggest a column should contain numeric values
const NUMERIC_KEYWORDS = ['amount', 'qty', 'quantity', 'price', 'cost', 'total', 'revenue',
    'profit', 'loss', 'salary', 'score', 'count', 'rate', 'value', 'sum', 'balance', 'fee'];

// Date format patterns — grouped by format family
const DATE_PATTERNS = [
    { re: /^\d{4}-\d{2}-\d{2}/, family: 'ISO' },          // 2025-01-31
    { re: /^\d{2}\/\d{2}\/\d{4}/, family: 'DD/MM/YYYY' }, // 31/01/2025
    { re: /^\d{2}-\d{2}-\d{4}/, family: 'DD-MM-YYYY' },   // 31-01-2025
    { re: /^\d{1,2}\/\d{1,2}\/\d{2,4}/, family: 'M/D/Y' },// 1/31/25
    { re: /^[A-Za-z]+ \d{1,2},? \d{4}/, family: 'Named' },// Jan 31, 2025
];

function detectDateFamily(val) {
    const s = String(val).trim();
    for (const { re, family } of DATE_PATTERNS) {
        if (re.test(s)) return family;
    }
    return null;
}

function looksNumericColumn(colName) {
    const lower = colName.toLowerCase();
    return NUMERIC_KEYWORDS.some(kw => lower.includes(kw));
}

/**
 * Run pre-export validation against all report blocks.
 *
 * @param {Array} blocks — same blocks array passed to exportBlocksToWord
 * @returns {{ warnings: string[], errors: string[] }}
 */
export function validateBeforeExport(blocks) {
    const warnings = [];
    const errors = [];

    for (const block of blocks) {
        if (block.type !== 'data') continue;

        const { upload, rows = [], headers = [], columns = [], dataType, column } = block;
        const filename = upload?.filename || 'Unknown file';
        const displayCols = dataType === 'values' ? [column] : (columns.length > 0 ? columns : headers);

        // ── Error: data block returned no rows ──────────────────────────────
        if (rows.length === 0) {
            errors.push(`Data block from "${filename}" has 0 rows — the file may be empty or the filter is too restrictive.`);
            continue;
        }

        const sampleSize = Math.min(rows.length, 50);
        const sampleRows = rows.slice(0, sampleSize);

        for (const col of displayCols) {
            const values = sampleRows.map(r => r[col]).filter(v => v != null && String(v).trim() !== '');
            if (values.length === 0) continue;

            // ── Warning: mostly empty column ────────────────────────────────
            const totalNonEmpty = rows.filter(r => r[col] != null && String(r[col]).trim() !== '').length;
            const blankPct = Math.round(((rows.length - totalNonEmpty) / rows.length) * 100);
            if (blankPct > 50) {
                warnings.push(`Column "${col}" in "${filename}" is ${blankPct}% empty.`);
                continue;
            }

            // ── Warning: mixed date formats in date-like column ──────────────
            const colLower = col.toLowerCase();
            const looksLikeDate = colLower.includes('date') || colLower.includes('dob') ||
                colLower.includes('time') || colLower.includes('period');
            if (looksLikeDate) {
                const families = new Set(values.map(detectDateFamily).filter(Boolean));
                if (families.size > 1) {
                    warnings.push(`Column "${col}" in "${filename}" has mixed date formats (${[...families].join(', ')}). Consider standardising before exporting.`);
                }
            }

            // ── Warning: numeric column name but text values present ─────────
            if (looksNumericColumn(col)) {
                const textCount = values.filter(v => isNaN(parseFloat(String(v).replace(/,/g, '')))).length;
                const textPct = (textCount / values.length) * 100;
                if (textPct > 30) {
                    warnings.push(`Column "${col}" in "${filename}" looks numeric but ${Math.round(textPct)}% of values are non-numeric (e.g. "${values.find(v => isNaN(parseFloat(String(v).replace(/,/g, ''))))}").`);
                }
            }
        }
    }

    return { warnings, errors };
}
