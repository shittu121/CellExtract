/**
 * validationLogic.js
 *
 * Pure functions for the Data Validation use case.
 * No React, no side-effects — easy to unit-test and reuse.
 */

/**
 * Build a composite key string from the unique columns of a row.
 * Keys are case-insensitive and trimmed.
 *
 * @param {object} row
 * @param {string[]} uniqueCols
 * @returns {string}
 */
/**
 * Normalise a single cell value for key comparison.
 * Strips trailing `.0` from integer-like floats (e.g. "12345.0" → "12345")
 * so that data imported from Excel (which stores ints as floats) matches
 * what a user would type in the Quick Lookup form.
 */
function _normalizeVal(val) {
    const s = String(val ?? '').trim().toLowerCase();
    // "123.0", "123.00", "-7.0" → "123", "123", "-7"
    return s.replace(/^(-?\d+)\.0+$/, '$1');
}

export function buildKey(row, uniqueCols) {
    return uniqueCols
        .map(col => _normalizeVal(row[col]))
        .join('\x00'); // null-byte separator — unlikely to appear in real data
}

/**
 * Returns true if every unique-column value in the row is blank/empty.
 * Such rows are skipped from duplicate detection.
 */
function _isBlankRow(row, uniqueCols) {
    return uniqueCols.every(col => {
        const v = row[col];
        return v == null || String(v).trim() === '' || String(v).trim().toLowerCase() === 'none' || String(v).trim().toLowerCase() === 'nan';
    });
}

/**
 * Render an error message template, substituting {col} placeholders with row values.
 *
 * @param {string} template
 * @param {object} row
 * @param {string[]} uniqueCols
 * @param {number} originalRowNum  1-based row number of the original record
 * @returns {string}
 */
export function renderErrorMessage(template, row, uniqueCols, originalRowNum) {
    let msg = template;
    // Replace every {ColumnName} with the actual value from this row
    uniqueCols.forEach(col => {
        msg = msg.replace(new RegExp(`\\{${col}\\}`, 'gi'), String(row[col] ?? ''));
    });
    // Append conflict location hint
    msg += `  (First seen at row ${originalRowNum})`;
    return msg;
}

/**
 * Run the full validation pass over all rows.
 *
 * Status values
 * ─────────────
 *   'ok'        – key is unique across the whole dataset
 *   'original'  – first occurrence of a key that appears more than once
 *   'duplicate' – later occurrence; conflicts with the original
 *
 * Each returned row gains:
 *   _rowNum      {number}  1-based absolute row number
 *   _status      {string}  'ok' | 'original' | 'duplicate'
 *   _key         {string}  composite key string
 *   _message     {string|null}  human-readable validation message
 *   _conflictRow {number|null}  row number of the first-seen original (duplicates only)
 *
 * @param {object[]} rows
 * @param {string[]} uniqueCols
 * @param {string}   errorMessageTemplate
 * @returns {object[]}
 */
export function runValidation(rows, uniqueCols, errorMessageTemplate) {
    // ── Pass 1: count occurrences & record first-seen row number ──────────────
    const keyCounts = new Map();   // key → total occurrence count
    const keyFirstRow = new Map(); // key → 1-based row number of first occurrence

    rows.forEach((row, idx) => {
        if (_isBlankRow(row, uniqueCols)) return; // skip empty rows
        const key = buildKey(row, uniqueCols);
        if (!keyCounts.has(key)) {
            keyCounts.set(key, 0);
            keyFirstRow.set(key, idx + 1);
        }
        keyCounts.set(key, keyCounts.get(key) + 1);
    });

    // ── Pass 2: label every row ────────────────────────────────────────────────
    const keyOccurrence = new Map(); // tracks how many times we've seen this key so far

    return rows.map((row, idx) => {
        // Blank rows are always 'ok' — never treated as duplicates
        if (_isBlankRow(row, uniqueCols)) {
            return { ...row, _rowNum: idx + 1, _status: 'ok', _key: '', _message: null, _conflictRow: null };
        }

        const key = buildKey(row, uniqueCols);
        const count = keyCounts.get(key);
        const occ = (keyOccurrence.get(key) ?? 0) + 1;
        keyOccurrence.set(key, occ);

        const rowNum = idx + 1;

        if (count === 1) {
            return { ...row, _rowNum: rowNum, _status: 'ok', _key: key, _message: null, _conflictRow: null };
        }

        if (occ === 1) {
            // First occurrence of a non-unique key
            return {
                ...row,
                _rowNum: rowNum,
                _status: 'original',
                _key: key,
                _message: `This record has ${count - 1} duplicate${count - 1 > 1 ? 's' : ''} below it.`,
                _conflictRow: null,
            };
        }

        // Later occurrence — this is the duplicate
        const originalRow = keyFirstRow.get(key);
        return {
            ...row,
            _rowNum: rowNum,
            _status: 'duplicate',
            _key: key,
            _message: renderErrorMessage(errorMessageTemplate, row, uniqueCols, originalRow),
            _conflictRow: originalRow,
        };
    });
}

/**
 * Lookup a specific combination of unique-column values in the validated dataset.
 *
 * @param {object[]} validatedRows  output of runValidation()
 * @param {object}   searchValues   { colName: value, ... }  (only uniqueCols keys matter)
 * @param {string[]} uniqueCols
 * @returns {{ matches: object[], hasIssue: boolean }}
 */
export function lookupKey(validatedRows, searchValues, uniqueCols) {
    const searchKey = buildKey(searchValues, uniqueCols);
    const matches = validatedRows.filter(r => r._key === searchKey);
    const hasIssue = matches.some(r => r._status === 'duplicate' || r._status === 'original');
    return { matches, hasIssue };
}

/**
 * Compute summary statistics from validated rows.
 *
 * @param {object[]} validatedRows
 * @returns {{ total, ok, original, duplicate, issueCount }}
 */
export function getStats(validatedRows) {
    const ok = validatedRows.filter(r => r._status === 'ok').length;
    const original = validatedRows.filter(r => r._status === 'original').length;
    const duplicate = validatedRows.filter(r => r._status === 'duplicate').length;
    return {
        total: validatedRows.length,
        ok,
        original,
        duplicate,
        issueCount: original + duplicate,
    };
}
