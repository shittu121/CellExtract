/**
 * filterLogic.js
 * UI-driven filter evaluation — no code syntax required from users.
 * Users pick column + operator + value through dropdowns.
 */

export const OPERATORS = [
    { value: 'is',                  label: 'is' },
    { value: 'is not',              label: 'is not' },
    { value: 'contains',            label: 'contains' },
    { value: 'does not contain',    label: 'does not contain' },
    { value: 'greater than',        label: 'greater than' },
    { value: 'less than',           label: 'less than' },
    { value: 'greater than or equal', label: 'greater than or equal to' },
    { value: 'less than or equal',  label: 'less than or equal to' },
    { value: 'is empty',            label: 'is empty' },
    { value: 'is not empty',        label: 'is not empty' },
];

export const NO_VALUE_OPS = ['is empty', 'is not empty'];

/**
 * Apply an array of UI filter conditions to a list of rows.
 *
 * @param {object[]} rows
 * @param {Array<{ col, op, val, join: 'AND'|'OR' }>} filters
 * @returns {object[]}
 */
export function applyFilters(rows, filters) {
    if (!filters || filters.length === 0) return rows;

    return rows.filter(row => {
        let result = true;

        filters.forEach((f, i) => {
            const raw = String(row[f.col] ?? '').trim();
            const rowLow = raw.toLowerCase();
            const valLow = String(f.val ?? '').trim().toLowerCase();
            const numRow = parseFloat(raw);
            const numVal = parseFloat(f.val ?? '');

            let matches;
            switch (f.op) {
                case 'is':                    matches = rowLow === valLow; break;
                case 'is not':                matches = rowLow !== valLow; break;
                case 'contains':              matches = rowLow.includes(valLow); break;
                case 'does not contain':      matches = !rowLow.includes(valLow); break;
                case 'greater than':          matches = !isNaN(numRow) && !isNaN(numVal) && numRow > numVal; break;
                case 'less than':             matches = !isNaN(numRow) && !isNaN(numVal) && numRow < numVal; break;
                case 'greater than or equal': matches = !isNaN(numRow) && !isNaN(numVal) && numRow >= numVal; break;
                case 'less than or equal':    matches = !isNaN(numRow) && !isNaN(numVal) && numRow <= numVal; break;
                case 'is empty':              matches = !raw; break;
                case 'is not empty':          matches = !!raw; break;
                default:                      matches = true;
            }

            if (i === 0) result = matches;
            else if (f.join === 'OR') result = result || matches;
            else result = result && matches;
        });

        return result;
    });
}

/**
 * Build a human-readable description of the active filters.
 * e.g. "where Score is greater than 90 AND Grade is A"
 */
export function describeFilters(filters) {
    if (!filters || filters.length === 0) return '';
    return 'where ' + filters.map((f, i) => {
        const prefix = i === 0 ? '' : ` ${f.join} `;
        const val = NO_VALUE_OPS.includes(f.op) ? '' : ` "${f.val}"`;
        return `${prefix}${f.col} ${f.op}${val}`;
    }).join('');
}
