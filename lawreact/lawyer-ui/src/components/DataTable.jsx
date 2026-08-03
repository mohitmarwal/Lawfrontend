import React from "react";

export default function DataTable({ columns, data, onAction, onRowClick }) {
  return (
    <div className="overflow-x-auto bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
            {columns.map((col, idx) => (
              <th key={idx} className="px-6 py-3.5">{col.header}</th>
            ))}
            {onAction && <th className="px-6 py-3.5 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-700 text-sm text-gray-700 dark:text-gray-300">
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length + (onAction ? 1 : 0)} className="text-center py-10 text-gray-400 dark:text-gray-400">
                No database entities matches found.
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr
                key={rowIdx}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`hover:bg-gray-50/70 dark:hover:bg-gray-700/50 transition-colors${onRowClick ? " cursor-pointer" : ""}`}
              >
                {columns.map((col, colIdx) => (
                  <td key={colIdx} className="px-6 py-3.5">
                    {col.render ? col.render(row) : row[col.accessor]}
                  </td>
                ))}
                {onAction && (
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => onAction(row)}
                      className="text-xs text-purple-600 dark:text-purple-400 hover:text-purple-900 dark:hover:text-purple-300 font-semibold"
                    >
                      Manage
                    </button>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
