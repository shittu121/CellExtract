/**
 * deltaLogic.js
 * Pure functions for computing row-level diffs between two datasets.
 * No React, no side effects.
 */

/**
 * Normalise a cell value to a comparable string.
 * Trims whitespace, lowercases, converts null/undefined to ''.
 */
function normalise(v) {
    if (v == null) return '';
    return String(v).trim().toLowerCase();
}

/**
 * Build a string key for a row using one or more key columns.
 */
function buildKey(row, keyColumns) {
    return keyColumns.map(col => normalise(row[col])).join('|||');
}

/**
 * Compute the delta between a base dataset and a comparison dataset.
 *
 * @param {object[]} baseRows    — rows from the "old" / reference upload
 * @param {object[]} compareRows — rows from the "new" / current upload
 * @param {string[]} keyColumns  — one or more column names used as the unique key
 *
 * @returns {{
 *   added:     object[],                          rows in compare, not in base
 *   removed:   object[],                          rows in base, not in compare
 *   changed:   { key, before, after, diffs }[],   rows present in both but with changes
 *   unchanged: object[],                          identical rows
 *   keyColumns: string[],
 *   allColumns: string[],
 * }}
 */
export function computeDelta(baseRows, compareRows, keyColumns) {
    // Build lookup maps  key → row
    const baseMap    = new Map();
    const compareMap = new Map();

    for (const row of baseRows) {
        const k = buildKey(row, keyColumns);
        if (k.replace(/\|\|\|/g, '').trim()) baseMap.set(k, row);
    }
    for (const row of compareRows) {
        const k = buildKey(row, keyColumns);
        if (k.replace(/\|\|\|/g, '').trim()) compareMap.set(k, row);
    }

    // Derive full column union
    const colSet = new Set([
        ...Object.keys(baseRows[0] || {}),
        ...Object.keys(compareRows[0] || {}),
    ]);
    const allColumns = [...colSet];

    const added     = [];
    const removed   = [];
    const changed   = [];
    const unchanged = [];

    // Rows in compare
    for (const [key, compareRow] of compareMap) {
        if (!baseMap.has(key)) {
            added.push(compareRow);
        } else {
            const baseRow = baseMap.get(key);
            const diffs = allColumns.filter(
                col => normalise(baseRow[col]) !== normalise(compareRow[col])
            );
            if (diffs.length > 0) {
                changed.push({ key, before: baseRow, after: compareRow, diffs });
            } else {
                unchanged.push(compareRow);
            }
        }
    }

    // Rows in base but not in compare
    for (const [key, baseRow] of baseMap) {
        if (!compareMap.has(key)) {
            removed.push(baseRow);
        }
    }

    return { added, removed, changed, unchanged, keyColumns, allColumns };
}

/**
 * Produce a short human-readable summary string for a delta result.
 */
export function describeDelta({ added, removed, changed, unchanged }) {
    const parts = [];
    if (added.length)     parts.push(`${added.length} added`);
    if (removed.length)   parts.push(`${removed.length} removed`);
    if (changed.length)   parts.push(`${changed.length} changed`);
    if (unchanged.length) parts.push(`${unchanged.length} unchanged`);
    return parts.length ? parts.join(' · ') : 'No differences found';
}
