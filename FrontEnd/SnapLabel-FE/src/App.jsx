import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./App.css";
import HomePage from "./pages/Home/HomePage";
import LoginPage from "./pages/Login/LoginPage";
import ProtectedRoute, { AdminRoute } from "./components/ProtectedRoute/ProtectedRoute.jsx";
import LayoutDefault from "./layout/LayoutDefault";
import DashBoard from "./pages/Admin/DashBoard";
import UserController from "./pages/Admin/UserController";

function App() {
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            element={
              <ProtectedRoute>
                <LayoutDefault />
              </ProtectedRoute>
            }
          >
            <Route path="/home" element={<HomePage />} />
            <Route
              path="/admin/dashboard"
              element={
                <AdminRoute>
                  <DashBoard />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <AdminRoute>
                  <UserController />
                </AdminRoute>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;
