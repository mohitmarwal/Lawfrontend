import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";

export default function AllBills() {
  const [bills, setBills] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [visibleColumns, setVisibleColumns] = useState({
    billNo: true,
    billDate: true,
    party: true,
    items: true,
    total: true,
    received: true,
    balance: true,
    action: true,
  });

  useEffect(() => {
    fetchBills();
  }, []);

  const fetchBills = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get("/api/bills");
      setBills(response.data || []);
    } catch (err) {
      console.error("Error connecting to live ledger API:", err);
      // Fallback explicitly maps to 0 invoices baseline on initial launch
      setBills([]);
    } finally {
      setLoading(false);
    }
  };

  const displayRows = bills.filter(b =>
    b.billNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.party?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6 print:bg-white print:p-0">
      {/* Header Context Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 pb-4 dark:border-gray-700">
        <div>
          <span className="text-xs font-semibold text-gray-400 print:hidden">Bill / List</span>
          <h1 className="text-2xl font-black text-gray-900 mt-1 dark:text-gray-100">Bill List</h1>
          <p className="text-xs text-gray-400 mt-0.5">{displayRows.length} invoices on record</p>
        </div>
        <div className="flex items-center gap-2 print:hidden self-start sm:self-center">
          <button className="px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-all dark:text-gray-300 dark:bg-gray-800 dark:border-gray-700 dark:hover:bg-gray-700">
            📋 Manage TnC
          </button>
          <button className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg shadow-xs transition-all">
            ➕ New Bill
          </button>
        </div>
      </div>

      {/* Control Actions & Utility Bar */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden dark:bg-gray-800 dark:border-gray-700">
        <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4 print:hidden dark:border-gray-700">
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={() => window.print()} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">Copy</button>
            <button onClick={() => window.print()} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">Excel</button>
            <button onClick={() => window.print()} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">PDF</button>
            <button onClick={() => window.print()} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">CSV</button>
            <button onClick={() => window.print()} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">Print</button>

            <div className="relative">
              <button onClick={() => setShowColVisibility(!showColVisibility)} className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md hover:bg-gray-100 flex items-center gap-1 dark:text-gray-300 dark:bg-gray-700/50 dark:border-gray-700 dark:hover:bg-gray-700">Column visibility ▾</button>
              {showColVisibility && (
                <div className="absolute left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-40 w-48 space-y-1 text-xs dark:bg-gray-800 dark:border-gray-700">
                  {Object.keys(visibleColumns).map(col => (
                    <label key={col} className="flex items-center space-x-2 p-1 hover:bg-gray-50 rounded cursor-pointer capitalize dark:hover:bg-gray-700 dark:text-gray-300">
                      <input type="checkbox" checked={visibleColumns[col]} onChange={() => setVisibleColumns(p => ({ ...p, [col]: !p[col] }))} className="rounded text-purple-600 h-3.5 w-3.5" />
                      <span>{col.replace(/([A-Z])/g, ' $1')}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
          <input type="text" placeholder="Filter invoices..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-100" />
        </div>

        {/* Data Matrix Element */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px] dark:bg-gray-700/50 dark:border-gray-700 dark:text-gray-400">
                {visibleColumns.billNo && <th className="p-3 w-32">Bill No.</th>}
                {visibleColumns.billDate && <th className="p-3 w-28">Bill Date</th>}
                {visibleColumns.party && <th className="p-3 w-1/4">Party</th>}
                {visibleColumns.items && <th className="p-3">Items</th>}
                {visibleColumns.total && <th className="p-3 w-28 text-right">Total</th>}
                {visibleColumns.received && <th className="p-3 w-28 text-right">Received</th>}
                {visibleColumns.balance && <th className="p-3 w-28 text-right">Balance</th>}
                {visibleColumns.action && <th className="p-3 w-24 text-center print:hidden">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700 dark:divide-gray-700 dark:text-gray-300">
              {loading ? (
                <tr><td colSpan="8" className="p-12 text-center text-gray-400 font-medium animate-pulse">Syncing accounting ledgers...</td></tr>
              ) : displayRows.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-16 text-center text-gray-400 font-medium">
                     <div className="text-2xl mb-1">🧾</div>
                     <span>No bills yet. Create your first invoice.</span>
                  </td>
                </tr>
              ) : (
                displayRows.map((b) => (
                  <tr key={b.id} className="hover:bg-gray-50/50 transition-colors dark:hover:bg-gray-700/50">
                    {visibleColumns.billNo && <td className="p-3 font-mono font-bold text-gray-900 dark:text-gray-100">{b.billNo}</td>}
                    {visibleColumns.billDate && <td className="p-3 text-gray-500 dark:text-gray-400">{b.billDate}</td>}
                    {visibleColumns.party && <td className="p-3 font-semibold text-gray-800 dark:text-gray-100">{b.party}</td>}
                    {visibleColumns.items && <td className="p-3 text-gray-600 truncate max-w-xs dark:text-gray-300">{b.itemsDescription}</td>}
                    {visibleColumns.total && <td className="p-3 font-mono text-right font-bold text-gray-900 dark:text-gray-100">₹{b.totalAmount?.toLocaleString()}</td>}
                    {visibleColumns.received && <td className="p-3 font-mono text-right text-emerald-700 font-medium dark:text-emerald-400">₹{b.receivedAmount?.toLocaleString()}</td>}
                    {visibleColumns.balance && (
                      <td className={`p-3 font-mono text-right font-bold ${b.balanceAmount > 0 ? "text-rose-600 dark:text-rose-400" : "text-gray-400 dark:text-gray-400"}`}>
                        ₹{b.balanceAmount?.toLocaleString()}
                      </td>
                    )}
                    {visibleColumns.action && (
                      <td className="p-3 text-center print:hidden">
                        <button className="text-purple-700 hover:underline font-bold dark:text-purple-400">View / Print</button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}