import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./App.css";
import LoginPage from "./pages/Login/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute.jsx";
import LayoutAdmin from "./layout/LayoutAdmin.jsx";
import DashBoard from "./pages/Admin/DashBoard";
import UserController from "./pages/Admin/UserController";
import { ToastContainer } from "react-toastify";

function App() {
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />

          {/* Route chỉ dành cho ADMIN */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <LayoutAdmin />
              </ProtectedRoute>
            }
          >
            <Route path="/admin/dashboard" element={<DashBoard />} />
            <Route path="/admin/users" element={<UserController />} />
          </Route>
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </>
  );
}

export default App;
