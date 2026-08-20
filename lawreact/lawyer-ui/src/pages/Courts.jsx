import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import DataTable from "../components/DataTable";
import Pagination from "../components/Pagination";

export default function Courts() {
  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingCourt, setEditingCourt] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [searchTerm, setSearchTerm] = useState("");

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    location: "",
    type: "District Court",
  });

  const columns = [
    { header: "Court Name", accessor: "name" },
    { header: "Location", accessor: "location" },
    { header: "Jurisdiction Type", accessor: "type" }
  ];

  useEffect(() => {
    fetchCourts();
  }, []);

  const fetchCourts = async () => {
    try {
      setLoading(true);
      // Courts are a small reference list - fetch everything once so search
      // and alphabetical sort below can work across the whole list, not
      // just whatever the server put on the current page.
      const response = await axiosInstance.get("/api/courts/paged", { params: { page: 0, size: 2000 } });
      setCourts(response.data?.content || []);
    } catch (err) {
      console.error("Using localized judicial records fallback:", err);
      // Fallback matrix to keep UI active without backend connections running
      setCourts([
        { id: 1, name: "Supreme Court of India", location: "New Delhi", type: "Supreme" },
        { id: 2, name: "Bombay High Court", location: "Mumbai", type: "High Court" },
        { id: 3, name: "District & Sessions Court Pune", location: "Pune", type: "District Court" }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const filteredCourts = courts
    .filter((c) =>
      c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.location?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  const totalElements = filteredCourts.length;
  const totalPages = Math.max(1, Math.ceil(filteredCourts.length / pageSize));
  const displayRows = filteredCourts.slice(page * pageSize, page * pageSize + pageSize);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const openAddModal = () => {
    setEditingCourt(null);
    setFormData({ name: "", location: "", type: "District Court" });
    setMessage({ type: "", text: "" });
    setShowModal(true);
  };

  const openEditModal = (court) => {
    setEditingCourt(court);
    setFormData({ name: court.name, location: court.location, type: court.type });
    setMessage({ type: "", text: "" });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCourt) {
        // Update Action
        await axiosInstance.put(`/api/courts/${editingCourt.id}`, formData);
      } else {
        // Create Action
        await axiosInstance.post("/api/courts", formData);
      }
      setShowModal(false);
      fetchCourts();
    } catch (err) {
      setMessage({ type: "error", text: "Failed to persist court record." });
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to completely delete this judicial forum?")) return;
    try {
      await axiosInstance.delete(`/api/courts/${id}`);
      setShowModal(false);
      fetchCourts();
    } catch (err) {
      console.error("Failed to delete court:", err);
    }
  };

  return (
    <div className="p-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen space-y-6">

      {/* Module Hub Header */}
      <div className="border-b border-gray-100 dark:border-gray-700 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-gray-400 dark:text-gray-400">Chambers Registry</span>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100 mt-1">Court Chambers</h1>
          <p className="text-xs text-gray-400 dark:text-gray-400 mt-0.5">Registered judicial forums, branches, and active jurisdictions.</p>
        </div>
        <button
          onClick={openAddModal}
          className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg shadow-xs transition-all self-start sm:self-center"
        >
          + Add New Court
        </button>
      </div>

      {/* Main Database Grid View */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-700">
          <input
            type="text"
            placeholder="Search courts by name or location..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
            className="w-full max-w-sm px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
        </div>
        {loading ? (
          <div className="p-12 text-center text-gray-400 dark:text-gray-400 font-medium animate-pulse text-xs">
            Querying active judicial records from master node...
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={displayRows}
              onAction={(row) => openEditModal(row)}
            />
            <Pagination
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(0); }}
            />
          </>
        )}
      </div>

      {/* Unified Create / Edit Modal Layer */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xl max-w-md w-full overflow-hidden">

            <div className="p-4 bg-gray-50/50 dark:bg-gray-700/50 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xs font-black text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                {editingCourt ? "Modify Court Index" : "Register Judicial Branch"}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 font-bold text-sm">×</button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {message.text && (
                <div className="p-2.5 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800 rounded-lg">
                  {message.text}
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Court Name*</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., District & Sessions Court Pune"
                  className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Location / City*</label>
                <input
                  type="text"
                  name="location"
                  required
                  value={formData.location}
                  onChange={handleInputChange}
                  placeholder="e.g., Shivajinagar, Pune"
                  className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Jurisdiction Type*</label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 text-gray-800 dark:text-gray-100 font-medium"
                >
                  <option value="Supreme">Supreme</option>
                  <option value="High Court">High Court</option>
                  <option value="District Court">District Court</option>
                  <option value="Sessions Court">Sessions Court</option>
                  <option value="Tribunal">Tribunal</option>
                </select>
              </div>

              {/* Action Toolbar */}
              <div className="pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between gap-2">
                {editingCourt ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(editingCourt.id)}
                    className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline bg-rose-50 dark:bg-rose-900/40 dark:text-rose-300 px-2.5 py-1.5 rounded-lg border border-rose-100 dark:border-rose-800"
                  >
                    Delete
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-3 py-2 text-xs font-bold text-gray-500 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg shadow-xs"
                  >
                    {editingCourt ? "Apply Edits" : "Submit"}
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}