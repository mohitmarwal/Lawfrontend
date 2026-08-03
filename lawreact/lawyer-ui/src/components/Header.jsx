import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../api/axios";

export default function Header() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState({
    name: "Adv. Saurabh Sarda", // Fallback string during database lookup
    role: "Admin"
  });

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;

        // 1. Decode email payload context out of browser storage JWT string safely
        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const jsonPayload = decodeURIComponent(
          window.atob(base64)
            .split("")
            .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
            .join("")
        );

        const decoded = JSON.parse(jsonPayload);
        const userEmail = decoded.sub || decoded.email;

        if (userEmail) {
          // 2. Fetch from your backend UserController mapping: GET /api/users/email/{email}
          const response = await axiosInstance.get(`/api/users/email/${userEmail}`);

          // 3. Re-assemble name fields depending on your precise User entity field structure
          const firstName = response.data.firstName || response.data.name || "Adv.";
          const lastName = response.data.lastName || response.data.surname || "";

          setProfile({
            name: `${firstName} ${lastName}`.trim(),
            role: response.data.role || "Admin"
          });
        }
      } catch (err) {
        console.error("Could not synchronize user identity profiles:", err);
      }
    };

    fetchUserProfile();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 h-16 flex items-center justify-between px-6 z-10 shadow-xs">
      {/* Global Filter Query Search Input Area */}
      <div className="w-96 relative">
        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 dark:text-gray-400 text-sm">🔍</span>
        <input
          type="text"
          placeholder="Search cases, clients, notices..."
          className="w-full pl-9 pr-4 py-1.5 text-sm bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-700 dark:text-gray-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-purple-500 focus:bg-white dark:focus:bg-gray-800"
        />
      </div>

      {/* Identity Profile Information Actions Panel */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2 border border-gray-200 dark:border-gray-700 rounded-full px-3 py-1 bg-gray-50 dark:bg-gray-700/50 text-xs">
          <span className="text-gray-500 dark:text-gray-400">Signed in as</span>
          <span className="font-semibold text-gray-800 dark:text-gray-100">{profile.name}</span>
          <span className="bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 font-bold px-1.5 py-0.5 rounded text-[10px] uppercase ml-1">
            {profile.role}
          </span>
        </div>

        {/* Global Exit Operations Action Command */}
        <button
          onClick={handleLogout}
          className="p-1.5 text-gray-400 dark:text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
          title="Sign Out"
        >
          🛑
        </button>
      </div>
    </header>
  );
}
