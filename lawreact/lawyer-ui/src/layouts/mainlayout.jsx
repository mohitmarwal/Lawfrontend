import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import NewSidebar from "../components/NewSidebar";
import { NEW_UI } from "../config/ui";

export default function MainLayout() {
  if (NEW_UI) {
    // New design system: each page renders its own .main > .topbar + .content,
    // so the layout here only supplies the sidebar and the .app/.newui shell.
    return (
      <div className="newui">
        <div className="app">
          <NewSidebar />
          <Outlet />
        </div>
      </div>
    );
  }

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