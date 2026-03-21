import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import LoginPage from "./pages/Login/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute.jsx";
import LayoutAdmin from "./layout/LayoutAdmin.jsx";
import DashBoard from "./pages/AdminPage/AdminDashBoardPage.jsx";
import UserController from "./pages/AdminPage/UserController/UserControllerPage.jsx";
import ErrorTypeControllerPage from "./pages/AdminPage/ErrorTypeController/ErrorTypeControllerPage.jsx";
import LayoutManager from "./layout/LayoutManager.jsx";
import LayoutAnnotator from "./layout/LayoutAnnotator.jsx";
import ManagerProjectsPage from "./pages/ManagerPage/ManagerProjects/ManagerProjectsPage.jsx";
import ManagerProjectsDetailPage from "./pages/ManagerPage/ManagerProjectsDetail/ManagerProjectsDetailPage.jsx";
import ManagerDatasetsPage from "./pages/ManagerPage/ManagerDatasetsPage.jsx";
import AnnotatorTasksPage from "./pages/AnnotatorPage/AnnotatorTasks/AnnotatorTasksPage.jsx";
import AnnotatorRelabelTasksPage from "./pages/AnnotatorPage/AnnotatorTasks/AnnotatorRelabelTasksPage.jsx";
import AnnotatorTaskHistoryPage from "./pages/AnnotatorPage/AnnotatorTasks/AnnotatorTaskHistoryPage.jsx";
import UnifiedAnnotationPage from "./pages/AnnotatorPage/UnifiedAnnotation/UnifiedAnnotationPage.jsx";
import GuidelinesPage from "./pages/AnnotatorPage/GuidelinesPage.jsx";
import LayoutReviewer from "./layout/LayoutReviewer.jsx";
import ReviewerQueuePage from "./pages/ReviewerPage/ReviewerQueue/ReviewerQueuePage.jsx";
import ReviewDetailPage from "./pages/ReviewerPage/ReviewDetail/ReviewDetailPage.jsx";
import ReviewerGuidelinesPage from "./pages/ReviewerPage/ReviewerGuidelinesPage.jsx";
import ReviewerHistoryPage from "./pages/ReviewerPage/ReviewerHistoryPage.jsx";
import ReviewerRereviewPage from "./pages/ReviewerPage/ReviewerRereviewPage.jsx";
import { ToastContainer } from "react-toastify";
import ManagerDashboardPage from "./pages/ManagerPage/ManagerDashboardPage.jsx";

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
            <Route
              path="/admin/error-types"
              element={<ErrorTypeControllerPage />}
            />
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
            <Route
              path="/manager/queue"
              element={<Navigate to="/manager/projects" replace />}
            />
            <Route
              path="/manager/people"
              element={<Navigate to="/manager/projects" replace />}
            />
            <Route
              path="/manager/reports"
              element={<Navigate to="/manager/projects" replace />}
            />
            <Route
              path="/manager/settings"
              element={<Navigate to="/manager/projects" replace />}
            />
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
              path="/annotator/relabel"
              element={<AnnotatorRelabelTasksPage />}
            />
            <Route
              path="/annotator/tasks/history"
              element={<AnnotatorTaskHistoryPage />}
            />
            <Route
              path="/annotator/annotation/:taskId"
              element={<UnifiedAnnotationPage />}
            />
            <Route
              path="/annotator/guidelines"
              element={<Navigate to="/annotator/tasks" replace />}
            />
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
            <Route path="/reviewer/queue" element={<ReviewerQueuePage />} />
            <Route path="/reviewer/history" element={<ReviewerHistoryPage />} />
            <Route
              path="/reviewer/re-review"
              element={<ReviewerRereviewPage />}
            />
            <Route
              path="/reviewer/review/task/:reviewTaskId"
              element={<ReviewDetailPage />}
            />
            <Route
              path="/reviewer/guidelines/:projectId"
              element={<ReviewerGuidelinesPage />}
            />
            <Route
              path="/reviewer/guidelines"
              element={<Navigate to="/reviewer/queue" replace />}
            />
            <Route
              path="/reviewer/dashboard"
              element={<Navigate to="/reviewer/queue" replace />}
            />
          </Route>
        </Routes>
        <ToastContainer autoClose={1000} />
      </BrowserRouter>
    </>
  );
}

export default App;
