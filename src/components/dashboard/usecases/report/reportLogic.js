/**
 * reportLogic.js
 *
 * Pure functions for the Generate Report use case.
 * No React, no side-effects — easy to unit-test and reuse.
 */

/**
 * Compute per-column statistics from a list of row objects.
 *
 * @param {object[]} rows
 * @param {string[]} headers
 * @returns {ColumnStat[]}
 */
export function computeColumnStats(rows, headers) {
    if (!rows.length) return headers.map(col => ({
        col, total: 0, filled: 0, blanks: 0, blankPct: 0,
        unique: 0, topValues: [], completeness: 0,
    }));

    return headers.map(col => {
        const values    = rows.map(r => r[col]);
        const nonEmpty  = values.filter(v => v != null && String(v).trim() !== '');
        const blanks    = values.length - nonEmpty.length;
        const blankPct  = Math.round((blanks / values.length) * 100);

        // Frequency map for top values
        const freq = {};
        nonEmpty.forEach(v => {
            const k = String(v).trim();
            freq[k] = (freq[k] || 0) + 1;
        });
        const topValues = Object.entries(freq)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([value, count]) => ({
                value,
                count,
                pct: nonEmpty.length > 0 ? Math.round((count / nonEmpty.length) * 100) : 0,
            }));

        const uniqueSet = new Set(nonEmpty.map(v => String(v).trim().toLowerCase()));

        return {
            col,
            total:        values.length,
            filled:       nonEmpty.length,
            blanks,
            blankPct,
            unique:       uniqueSet.size,
            topValues,
            completeness: 100 - blankPct,
        };
    });
}

/**
 * Compute overall dataset summary.
 *
 * @param {object[]} rows
 * @param {string[]} headers
 * @returns {Summary}
 */
export function computeSummary(rows, headers) {
    if (!rows.length) return {
        totalRows: 0, totalCols: headers.length,
        completeness: 0, filledCells: 0, emptyCells: 0,
    };

    const totalCells  = rows.length * headers.length;
    const filledCells = headers.reduce((sum, col) =>
        sum + rows.filter(r => r[col] != null && String(r[col]).trim() !== '').length, 0
    );

    return {
        totalRows:    rows.length,
        totalCols:    headers.length,
        completeness: Math.round((filledCells / totalCells) * 100),
        filledCells,
        emptyCells:   totalCells - filledCells,
    };
}

/**
 * Detect the likely data type of a column from a sample of values.
 * Returns 'integer' | 'decimal' | 'date' | 'boolean' | 'text'
 *
 * @param {string[]} sampleValues  non-empty string values from the column
 * @returns {string}
 */
export function detectColumnType(sampleValues) {
    if (!sampleValues.length) return 'text';

    const tests = {
        integer: v => /^-?\d+$/.test(v.trim()),
        decimal: v => /^-?\d+[\.,]\d+$/.test(v.trim()),
        date:    v => !isNaN(Date.parse(v)),
        boolean: v => /^(true|false|yes|no|1|0)$/i.test(v.trim()),
    };

    for (const [type, test] of Object.entries(tests)) {
        if (sampleValues.every(test)) return type;
    }
    return 'text';
}

/**
 * Build a full report object from rows and column stats.
 *
 * @param {object[]} rows
 * @param {string[]} headers
 * @param {object}   columnTypes   { col: 'integer' | ... }  (from upload meta)
 * @returns {Report}
 */
export function buildReport(rows, headers, columnTypes = {}) {
    const summary     = computeSummary(rows, headers);
    const columnStats = computeColumnStats(rows, headers);

    // Enrich each column stat with auto-detected type
    const enriched = columnStats.map(stat => {
        const sampleVals = rows
            .map(r => r[stat.col])
            .filter(v => v != null && String(v).trim() !== '')
            .slice(0, 100)
            .map(v => String(v));
        return {
            ...stat,
            detectedType: columnTypes[stat.col] || detectColumnType(sampleVals),
        };
    });

    // Data quality score: penalise columns with >20% blanks
    const qualityIssues = enriched.filter(s => s.blankPct > 20);

    return { summary, columnStats: enriched, qualityIssues };
}
