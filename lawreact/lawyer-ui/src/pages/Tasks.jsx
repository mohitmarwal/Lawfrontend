import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import DataTable from "../components/DataTable";
import Pagination from "../components/Pagination";
import { useAdminAccess } from "../hooks/useAdminAccess";
import { useCurrentUser } from "../hooks/useCurrentUser";

export default function Tasks() {
  const { allowed: isAdminUser } = useAdminAccess();
  const { user: currentUser } = useCurrentUser();
  const isSeniorAssociate = currentUser?.role?.toLowerCase() === "senior_associate";
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [viewMode, setViewMode] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [searchTerm, setSearchTerm] = useState("");
  const [caseSearchTerm, setCaseSearchTerm] = useState("");
  const [showColVisibility, setShowColVisibility] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState({
    caseNumber: true,
    task: true,
    type: true,
    priority: true,
    status: true,
    dueDate: true,
  });

  const emptyFormData = {
    task: "",
    type: "",
    priority: "MEDIUM",
    status: "PENDING",
    dueDate: "",
    comments: "",
    caseDetails: { id: "" },
    assignedTo: { id: "" }
  };

  const [formData, setFormData] = useState(emptyFormData);

  const allColumns = [
    { header: "Case Number", accessor: "caseNumber", key: "caseNumber", render: (row) => row.caseDetails?.caseNumber || "-" },
    { header: "Task Assignment", accessor: "task", key: "task" },
    { header: "Type", accessor: "type", key: "type" },
    {
      header: "Priority",
      accessor: "priority",
      key: "priority",
      render: (row) => (
        <span
          className={`px-2 py-0.5 rounded text-xs font-bold ${
            row.priority === "HIGH"
              ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
              : "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300"
          }`}
        >
          {row.priority}
        </span>
      ),
    },
    { header: "Status", accessor: "status", key: "status" },
    { header: "Due Date", accessor: "dueDate", key: "dueDate" },
  ];

  const columns = [
    ...allColumns.filter((c) => visibleColumns[c.key]),
    {
      header: "Actions",
      accessor: "actions",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <button onClick={() => openViewModal(row)} className="hover:bg-gray-100 dark:hover:bg-gray-700 rounded px-1" title="View">
            👁️
          </button>
          <button onClick={() => openEditModal(row)} className="hover:bg-gray-100 dark:hover:bg-gray-700 rounded px-1" title="Edit">
            ✏️
          </button>
          <button onClick={() => handleDelete(row.id)} className="hover:bg-red-100 rounded px-1" title="Delete">
            🗑️
          </button>
        </div>
      ),
    },
  ];

  useEffect(() => {
    fetchTasks();
    fetchUsers();
    fetchCases();
  }, []);

  // Plain associates can only ever be assigned to themselves (backend
  // enforces this too); lock the field to their own id as soon as it's
  // known. Admins and senior associates get an editable dropdown instead.
  useEffect(() => {
    if (!isAdminUser && !isSeniorAssociate && currentUser?.id) {
      setFormData((prev) => ({ ...prev, assignedTo: { id: currentUser.id } }));
    }
  }, [isAdminUser, isSeniorAssociate, currentUser]);

  // Fetch every task (not just one page) so search/filter operate across
  // the full result set and pagination is client-side below - this also
  // fixes a newly created task not showing up: refetching just the current
  // server page with no explicit sort doesn't guarantee a brand-new row
  // lands on it, but resetting to page 0 over the full fetched set always
  // surfaces it.
  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axiosInstance.get("/api/tasks/paged", { params: { page: 0, size: 2000 } });
      setTasks(response.data?.content || []);
    } catch (err) {
      console.error("Error loading tasks:", err);
      setError("Unable to load tasks.");
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axiosInstance.get("/api/users");
      setUsers(response.data || []);
    } catch (err) {
      console.error("Error loading users:", err);
    }
  };

  const fetchCases = async () => {
    try {
      const response = await axiosInstance.get("/api/cases");
      setCases(response.data || []);
    } catch (err) {
      console.error("Error loading cases:", err);
    }
  };

  const filteredTasks = tasks
    .filter((t) => {
      const term = searchTerm.toLowerCase();
      return (
        t.task?.toLowerCase().includes(term) ||
        t.type?.toLowerCase().includes(term) ||
        t.caseDetails?.caseNumber?.toLowerCase().includes(term)
      );
    })
    // Task.id is a random UUID with no relation to insertion order, so an
    // unsorted fetch can place a brand-new task anywhere in the result set.
    // Sorting by createdAt (newest first) guarantees it shows up at the top.
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const totalElements = filteredTasks.length;
  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const displayRows = filteredTasks.slice(page * pageSize, page * pageSize + pageSize);

  const filteredCases = cases.filter((c) =>
    (c.caseNumber || "").toLowerCase().includes(caseSearchTerm.toLowerCase()) ||
    (c.plaintiff || "").toLowerCase().includes(caseSearchTerm.toLowerCase())
  );

  const todayIso = new Date().toISOString().split("T")[0];

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (viewMode) return;
    try {
      if (editingTaskId) {
        await axiosInstance.put(`/api/tasks/${editingTaskId}`, formData);
      } else {
        await axiosInstance.post("/api/tasks", formData);
        setPage(0);
      }
      closeModal();
      fetchTasks();
    } catch (err) {
      console.error(err);
      alert("Failed to save task.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this task?")) return;

    try {
      await axiosInstance.delete(`/api/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      console.error(err);
      alert("Failed to delete task.");
    }
  };

  const openAddModal = () => {
    setEditingTaskId(null);
    setViewMode(false);
    setFormData(emptyFormData);
    setIsModalOpen(true);
  };

  const populateFormFromRow = (row) => ({
    task: row.task || "",
    type: row.type || "",
    priority: row.priority || "MEDIUM",
    status: row.status || "PENDING",
    dueDate: row.dueDate || "",
    comments: row.comments || "",
    caseDetails: { id: row.caseDetails?.id || "" },
    assignedTo: { id: row.assignedTo?.id || "" },
    // Not shown in the form, but must round-trip unchanged: update() copies
    // whatever assignedBy is submitted, so omitting it would silently wipe
    // the task's original assignedBy.
    assignedBy: row.assignedBy ? { id: row.assignedBy.id } : null
  });

  // GET /api/cases is scoped to "my own cases" for non-admins, so a task's
  // linked case can easily be missing from that list (it belongs to whoever
  // the case itself is assigned to, unrelated to who the task is assigned
  // to). The task row already carries the full case object, so make sure
  // it's in the dropdown's options regardless of that scoping.
  const ensureCaseInList = (caseDetails) => {
    if (!caseDetails?.id) return;
    setCases((prev) => (prev.some((c) => c.id === caseDetails.id) ? prev : [...prev, caseDetails]));
  };

  const openEditModal = (row) => {
    setEditingTaskId(row.id);
    setViewMode(false);
    setFormData(populateFormFromRow(row));
    ensureCaseInList(row.caseDetails);
    setIsModalOpen(true);
  };

  const openViewModal = (row) => {
    setEditingTaskId(row.id);
    setViewMode(true);
    setFormData(populateFormFromRow(row));
    ensureCaseInList(row.caseDetails);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingTaskId(null);
    setViewMode(false);
    setFormData(emptyFormData);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 bg-[#FBFBFC] dark:bg-gray-900 min-h-screen">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Operational Tasks</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Action items aligned with scheduled client court hearings.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg"
        >
          ➕ Add Task
        </button>
      </div>

      {error && <div className="text-xs text-red-600 font-semibold">{error}</div>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          placeholder="Search tasks by name, type, or case number..."
          value={searchTerm}
          onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
          className="w-full max-w-sm px-3 py-2 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 dark:text-gray-100"
        />
        <div className="relative">
          <button
            onClick={() => setShowColVisibility((v) => !v)}
            className="px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Column visibility ▾
          </button>
          {showColVisibility && (
            <div className="absolute right-0 mt-1 z-10 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 space-y-1 w-44">
              {allColumns.map((c) => (
                <label key={c.key} className="flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 px-1 py-0.5">
                  <input
                    type="checkbox"
                    checked={visibleColumns[c.key]}
                    onChange={() => setVisibleColumns((prev) => ({ ...prev, [c.key]: !prev[c.key] }))}
                  />
                  {c.header}
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-gray-400 dark:text-gray-400 text-sm animate-pulse">
          Loading tasks...
        </div>
      ) : (
        <>
          <DataTable columns={columns} data={displayRows} />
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

      {/* Add/Edit Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSaveTask}
            className="bg-white dark:bg-gray-800 p-6 rounded-xl w-96 space-y-4 shadow-2xl"
          >
            <h2 className="font-bold text-lg text-gray-900 dark:text-gray-100">
              {viewMode ? "View Task" : editingTaskId ? "Edit Task" : "Add New Task"}
            </h2>

            <input
              placeholder="Task Assignment"
              value={formData.task}
              disabled={viewMode}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
              onChange={(e) => setFormData({ ...formData, task: e.target.value })}
              required
            />

            <input
              placeholder="Type (e.g. Legal Drafting)"
              value={formData.type}
              disabled={viewMode}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
            />

            <select
              value={formData.priority}
              disabled={viewMode}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
              onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
            >
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            <select
              value={formData.status}
              disabled={viewMode}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>

            <input
              type="date"
              value={formData.dueDate}
              disabled={viewMode}
              min={editingTaskId ? undefined : todayIso}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
            />

            <textarea
              placeholder="Comments"
              value={formData.comments}
              rows={3}
              disabled={viewMode}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
              onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
            />

            {/* Case Dropdown - only admin/senior associate may move a task to a different case */}
            {!viewMode && (isAdminUser || isSeniorAssociate) && (
              <input
                type="text"
                placeholder="Search cases..."
                value={caseSearchTerm}
                onChange={(e) => setCaseSearchTerm(e.target.value)}
                className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none text-sm"
              />
            )}
            <select
              value={formData.caseDetails.id}
              disabled={viewMode || !(isAdminUser || isSeniorAssociate)}
              className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
              onChange={(e) =>
                setFormData({
                  ...formData,
                  caseDetails: { id: e.target.value }
                })
              }
              required
            >
              <option value="">Select Case</option>
              {filteredCases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.caseNumber || c.id} - {c.plaintiff || "No Plaintiff"}
                </option>
              ))}
            </select>

            {/* Assigned User Dropdown */}
            {(isAdminUser || isSeniorAssociate) ? (
              <select
                value={formData.assignedTo.id}
                disabled={viewMode}
                className="w-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400"
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    assignedTo: { id: e.target.value }
                  })
                }
                required
              >
                <option value="">Select Assigned User</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} {user.surname} ({user.email})
                  </option>
                ))}
              </select>
            ) : (
              <select disabled value={formData.assignedTo.id} className="w-full border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 p-2 rounded">
                <option value={formData.assignedTo.id}>
                  {currentUser ? `${currentUser.name} ${currentUser.surname} (${currentUser.email})` : "Loading..."}
                </option>
              </select>
            )}

            <div className="flex gap-2 justify-end pt-2">
              {viewMode ? (
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 border rounded text-gray-700 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  Close
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 border rounded text-gray-700 dark:text-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-purple-700 text-white rounded hover:bg-purple-800"
                  >
                    {editingTaskId ? "Update Task" : "Save Task"}
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}