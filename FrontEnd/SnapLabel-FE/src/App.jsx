import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./App.css";
import LoginPage from "./pages/Login/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute.jsx";
import LayoutAdmin from "./layout/LayoutAdmin.jsx";
import DashBoard from "./pages/AdminPage/AdminDashBoardPage.jsx";
import UserController from "./pages/AdminPage/UserController/UserControllerPage.jsx";
import LayoutManager from "./layout/LayoutManager.jsx";
import LayoutAnnotator from "./layout/LayoutAnnotator.jsx";
import ManagerDashboardPage from "./pages/ManagerPage/ManagerDashboardPage.jsx";
import ManagerProjectsPage from "./pages/ManagerPage/ManagerProjects/ManagerProjectsPage.jsx";
import ManagerProjectsDetailPage from "./pages/ManagerPage/ManagerProjectsDetail/ManagerProjectsDetailPage.jsx";
import ManagerQueuePage from "./pages/ManagerPage/ManagerQueuePage.jsx";
import ManagerPeoplePage from "./pages/ManagerPage/ManagerPeoplePage.jsx";
import ManagerReportsPage from "./pages/ManagerPage/ManagerReportsPage.jsx";
import ManagerSettingsPage from "./pages/ManagerPage/ManagerSettingsPage.jsx";
import ManagerDatasetsPage from "./pages/ManagerPage/ManagerDatasetsPage.jsx";
import AnnotatorTasksPage from "./pages/AnnotatorPage/AnnotatorTasks/AnnotatorTasksPage.jsx";
import UnifiedAnnotationPage from "./pages/AnnotatorPage/UnifiedAnnotation/UnifiedAnnotationPage.jsx";
import GuidelinesPage from "./pages/AnnotatorPage/GuidelinesPage.jsx";
import LayoutReviewer from "./layout/LayoutReviewer.jsx";
import ReviewerDashboardPage from "./pages/ReviewerPage/ReviewerDashboardPage.jsx";
import ReviewerQueuePage from "./pages/ReviewerPage/ReviewerQueue/ReviewerQueuePage.jsx";
import ReviewDetailPage from "./pages/ReviewerPage/ReviewDetail/ReviewDetailPage.jsx";
import ReviewerGuidelinesPage from "./pages/ReviewerPage/ReviewerGuidelinesPage.jsx";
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
              <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
                <LayoutManager />
              </ProtectedRoute>
            }
          >
            <Route
              path="/manager/dashboard"
              element={<ManagerDashboardPage />}
            />
            <Route path="/manager/projects" element={<ManagerProjectsPage />} />
            <Route path="/manager/datasets" element={<ManagerDatasetsPage />} />
            <Route
              path="/manager/projects/:projectId"
              element={<ManagerProjectsDetailPage />}
            />
            <Route path="/manager/queue" element={<ManagerQueuePage />} />
            <Route path="/manager/people" element={<ManagerPeoplePage />} />
            <Route path="/manager/reports" element={<ManagerReportsPage />} />
            <Route path="/manager/settings" element={<ManagerSettingsPage />} />
          </Route>

          {/* Route dành cho ANNOTATOR */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["ANNOTATOR"]}>
                <LayoutAnnotator />
              </ProtectedRoute>
            }
          >
            <Route path="/annotator/tasks" element={<AnnotatorTasksPage />} />
            <Route
              path="/annotator/annotation/:taskId"
              element={<UnifiedAnnotationPage />}
            />
            <Route path="/annotator/guidelines" element={<GuidelinesPage />} />
            <Route
              path="/annotator/guidelines/:projectId"
              element={<GuidelinesPage />}
            />
          </Route>

          {/* Route dành cho REVIEWER */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["ADMIN", "MANAGER", "REVIEWER"]}>
                <LayoutReviewer />
              </ProtectedRoute>
            }
          >
            <Route
              path="/reviewer/dashboard"
              element={<ReviewerDashboardPage />}
            />
            <Route path="/reviewer/queue" element={<ReviewerQueuePage />} />
            <Route
              path="/reviewer/review/:taskId"
              element={<ReviewDetailPage />}
            />
            <Route
              path="/reviewer/guidelines"
              element={<ReviewerGuidelinesPage />}
            />
          </Route>
        </Routes>
        <ToastContainer autoClose={1000} />
      </BrowserRouter>
    </>
  );
}

export default App;
