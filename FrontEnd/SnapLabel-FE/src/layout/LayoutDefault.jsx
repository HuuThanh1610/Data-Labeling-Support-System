import React from "react";
import { Outlet } from "react-router-dom";

function LayoutDefault() {
  return (
    <div>
      <Outlet />
    </div>
  );
}

export default LayoutDefault;
