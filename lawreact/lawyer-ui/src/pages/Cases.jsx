import React from "react";
import { Outlet } from "react-router-dom";

export default function Cases() {
  // This acts as a layout container injecting sub-routes like /cases/new or /cases/all
  return (
    <div className="w-full h-full">
      <Outlet />
    </div>
  );
}