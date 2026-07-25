import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import DataTable from "../components/DataTable";
import Pagination from "../components/Pagination";
import { useAdminAccess } from "../hooks/useAdminAccess";
import { useCurrentUser } from "../hooks/useCurrentUser";

export default function Tasks() {
  const { allowed: isAdminUser } = useAdminAccess();
  const { user: currentUser } = useCurrentUser();
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [formData, setFormData] = useState({
    task: "",
    type: "",
    priority: "MEDIUM",
    status: "PENDING",
    dueDate: "",
    caseDetails: { id: "" },
    assignedTo: { id: "" }
  });

  const columns = [
    { header: "Case Number", accessor: "caseNumber", render: (row) => row.caseDetails?.caseNumber || "-" },
    { header: "Task Assignment", accessor: "task" },
    { header: "Type", accessor: "type" },
    {
      header: "Priority",
      accessor: "priority",
      render: (row) => (
        <span
          className={`px-2 py-0.5 rounded text-xs font-bold ${
            row.priority === "HIGH"
              ? "bg-red-100 text-red-700"
              : "bg-gray-100 text-gray-700"
          }`}
        >
          {row.priority}
        </span>
      ),
    },
    { header: "Status", accessor: "status" },
    { header: "Due Date", accessor: "dueDate" },
    {
      header: "Actions",
      accessor: "actions",
      render: (row) => (
        <button
          onClick={() => handleDelete(row.id)}
          className="hover:bg-red-100 rounded px-1"
          title="Delete"
        >
          🗑️
        </button>
      ),
    },
  ];

  useEffect(() => {
    fetchTasks();
    fetchUsers();
    fetchCases();
  }, [page, pageSize]);

  // Non-admins can only ever be assigned to themselves (backend enforces
  // this too); lock the field to their own id as soon as it's known.
  useEffect(() => {
    if (!isAdminUser && currentUser?.id) {
      setFormData((prev) => ({ ...prev, assignedTo: { id: currentUser.id } }));
    }
  }, [isAdminUser, currentUser]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axiosInstance.get("/api/tasks/paged", { params: { page, size: pageSize } });
      setTasks(response.data?.content || []);
      setTotalPages(response.data?.totalPages || 0);
      setTotalElements(response.data?.totalElements || 0);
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

  const handleSaveTask = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post("/api/tasks", formData);
      setIsModalOpen(false);
      setFormData({
        task: "",
        type: "",
        priority: "MEDIUM",
        status: "PENDING",
        dueDate: "",
        caseDetails: { id: "" },
        assignedTo: { id: "" }
      });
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

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Operational Tasks</h1>
          <p className="text-sm text-gray-500">
            Action items aligned with scheduled client court hearings.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 text-xs font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg"
        >
          ➕ Add Task
        </button>
      </div>

      {error && <div className="text-xs text-red-600 font-semibold">{error}</div>}

      {loading ? (
        <div className="p-8 text-center text-gray-400 text-sm animate-pulse">
          Loading tasks...
        </div>
      ) : (
        <>
          <DataTable columns={columns} data={tasks} />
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

      {/* Add Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleSaveTask}
            className="bg-white p-6 rounded-xl w-96 space-y-4 shadow-2xl"
          >
            <h2 className="font-bold text-lg text-gray-900">Add New Task</h2>

            <input
              placeholder="Task Assignment"
              value={formData.task}
              className="w-full border border-gray-300 bg-white text-gray-900 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none"
              onChange={(e) => setFormData({ ...formData, task: e.target.value })}
              required
            />

            <input
              placeholder="Type (e.g. Legal Drafting)"
              value={formData.type}
              className="w-full border border-gray-300 bg-white text-gray-900 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none"
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
            />

            <select
              value={formData.priority}
              className="w-full border border-gray-300 bg-white text-gray-900 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none"
              onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
            >
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            <select
              value={formData.status}
              className="w-full border border-gray-300 bg-white text-gray-900 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none"
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>

            <input
              type="date"
              value={formData.dueDate}
              className="w-full border border-gray-300 bg-white text-gray-900 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none"
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
            />

            {/* Case Dropdown */}
            <select
              value={formData.caseDetails.id}
              className="w-full border border-gray-300 bg-white text-gray-900 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none"
              onChange={(e) =>
                setFormData({
                  ...formData,
                  caseDetails: { id: e.target.value }
                })
              }
              required
            >
              <option value="">Select Case</option>
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.caseNumber || c.id} - {c.plaintiff || "No Plaintiff"}
                </option>
              ))}
            </select>

            {/* Assigned User Dropdown */}
            {isAdminUser ? (
              <select
                value={formData.assignedTo.id}
                className="w-full border border-gray-300 bg-white text-gray-900 p-2 rounded focus:ring-2 focus:ring-purple-500 outline-none"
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
              <select disabled value={formData.assignedTo.id} className="w-full border border-gray-300 bg-gray-100 text-gray-500 p-2 rounded">
                <option value={formData.assignedTo.id}>
                  {currentUser ? `${currentUser.name} ${currentUser.surname} (${currentUser.email})` : "Loading..."}
                </option>
              </select>
            )}

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 border rounded text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-purple-700 text-white rounded hover:bg-purple-800"
              >
                Save Task
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}