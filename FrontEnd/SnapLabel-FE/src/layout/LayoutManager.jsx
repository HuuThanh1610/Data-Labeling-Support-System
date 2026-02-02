import React from "react";
import { Outlet } from "react-router-dom";
import RoleSidebar from "../components/RoleSidebar.jsx";

function LayoutManager() {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      <RoleSidebar role="manager" />
      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-6 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default LayoutManager;
