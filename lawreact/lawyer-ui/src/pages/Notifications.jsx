import React, { useState, useEffect } from "react";
import axiosInstance from "../api/axios";
import DataTable from "../components/DataTable";

const formatDateTime = (value) => {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
};

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const columns = [
    { header: "Ref No", accessor: "referenceNo" },
    { header: "Channel", accessor: "channel" },
    { header: "Message Payload", accessor: "message" },
    {
      header: "Dispatched Timestamp",
      accessor: "sentAt",
      render: (row) => formatDateTime(row.sentAt),
    },
    { header: "Delivery Status", accessor: "status" },
  ];

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axiosInstance.get("/api/notifications");
      setNotifications(response.data || []);
    } catch (err) {
      console.error("Error loading notifications:", err);
      setError("Unable to load communication logs.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Communication Logs</h1>
        <p className="text-sm text-gray-500">
          Automated systemic correspondence history panels.
        </p>
      </div>

      {error && <div className="text-xs text-red-600 font-semibold">{error}</div>}

      {loading ? (
        <div className="p-8 text-center text-gray-400 text-sm animate-pulse">
          Loading notifications...
        </div>
      ) : (
        <DataTable columns={columns} data={notifications} />
      )}
    </div>
  );
}