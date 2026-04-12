/**
 * Format a raw cell value according to the column's configured data type.
 * Returns null for empty/null values, a formatted string otherwise.
 *
 * @param {*}      value  Raw value from the dataset
 * @param {string} type   'text' | 'integer' | 'decimal' | 'date'
 * @returns {string|null}
 */
export function formatCellValue(value, type) {
    if (value == null || value === '' || value === 'None' || value === 'nan') return null;
    const str = String(value);
    switch (type) {
        case 'integer': {
            const n = parseFloat(str);
            return isNaN(n) ? str : String(Math.trunc(n));
        }
        case 'decimal': {
            const n = parseFloat(str);
            return isNaN(n) ? str : String(n);
        }
        case 'date': {
            const d = new Date(str);
            return isNaN(d.getTime()) ? str : d.toLocaleDateString();
        }
        default:
            return str;
    }
}
