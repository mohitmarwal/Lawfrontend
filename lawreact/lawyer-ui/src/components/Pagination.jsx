import React from "react";

const PAGE_SIZE_OPTIONS = [10, 20];

export default function Pagination({
  page,          // 0-indexed current page
  totalPages,
  totalElements,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) {
  if (totalPages <= 0) return null;

  const from = totalElements === 0 ? 0 : page * pageSize + 1;
  const to = Math.min((page + 1) * pageSize, totalElements);

  const pageNumbers = () => {
    const nums = [];
    const start = Math.max(0, Math.min(page - 2, totalPages - 5));
    const end = Math.min(totalPages, start + 5);
    for (let i = Math.max(0, start); i < end; i++) nums.push(i);
    return nums;
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-gray-100 dark:border-gray-700 print:hidden">
      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
        <span>
          Showing <span className="font-semibold text-gray-700 dark:text-gray-300">{from}</span>–
          <span className="font-semibold text-gray-700 dark:text-gray-300">{to}</span> of{" "}
          <span className="font-semibold text-gray-700 dark:text-gray-300">{totalElements}</span>
        </span>
        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          className="ml-2 px-2 py-1 text-xs border border-gray-200 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
        >
          {PAGE_SIZE_OPTIONS.map((n) => (
            <option key={n} value={n}>{n} / page</option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(0)}
          disabled={page === 0}
          className="px-2 py-1 text-xs font-medium border border-gray-200 dark:border-gray-700 rounded-md disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-gray-300"
        >
          « First
        </button>
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 0}
          className="px-2 py-1 text-xs font-medium border border-gray-200 dark:border-gray-700 rounded-md disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-gray-300"
        >
          ‹ Prev
        </button>
        {pageNumbers().map((n) => (
          <button
            key={n}
            onClick={() => onPageChange(n)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
              n === page
                ? "bg-purple-700 text-white border-purple-700"
                : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
            }`}
          >
            {n + 1}
          </button>
        ))}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages - 1}
          className="px-2 py-1 text-xs font-medium border border-gray-200 dark:border-gray-700 rounded-md disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-gray-300"
        >
          Next ›
        </button>
        <button
          onClick={() => onPageChange(totalPages - 1)}
          disabled={page >= totalPages - 1}
          className="px-2 py-1 text-xs font-medium border border-gray-200 dark:border-gray-700 rounded-md disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-gray-300"
        >
          Last »
        </button>
      </div>
    </div>
  );
}
