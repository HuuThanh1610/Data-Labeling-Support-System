import React from "react";
import { Outlet } from "react-router-dom";
import RoleSidebar from "../components/RoleSidebar.jsx";

function LayoutReviewer() {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      <RoleSidebar role="reviewer" />
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default LayoutReviewer;
