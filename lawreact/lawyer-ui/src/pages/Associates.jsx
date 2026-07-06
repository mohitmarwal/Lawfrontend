import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import DataTable from "../components/DataTable";

export default function Associates() {
  const [associates, setAssociates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);

  const allColumns = [
    { header: "Name", accessor: "name", key: "name" },
    { header: "Designation", accessor: "designation", key: "designation" },
    { header: "Contact Email", accessor: "email", key: "email" },
    { header: "Pending Cases", accessor: "pendingCases", key: "pendingCases" },
    { header: "Open Tasks", accessor: "openTasks", key: "openTasks" },
  ];

  const [visibleColumns, setVisibleColumns] = useState({
    name: true,
    designation: true,
    email: true,
    pendingCases: true,
    openTasks: true,
  });

  useEffect(() => {
    fetchAssociates();
  }, []);

  const fetchAssociates = async () => {
    try {
      setLoading(true);
      setError("");

      const [usersRes, casesRes] = await Promise.all([
        axiosInstance.get("/api/users"),
        axiosInstance.get("/api/cases"),
      ]);

      const allCases = casesRes.data || [];

      const filtered = (usersRes.data || [])
        .filter((u) => u.role !== "ROLE_CLIENT")
        .map((u) => {
          const pendingCases = allCases.filter(
            (c) => c.assignedUserId === u.id
          ).length;

          return {
            id: u.id,
            name: `${u.name} ${u.surname}`,
            designation: u.role,
            email: u.email,
            pendingCases,
            openTasks: u.openTasks ?? 0,
          };
        });

      setAssociates(filtered);
    } catch (err) {
      console.error("Error loading personnel:", err);
      setError("Unable to load associates.");
    } finally {
      setLoading(false);
    }
  };

  const filteredData = associates.filter(
    (a) =>
      a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredColumns = allColumns.filter((c) => visibleColumns[c.key]);

  const handleCopy = () => {
    const text = filteredData
      .map((a) => filteredColumns.map((c) => a[c.accessor]).join("\t"))
      .join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied successfully.");
  };

  const handleExportFile = (type) => {
    const headers = filteredColumns.map((c) => c.header);
    const rows = filteredData.map((a) => filteredColumns.map((c) => a[c.accessor]));
    const delimiter = type === "csv" ? "," : "\t";
    const content = [
      headers.join(delimiter),
      ...rows.map((r) => r.join(delimiter)),
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Associates.${type === "csv" ? "csv" : "xls"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 print:p-0">
      {/* Header */}
      <div className="print:hidden">
        <h1 className="text-2xl font-bold text-gray-800">Associates Registry</h1>
        <p className="text-sm text-gray-500">
          Manage case ownership and active internal tasks allocation balances.
        </p>
      </div>

      {error && <div className="text-xs text-red-600 font-semibold">{error}</div>}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md hover:bg-gray-50"
          >
            Copy
          </button>
          <button
            onClick={() => handleExportFile("xls")}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md hover:bg-gray-50"
          >
            Excel
          </button>
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md hover:bg-gray-50"
          >
            PDF
          </button>
          <button
            onClick={() => handleExportFile("csv")}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md hover:bg-gray-50"
          >
            CSV
          </button>
          <button
            onClick={handlePrint}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md hover:bg-gray-50"
          >
            Print
          </button>

          <div className="relative">
            <button
              onClick={() => setShowColVisibility(!showColVisibility)}
              className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-200 rounded-md hover:bg-gray-50 flex items-center gap-1"
            >
              Column visibility ▾
            </button>
            {showColVisibility && (
              <div className="absolute left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-50 w-48 space-y-1 text-xs">
                {allColumns.map((col) => (
                  <label
                    key={col.key}
                    className="flex items-center space-x-2 p-1 hover:bg-gray-50 rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={visibleColumns[col.key]}
                      onChange={() =>
                        setVisibleColumns((prev) => ({
                          ...prev,
                          [col.key]: !prev[col.key],
                        }))
                      }
                      className="rounded text-purple-600 focus:ring-purple-500 h-3.5 w-3.5"
                    />
                    <span>{col.header}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <input
          type="text"
          placeholder="Search associates..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 w-56"
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="p-8 text-center text-gray-400 text-sm animate-pulse">
          Loading associates...
        </div>
      ) : (
        <DataTable columns={filteredColumns} data={filteredData} />
      )}
    </div>
  );
}