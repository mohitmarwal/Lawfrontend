import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

export default function MainLayout() {
  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      {/* Structural Sidebar Fixed Alignment */}
      <Sidebar />

      {/* Main Content Workspace Layout Viewports */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header />

        {/* Content canvas viewport section */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[#FBFBFC]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}