import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./App.css";
import LoginPage from "./pages/Login/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute.jsx";
import LayoutAdmin from "./layout/LayoutAdmin.jsx";
import DashBoard from "./pages/AdminDashboard/AdminDashBoardPage.jsx";
import UserController from "./pages/UserController/UserControllerPage.jsx";
import AdminRolesPage from "./pages/AdminDashboard/AdminRolesPage.jsx";
import AdminSystemConfigPage from "./pages/AdminDashboard/AdminSystemConfigPage.jsx";
import AdminAuditLogPage from "./pages/AdminDashboard/AdminAuditLogPage.jsx";
import LayoutManager from "./layout/LayoutManager.jsx";
import ManagerDashboardPage from "./pages/ManagerPage/ManagerDashboardPage.jsx";
import ManagerProjectsPage from "./pages/ManagerPage/ManagerProjectsPage.jsx";
<<<<<<< Updated upstream
import ProjectCreateWizard from "./pages/ManagerPage/ProjectCreateWizard.jsx";
=======
import ManagerProjectDetailPage from "./pages/ManagerPage/ManagerProjectDetailPage.jsx";
>>>>>>> Stashed changes
import ManagerQueuePage from "./pages/ManagerPage/ManagerQueuePage.jsx";
import ManagerPeoplePage from "./pages/ManagerPage/ManagerPeoplePage.jsx";
import ManagerReportsPage from "./pages/ManagerPage/ManagerReportsPage.jsx";
import ManagerSettingsPage from "./pages/ManagerPage/ManagerSettingsPage.jsx";
import ManagerDatasetDetailPage from "./pages/ManagerPage/ManagerDatasetDetailPage.jsx";
import ManagerDatasetPage from "./pages/ManagerPage/ManagerDatasetPage.jsx";
import ManagerLabelPage from "./pages/ManagerPage/ManagerLabelPage.jsx";
import ManagerTaskAssignPage from "./pages/ManagerPage/ManagerTaskAssignPage.jsx";
import ManagerExportPage from "./pages/ManagerPage/ManagerExportPage.jsx";
import LayoutAnnotator from "./layout/LayoutAnnotator.jsx";
import AnnotatorDashboardPage from "./pages/AnnotatorPage/AnnotatorDashboardPage.jsx";
import AnnotatorTaskListPage from "./pages/AnnotatorPage/AnnotatorTaskListPage.jsx";
import AnnotatorWorkspacePage from "./pages/AnnotatorPage/AnnotatorWorkspacePage.jsx";
import AnnotatorGuidelinePage from "./pages/AnnotatorPage/AnnotatorGuidelinePage.jsx";
import AnnotatorFeedbackPage from "./pages/AnnotatorPage/AnnotatorFeedbackPage.jsx";
import AnnotatorAIAssistPage from "./pages/AnnotatorPage/AnnotatorAIAssistPage.jsx";
import LayoutReviewer from "./layout/LayoutReviewer.jsx";
import ReviewerDashboardPage from "./pages/ReviewerPage/ReviewerDashboardPage.jsx";
import ReviewerQueuePage from "./pages/ReviewerPage/ReviewerQueuePage.jsx";
import ReviewerHistoryPage from "./pages/ReviewerPage/ReviewerHistoryPage.jsx";
import { ToastContainer } from "react-toastify";

function App() {
  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LoginPage />} />

          {/* ADMIN */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <LayoutAdmin />
              </ProtectedRoute>
            }
          >
            <Route path="/admin/dashboard" element={<DashBoard />} />
            <Route path="/admin/users" element={<UserController />} />
            <Route path="/admin/roles" element={<AdminRolesPage />} />
            <Route path="/admin/system" element={<AdminSystemConfigPage />} />
            <Route path="/admin/audit" element={<AdminAuditLogPage />} />
          </Route>

          {/* MANAGER (ADMIN xem được) */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["MANAGER", "ADMIN"]}>
                <LayoutManager />
              </ProtectedRoute>
            }
          >
            <Route
              path="/manager/dashboard"
              element={<ManagerDashboardPage />}
            />
            <Route path="/manager/projects" element={<ManagerProjectsPage />} />
<<<<<<< Updated upstream
            <Route path="/manager/projects/new" element={<ProjectCreateWizard />} />
=======
            <Route
              path="/manager/projects/:projectId"
              element={<ManagerProjectDetailPage />}
            />
            <Route
              path="/manager/projects/:projectId/datasets/:datasetId"
              element={<ManagerDatasetDetailPage />}
            />
>>>>>>> Stashed changes
            <Route path="/manager/queue" element={<ManagerQueuePage />} />
            <Route path="/manager/datasets" element={<ManagerDatasetPage />} />
            <Route path="/manager/labels" element={<ManagerLabelPage />} />
            <Route path="/manager/tasks" element={<ManagerTaskAssignPage />} />
            <Route path="/manager/people" element={<ManagerPeoplePage />} />
            <Route path="/manager/reports" element={<ManagerReportsPage />} />
            <Route path="/manager/export" element={<ManagerExportPage />} />
            <Route path="/manager/settings" element={<ManagerSettingsPage />} />
          </Route>

          {/* ANNOTATOR (ADMIN xem được) */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["ANNOTATOR", "ADMIN"]}>
                <LayoutAnnotator />
              </ProtectedRoute>
            }
          >
            <Route
              path="/annotator/dashboard"
              element={<AnnotatorDashboardPage />}
            />
            <Route
              path="/annotator/tasks"
              element={<AnnotatorTaskListPage />}
            />
            <Route
              path="/annotator/workspace"
              element={<AnnotatorWorkspacePage />}
            />
            <Route
              path="/annotator/guideline"
              element={<AnnotatorGuidelinePage />}
            />
            <Route
              path="/annotator/feedback"
              element={<AnnotatorFeedbackPage />}
            />
            <Route
              path="/annotator/ai-assist"
              element={<AnnotatorAIAssistPage />}
            />
          </Route>

          {/* REVIEWER (ADMIN xem được) */}
          <Route
            element={
              <ProtectedRoute allowedRoles={["REVIEWER", "ADMIN"]}>
                <LayoutReviewer />
              </ProtectedRoute>
            }
          >
            <Route
              path="/reviewer/dashboard"
              element={<ReviewerDashboardPage />}
            />
            <Route path="/reviewer/queue" element={<ReviewerQueuePage />} />
            <Route path="/reviewer/history" element={<ReviewerHistoryPage />} />
          </Route>
        </Routes>
        <ToastContainer autoClose={1500} />
      </BrowserRouter>
    </>
  );
}

export default App;
