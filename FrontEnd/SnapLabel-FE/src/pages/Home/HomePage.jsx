import React from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { logoutRequest } from "../../feature/auth/authSlice";

function HomePage() {
  const dispatch = useDispatch();

  const handleLogout = () => {
    dispatch(logoutRequest());
  };
  return (
    <div>
      HomePage
      <div>
        <button onClick={handleLogout}>Logout</button>
      </div>
    </div>
  );
}

export default HomePage;
