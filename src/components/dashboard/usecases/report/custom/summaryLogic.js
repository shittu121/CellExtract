/**
 * summaryLogic.js
 * Pure functions for computing summary table metrics from row data.
 * No React, no network — works 100% offline.
 */

export const METRIC_TYPES = [
    { value: 'count_all',       label: 'Total rows (count)',          needsCol: false, needsFilter: false },
    { value: 'count_where',     label: 'Count where condition',       needsCol: true,  needsFilter: true  },
    { value: 'percent_where',   label: 'Percentage where condition',  needsCol: true,  needsFilter: true  },
    { value: 'sum',             label: 'Sum of column',               needsCol: true,  needsFilter: false },
    { value: 'average',         label: 'Average of column',           needsCol: true,  needsFilter: false },
    { value: 'median',          label: 'Median of column',            needsCol: true,  needsFilter: false },
    { value: 'min',             label: 'Minimum value',               needsCol: true,  needsFilter: false },
    { value: 'max',             label: 'Maximum value',               needsCol: true,  needsFilter: false },
    { value: 'unique_count',    label: 'Count of unique values',      needsCol: true,  needsFilter: false },
    { value: 'blank_count',     label: 'Count of blank cells',        needsCol: true,  needsFilter: false },
    { value: 'blank_percent',   label: 'Percentage blank',            needsCol: true,  needsFilter: false },
    { value: 'filled_count',    label: 'Count of filled cells',       needsCol: true,  needsFilter: false },
    { value: 'filled_percent',  label: 'Percentage filled',           needsCol: true,  needsFilter: false },
];

export const FILTER_OPERATORS = [
    { value: '=',            label: 'equals' },
    { value: '!=',           label: 'does not equal' },
    { value: '>',            label: 'is greater than' },
    { value: '>=',           label: 'is greater than or equal to' },
    { value: '<',            label: 'is less than' },
    { value: '<=',           label: 'is less than or equal to' },
    { value: 'contains',     label: 'contains' },
    { value: 'not_contains', label: 'does not contain' },
    { value: 'is_empty',     label: 'is empty' },
    { value: 'is_not_empty', label: 'is not empty' },
];

function rowMatches(row, col, op, val) {
    const raw  = String(row[col] ?? '').trim();
    const low  = raw.toLowerCase();
    const vLow = String(val ?? '').trim().toLowerCase();
    const nRow = parseFloat(raw);
    const nVal = parseFloat(val ?? '');
    switch (op) {
        case '=':            return low === vLow;
        case '!=':           return low !== vLow;
        case '>':            return !isNaN(nRow) && !isNaN(nVal) && nRow > nVal;
        case '>=':           return !isNaN(nRow) && !isNaN(nVal) && nRow >= nVal;
        case '<':            return !isNaN(nRow) && !isNaN(nVal) && nRow < nVal;
        case '<=':           return !isNaN(nRow) && !isNaN(nVal) && nRow <= nVal;
        case 'contains':     return low.includes(vLow);
        case 'not_contains': return !low.includes(vLow);
        case 'is_empty':     return !raw;
        case 'is_not_empty': return !!raw;
        default:             return true;
    }
}

function median(nums) {
    if (!nums.length) return null;
    const sorted = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0
        ? sorted[mid]
        : (sorted[mid - 1] + sorted[mid]) / 2;
}

function fmt(n) {
    if (typeof n !== 'number') return n;
    return Number.isInteger(n) ? n : parseFloat(n.toFixed(2));
}

/**
 * Compute a single metric against a row array.
 * @param {object[]} rows
 * @param {{ type, col, op, val }} metric
 * @returns {string|number}
 */
export function computeMetric(rows, metric) {
    const { type, col, op, val } = metric;
    const total = rows.length;
    if (total === 0) return 0;

    const numVals = () => rows.map(r => parseFloat(r[col])).filter(n => !isNaN(n));

    switch (type) {
        case 'count_all':      return total;
        case 'count_where':    return rows.filter(r => rowMatches(r, col, op, val)).length;
        case 'percent_where': {
            const c = rows.filter(r => rowMatches(r, col, op, val)).length;
            return `${((c / total) * 100).toFixed(1)}%`;
        }
        case 'sum': {
            const s = numVals().reduce((a, b) => a + b, 0);
            return fmt(s);
        }
        case 'average': {
            const ns = numVals();
            return ns.length ? fmt(ns.reduce((a, b) => a + b, 0) / ns.length) : 'N/A';
        }
        case 'median': {
            const m = median(numVals());
            return m !== null ? fmt(m) : 'N/A';
        }
        case 'min': {
            const ns = numVals();
            return ns.length ? fmt(Math.min(...ns)) : 'N/A';
        }
        case 'max': {
            const ns = numVals();
            return ns.length ? fmt(Math.max(...ns)) : 'N/A';
        }
        case 'unique_count': {
            return new Set(rows.map(r => String(r[col] ?? '').trim()).filter(Boolean)).size;
        }
        case 'blank_count':
            return rows.filter(r => !r[col] || String(r[col]).trim() === '').length;
        case 'blank_percent': {
            const b = rows.filter(r => !r[col] || String(r[col]).trim() === '').length;
            return `${((b / total) * 100).toFixed(1)}%`;
        }
        case 'filled_count':
            return rows.filter(r => r[col] && String(r[col]).trim() !== '').length;
        case 'filled_percent': {
            const f = rows.filter(r => r[col] && String(r[col]).trim() !== '').length;
            return `${((f / total) * 100).toFixed(1)}%`;
        }
        default: return '—';
    }
}

/**
 * Compute all metric rows and return a ready-to-render array.
 * @param {object[]} rows
 * @param {Array<{ label, type, col, op, val }>} metrics
 * @returns {Array<{ label, value }>}
 */
export function computeSummaryTable(rows, metrics) {
    return metrics.map(m => ({
        label: m.label,
        value: computeMetric(rows, m),
    }));
}

/**
 * Build a plain description string for a metric (used in the block header).
 */
export function describeMetric(m) {
    const t = METRIC_TYPES.find(x => x.value === m.type);
    const op = FILTER_OPERATORS.find(x => x.value === m.op);
    if (!t) return m.label;
    let s = t.label;
    if (t.needsCol && m.col) s += ` · ${m.col}`;
    if (t.needsFilter && m.op) s += ` ${op?.label ?? m.op} "${m.val}"`;
    return s;
}
