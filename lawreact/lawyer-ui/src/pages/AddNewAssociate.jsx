import React, { useState, useEffect } from "react";
import { Navigate } from "react-router-dom";
import axiosInstance from "../api/axios";
import Pagination from "../components/Pagination";
import { NEW_UI } from "../config/ui";

export default function Associates() {
  // New UI consolidates New/List into buttons on the Associates list page.
  if (NEW_UI) {
    return <Navigate to="/associates/list" replace />;
  }

  const [associates, setAssociates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAssociate, setSelectedAssociate] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [visibleColumns, setVisibleColumns] = useState({
    name: true,
    designation: true,
    mobile: true,
    email: true,
    pendingCases: true,
    openTasks: true,
    actions: true,
  });

  const [formData, setFormData] = useState({
    name: "",
    surname: "",
    email: "",
    password: "",
    phone: "",
    role: "associate"
  });

  useEffect(() => {
    fetchAssociates();
  }, [page, pageSize]);

  const fetchAssociates = async () => {
    try {
      setLoading(true);
      const [usersRes, casesRes, tasksRes] = await Promise.all([
        axiosInstance.get("/api/users/paged", { params: { page, size: pageSize } }),
        axiosInstance.get("/api/cases"),
        axiosInstance.get("/api/tasks"),
      ]);

      const allCases = casesRes.data || [];
      const allTasks = tasksRes.data || [];

      const filtered = (usersRes.data?.content || [])
        .filter(u => u.role?.toLowerCase() !== "client")
        .map(u => ({
          ...u,
          pendingCases: allCases.filter(
            (c) => c.assignedUser?.id === u.id && c.status === "Pending"
          ).length,
          openTasks: allTasks.filter(
            (t) => t.assignedTo?.id === u.id && t.status !== "completed"
          ).length,
        }));

      setAssociates(filtered);
      setTotalPages(usersRes.data?.totalPages || 0);
      setTotalElements(usersRes.data?.totalElements || 0);
    } catch (err) {
      console.error("Error loading personnel:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = associates.filter(u =>
    (u.name + " " + u.surname).toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopy = () => {
    const text = filteredData
      .map(u => `${u.name} ${u.surname}\t${u.role}\t${u.phone}\t${u.email}`)
      .join("\n");
    navigator.clipboard.writeText(text);
    alert("Copied successfully.");
  };

  const handleExportFile = (type) => {
    const headers = ["Name", "Role", "Phone", "Email"];
    const rows = filteredData.map(u => [
      `${u.name} ${u.surname}`, u.role, u.phone, u.email
    ]);
    const delimiter = type === "csv" ? "," : "\t";
    const content = [
      headers.join(delimiter),
      ...rows.map(r => r.join(delimiter))
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Associates.${type === "csv" ? "csv" : "xls"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => window.print();

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this associate?")) return;
    try {
      await axiosInstance.delete(`/api/users/${id}`);
      setAssociates(prev => prev.filter(a => a.id !== id));
      alert("Associate deleted successfully.");
    } catch (err) {
      console.error(err);
      alert("Failed to delete associate.");
    }
  };

  const handleSaveAssociate = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post("/api/users", formData);
      setIsModalOpen(false);
      fetchAssociates();
      setFormData({
        name: "",
        surname: "",
        email: "",
        password: "",
        phone: "",
        role: "associate"
      });
    } catch (err) {
      console.error(err);
      alert("Failed to save associate.");
    }
  };

  const openDetails = (associate) => {
    setSelectedAssociate(associate);
  };

  const closeDetails = () => {
    setSelectedAssociate(null);
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center border-b dark:border-gray-700 pb-4">
        <div>
          <span className="text-xs font-semibold text-gray-400 dark:text-gray-400">Dashboard / Associates</span>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mt-1">Associates List</h1>
          <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">Junior advocates and clerks working under the firm.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg"
        >
          ➕ Add New Associate
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button onClick={handleCopy} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">Copy</button>
        <button onClick={() => handleExportFile("xls")} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">Excel</button>
        <button onClick={handlePrint} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">PDF</button>
        <button onClick={() => handleExportFile("csv")} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">CSV</button>
        <button onClick={handlePrint} className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700">Print</button>

        <div className="relative">
          <button
            onClick={() => setShowColVisibility(!showColVisibility)}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1"
          >
            Column visibility ▾
          </button>
          {showColVisibility && (
            <div className="absolute left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50 w-48 space-y-1 text-xs">
              {Object.keys(visibleColumns).map((colKey) => (
                <label key={colKey} className="flex items-center space-x-2 p-1 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer capitalize">
                  <input
                    type="checkbox"
                    checked={visibleColumns[colKey]}
                    onChange={() => setVisibleColumns(prev => ({ ...prev, [colKey]: !prev[colKey] }))}
                    className="rounded text-purple-600 dark:text-purple-400 focus:ring-purple-500 h-3.5 w-3.5"
                  />
                  <span>{colKey.replace(/([A-Z])/g, ' $1')}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 dark:bg-gray-700/50 uppercase font-bold text-gray-500 dark:text-gray-400 border-b dark:border-gray-700">
            <tr>
              {visibleColumns.name && <th className="p-3">Name</th>}
              {visibleColumns.designation && <th className="p-3">Designation</th>}
              {visibleColumns.mobile && <th className="p-3">Mobile</th>}
              {visibleColumns.email && <th className="p-3">Email ID</th>}
              {visibleColumns.pendingCases && <th className="p-3 text-center">Pending Cases</th>}
              {visibleColumns.openTasks && <th className="p-3 text-center">Open Tasks</th>}
              {visibleColumns.actions && <th className="p-3 text-center">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y dark:divide-gray-700">
            {filteredData.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                {visibleColumns.name && (
                  <td className="p-3 font-bold text-gray-900 dark:text-gray-100">{u.name} {u.surname}</td>
                )}
                {visibleColumns.designation && (
                  <td className="p-3 text-purple-700 font-semibold">{u.role}</td>
                )}
                {visibleColumns.mobile && <td className="p-3">{u.phone}</td>}
                {visibleColumns.email && <td className="p-3 font-mono">{u.email}</td>}
                {visibleColumns.pendingCases && <td className="p-3 text-center">{u.pendingCases}</td>}
                {visibleColumns.openTasks && <td className="p-3 text-center">{u.openTasks}</td>}
                {visibleColumns.actions && (
                  <td className="p-3 text-center space-x-2">
                    <button
                      onClick={() => openDetails(u)}
                      className="hover:bg-blue-100 rounded px-2 py-1 text-lg"
                      title="View Details"
                    >
                      👁️
                    </button>
                    <button
                      onClick={() => handleDelete(u.id)}
                      className="hover:bg-red-100 rounded px-2 py-1"
                      title="Delete"
                    >
                      🗑️
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(0); }}
        />
      </div>

      {/* View Details Modal */}
      {selectedAssociate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Associate Details</h2>
              <button onClick={closeDetails} className="text-2xl">✕</button>
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Name</p>
                <p className="text-xl font-semibold dark:text-gray-100">{selectedAssociate.name} {selectedAssociate.surname}</p>
              </div>

              <div>
                <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Designation</p>
                <p className="font-medium text-purple-700 dark:text-purple-400">{selectedAssociate.role}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Email</p>
                  <p className="font-mono dark:text-gray-100">{selectedAssociate.email}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Phone</p>
                  <p className="dark:text-gray-100">{selectedAssociate.phone}</p>
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={closeDetails}
                className="px-6 py-3 bg-gray-800 text-white rounded-xl hover:bg-gray-900"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Associate Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveAssociate} className="bg-white dark:bg-gray-800 p-6 rounded-xl w-96 space-y-4 shadow-2xl">
            <h2 className="font-bold text-lg text-gray-900 dark:text-gray-100">Add New Personnel</h2>
            <input placeholder="Name" value={formData.name} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, name: e.target.value })} />
            <input placeholder="Surname" value={formData.surname} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, surname: e.target.value })} />
            <input type="email" placeholder="Email" value={formData.email} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, email: e.target.value })} />
            <input type="password" placeholder="Password" value={formData.password} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, password: e.target.value })} required minLength={4} autoComplete="new-password" />
            <input placeholder="Phone" value={formData.phone} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, phone: e.target.value })} />
            <select value={formData.role} className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none" onChange={e => setFormData({ ...formData, role: e.target.value })} >
              <option value="associate">Associate</option>
              <option value="senior_associate">Senior Associate</option>
              <option value="admin">Admin</option>
            </select>
            <div className="flex gap-2 justify-end pt-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded text-gray-700 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-purple-700 text-white rounded hover:bg-purple-800">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}