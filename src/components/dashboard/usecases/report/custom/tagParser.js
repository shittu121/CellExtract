/**
 * tagParser.js
 * Pure functions for parsing and resolving @document.column[filter] tags.
 * No React, no network — works entirely offline.
 *
 * Supported tag syntax:
 *   @docname.column                   → inline list of all values in column
 *   @docname.column[score>=90]        → inline list, filtered
 *   @docname.table[col1,col2]         → data table with specific columns
 *   @docname.table[col1,col2][filter] → filtered data table
 *   @docname.table[all]               → full table (all columns)
 *
 * Filter examples:
 *   score >= 90
 *   grade = "A"
 *   score >= 80 AND status != "Failed"
 *   age > 18 OR category = "Senior"
 */

// Matches: @docname.field[arg1][arg2]
// docname: word chars + hyphens + dots (for extensions like file.xlsx → use "file")
const TAG_RE = /@([\w.\-]+)\.([\w]+)(?:\[([^\]]*)\])?(?:\[([^\]]*)\])?/g;

// ── Tag parsing ────────────────────────────────────────────────────────────────

/**
 * Find all @tags in a text string and return their parsed metadata.
 */
export function findTags(text) {
    const tags = [];
    TAG_RE.lastIndex = 0;
    let m;
    while ((m = TAG_RE.exec(text)) !== null) {
        const [raw, docname, field, arg1, arg2] = m;
        const isTable = field.toLowerCase() === 'table';
        tags.push({
            raw,
            start: m.index,
            end: m.index + raw.length,
            docname,
            isTable,
            column: isTable ? null : field,
            columns: isTable
                ? (arg1 && arg1 !== 'all' ? arg1.split(',').map(s => s.trim()) : null)
                : null,
            filter: isTable ? (arg2 || null) : (arg1 || null),
            isAll: isTable && (!arg1 || arg1 === 'all'),
        });
    }
    return tags;
}

/**
 * Split text into alternating plain-text and tag segments for rendering.
 */
export function segmentText(text) {
    const segments = [];
    TAG_RE.lastIndex = 0;
    let lastIdx = 0;
    let m;
    while ((m = TAG_RE.exec(text)) !== null) {
        if (m.index > lastIdx) {
            segments.push({ type: 'text', content: text.slice(lastIdx, m.index) });
        }
        const [raw, docname, field, arg1, arg2] = m;
        const isTable = field.toLowerCase() === 'table';
        segments.push({
            type: 'tag',
            raw,
            docname,
            isTable,
            column: isTable ? null : field,
            columns: isTable
                ? (arg1 && arg1 !== 'all' ? arg1.split(',').map(s => s.trim()) : null)
                : null,
            filter: isTable ? (arg2 || null) : (arg1 || null),
            isAll: isTable && (!arg1 || arg1 === 'all'),
        });
        lastIdx = m.index + raw.length;
    }
    if (lastIdx < text.length) {
        segments.push({ type: 'text', content: text.slice(lastIdx) });
    }
    return segments;
}

// ── Filter evaluation ──────────────────────────────────────────────────────────

/**
 * Evaluate a filter expression against a row object.
 * Supports: >=, <=, >, <, =, !=, AND, OR
 * Example: "score >= 90 AND grade = 'A'"
 */
function evalFilter(row, filterStr) {
    if (!filterStr) return true;
    try {
        const keys = Object.keys(row);
        const vals = keys.map(k => {
            const v = row[k];
            const n = parseFloat(v);
            return isNaN(n) ? JSON.stringify(String(v ?? '')) : n;
        });

        // Normalise operators to JS equivalents
        const expr = filterStr
            .replace(/\bAND\b/gi, '&&')
            .replace(/\bOR\b/gi, '||')
            // single = to === but don't touch >= <= !=
            .replace(/(?<![<>!])=(?![=>])/g, '===')
            // fix accidental !==
            .replace(/!==(?!=)/g, '!==');

        // eslint-disable-next-line no-new-func
        return Boolean(new Function(...keys, `"use strict"; return !!(${expr});`)(...vals));
    } catch {
        return true; // on syntax error, include the row rather than hiding it
    }
}

// ── Tag resolution ─────────────────────────────────────────────────────────────

/**
 * Resolve a parsed tag to its actual data.
 *
 * @param {object} tag        - output of findTags() / segmentText()
 * @param {object} uploadsData - { [docAlias]: { headers: string[], rows: object[] } }
 * @returns {{ type, values?, headers?, rows?, count, error? }}
 */
export function resolveTag(tag, uploadsData) {
    // Find the document — case-insensitive, with or without extension
    const docKey = Object.keys(uploadsData).find(k =>
        k.toLowerCase() === tag.docname.toLowerCase() ||
        k.toLowerCase().replace(/\.[^.]+$/, '') === tag.docname.toLowerCase()
    );

    if (!docKey) {
        return {
            error: `Document "@${tag.docname}" not found. Make sure it is loaded in your uploads.`,
        };
    }

    const { headers, rows } = uploadsData[docKey];

    // Apply filter
    const filtered = tag.filter
        ? rows.filter(row => evalFilter(row, tag.filter))
        : rows;

    if (!tag.isTable) {
        // Inline: list values from one column
        const col = headers.find(h => h.toLowerCase() === tag.column.toLowerCase()) || tag.column;
        const values = filtered
            .map(r => r[col])
            .filter(v => v != null && String(v).trim() !== '' && String(v).toLowerCase() !== 'none');
        return { type: 'inline', col, values, count: values.length };
    }

    // Table: select specified columns (or all)
    const cols = tag.isAll || !tag.columns
        ? headers
        : tag.columns.map(c => headers.find(h => h.toLowerCase() === c.toLowerCase()) || c);

    const tableRows = filtered.map(r => cols.map(c => r[c] ?? ''));
    return { type: 'table', headers: cols, rows: tableRows, count: tableRows.length };
}
