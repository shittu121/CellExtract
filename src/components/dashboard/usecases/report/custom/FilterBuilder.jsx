import React from 'react';
import { OPERATORS, NO_VALUE_OPS } from './filterLogic';

/**
 * FilterBuilder
 * UI-based filter builder — no code syntax, just dropdowns and inputs.
 *
 * Props:
 *   headers   string[]  — column names for the col picker
 *   filters   Array<{ col, op, val, join }>
 *   onChange  (filters) => void
 */
export default function FilterBuilder({ headers, filters, onChange }) {
    const add = () => onChange([
        ...filters,
        { col: headers[0] || '', op: 'is', val: '', join: 'AND' },
    ]);

    const remove = (i) => onChange(filters.filter((_, idx) => idx !== i));

    const update = (i, patch) => onChange(filters.map((f, idx) => idx === i ? { ...f, ...patch } : f));

    return (
        <div className="space-y-2">
            {filters.length === 0 && (
                <p className="text-xs text-gray-500 italic">No filters — showing all rows.</p>
            )}

            {filters.map((f, i) => (
                <div key={i} className="flex items-center gap-2 flex-wrap">
                    {/* AND / OR toggle (not shown for first row) */}
                    {i > 0 && (
                        <button
                            onClick={() => update(i, { join: f.join === 'AND' ? 'OR' : 'AND' })}
                            className="text-[10px] font-bold px-2 py-1 rounded-full bg-gray-700 text-gray-300 hover:bg-gray-600 border border-gray-600 transition w-9"
                        >
                            {f.join}
                        </button>
                    )}
                    {i === 0 && <span className="text-xs text-gray-500 font-medium w-9">where</span>}

                    {/* Column */}
                    <select
                        value={f.col}
                        onChange={e => update(i, { col: e.target.value })}
                        className="bg-gray-800 border border-gray-600 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-orange-500"
                    >
                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>

                    {/* Operator */}
                    <select
                        value={f.op}
                        onChange={e => update(i, { op: e.target.value, val: '' })}
                        className="bg-gray-800 border border-gray-600 text-white text-xs rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-orange-500"
                    >
                        {OPERATORS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>

                    {/* Value (hidden for is empty / is not empty) */}
                    {!NO_VALUE_OPS.includes(f.op) && (
                        <input
                            type="text"
                            value={f.val}
                            onChange={e => update(i, { val: e.target.value })}
                            placeholder="value"
                            className="bg-gray-800 border border-gray-600 text-white text-xs rounded-lg px-2.5 py-1.5 w-28 focus:outline-none focus:ring-1 focus:ring-orange-500"
                        />
                    )}

                    {/* Remove */}
                    <button
                        onClick={() => remove(i)}
                        className="text-gray-600 hover:text-red-400 transition p-1"
                        title="Remove condition"
                    >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            ))}

            <button
                onClick={add}
                className="flex items-center gap-1.5 text-xs text-orange-400 hover:text-orange-300 transition mt-1"
            >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Add condition
            </button>
        </div>
    );
}
