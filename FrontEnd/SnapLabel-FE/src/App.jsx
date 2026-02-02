import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./App.css";
import LoginPage from "./pages/Login/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute.jsx";
import LayoutAdmin from "./layout/LayoutAdmin.jsx";
import DashBoard from "./pages/AdminDashboard/AdminDashBoardPage.jsx";
import UserController from "./pages/UserController/UserControllerPage.jsx";
import LayoutManager from "./layout/LayoutManager.jsx";
import ManagerDashboardPage from "./pages/ManagerPage/ManagerDashboardPage.jsx";
import ManagerProjectsPage from "./pages/ManagerPage/ManagerProjectsPage.jsx";
import ManagerProjectsDetailPage from "./pages/ManagerPage/ManagerProjectsDetailPage.jsx";
import ManagerQueuePage from "./pages/ManagerPage/ManagerQueuePage.jsx";
import ManagerPeoplePage from "./pages/ManagerPage/ManagerPeoplePage.jsx";
import ManagerReportsPage from "./pages/ManagerPage/ManagerReportsPage.jsx";
import ManagerSettingsPage from "./pages/ManagerPage/ManagerSettingsPage.jsx";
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

          {/* Route dành cho MANAGER*/}
          <Route
            element={
              <ProtectedRoute allowedRoles={["MANAGER"]}>
                <LayoutManager />
              </ProtectedRoute>
            }
          >
            <Route
              path="/manager/dashboard"
              element={<ManagerDashboardPage />}
            />
            <Route path="/manager/projects" element={<ManagerProjectsPage />} />
            <Route
              path="/manager/projects/:projectId"
              element={<ManagerProjectsDetailPage />}
            />
            <Route path="/manager/queue" element={<ManagerQueuePage />} />
            <Route path="/manager/people" element={<ManagerPeoplePage />} />
            <Route path="/manager/reports" element={<ManagerReportsPage />} />
            <Route path="/manager/settings" element={<ManagerSettingsPage />} />
          </Route>
        </Routes>
        <ToastContainer autoClose={1500} />
      </BrowserRouter>
    </>
  );
}

export default App;
