import React from "react";

export default function DataTable({ columns, data, onAction, onRowClick }) {
  return (
    <div className="overflow-x-auto bg-white border border-gray-200 rounded-xl shadow-sm">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600 uppercase tracking-wider">
            {columns.map((col, idx) => (
              <th key={idx} className="px-6 py-3.5">{col.header}</th>
            ))}
            {onAction && <th className="px-6 py-3.5 text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 text-sm text-gray-700">
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length + (onAction ? 1 : 0)} className="text-center py-10 text-gray-400">
                No database entities matches found.
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr
                key={rowIdx}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`hover:bg-gray-50/70 transition-colors${onRowClick ? " cursor-pointer" : ""}`}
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
                      className="text-xs text-purple-600 hover:text-purple-900 font-semibold"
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