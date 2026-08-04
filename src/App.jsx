import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import CssBaseline from "@mui/material/CssBaseline";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import { ThemeProvider } from "@mui/material/styles";
import theme from "./theme/theme";

// Layout Shells
import Navbar from "./layouts/Navbar";
import Sidebar from "./layouts/Sidebar";

import Login from "./layouts/Login";

import { useAuth } from "./context/AuthContext";
import { SaveFeedbackProvider } from "./context/SaveFeedbackContext";
import { canAccess, canManage, modules } from "./security/accessControl";

const EmployeeManagement = lazy(() => import("./pages/employee/EmployeeManagement"));
const StudentManagement = lazy(() => import("./pages/student/StudentManagement"));
const GuardianManagement = lazy(() => import("./pages/guardian/GuardianManagement"));
const UserManagement = lazy(() => import("./pages/user/UserManagement"));
const AcademicYearManagement = lazy(() => import("./pages/academic/AcademicYearManagement"));
const SubjectManagement = lazy(() => import("./pages/subject/SubjectManagement"));
const ClassroomManagement = lazy(() => import("./pages/classroom/ClassroomManagement"));
const ClassroomSubjectManagement = lazy(() => import("./pages/classroomSubject/ClassroomSubjectManagement"));
const EnrollmentManagement = lazy(() => import("./pages/enrollment/EnrollmentManagement"));
const AttendanceManagement = lazy(() => import("./pages/attendance/AttendanceManagement"));
const ExamMarkManagement = lazy(() => import("./pages/exam/ExamMarkManagement"));
const ReportCardManagement = lazy(() => import("./pages/reportCard/ReportCardManagement"));
const PromotionManagement = lazy(() => import("./pages/promotion/PromotionManagement"));
const EventManagement = lazy(() => import("./pages/event/EventManagement"));
const FinanceManagement = lazy(() => import("./pages/finance/FinanceManagement"));
const LibraryManagement = lazy(() => import("./pages/library/LibraryManagement"));

const Dashboard = lazy(() => import("./pages/dashboard/Dashboard"));

const PageLoader = () => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "320px",
    }}
  >
    <CircularProgress color="secondary" />
  </Box>
);

function App() {
  const { isAuthenticated, loading, logout, user } = useAuth();
  const [currentTab, setCurrentTab] = useState("Dashboard");

  const validTabs = useMemo(
    () => modules.filter((module) => canAccess(user?.roles, module)),
    [user?.roles],
  );
  const activeTab = validTabs.includes(currentTab) ? currentTab : "Dashboard";

  useEffect(() => {
    if (isAuthenticated && !validTabs.includes(currentTab)) {
      setCurrentTab("Dashboard");
    }
  }, [currentTab, isAuthenticated, validTabs]);

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <Box
          sx={{
            display: "flex",
            minHeight: "100vh",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "background.default",
          }}
        >
          <CircularProgress color="primary" />
        </Box>
      </ThemeProvider>
    );
  }

  if (!isAuthenticated) {
    return (
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Login />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <SaveFeedbackProvider>
      <Box sx={{ display: "flex", minHeight: "100vh" }}>
        <CssBaseline />

        <Navbar currentTab={activeTab} onLogout={logout} setCurrentTab={setCurrentTab} />
        <Sidebar currentTab={activeTab} setCurrentTab={setCurrentTab} />

        <Box
          component="main"
          sx={{
            flexGrow: 1,
            p: { xs: 2, sm: 3, lg: 4 },
            bgcolor: "background.default",
            width: "100%",
          }}
        >
          <Toolbar />

          <Suspense fallback={<PageLoader />}>
            {/* Conditional Layout Switching Engine */}
            {activeTab === "Dashboard" && <Dashboard onNavigate={setCurrentTab} />}
            {activeTab === "Employees" && <EmployeeManagement />}
            {activeTab === "Students" && <StudentManagement />}
            {activeTab === "Guardians" && <GuardianManagement />}
            {activeTab === "Users" && <UserManagement />}
            {activeTab === "Academic Years" && <AcademicYearManagement />}
            {activeTab === "Subjects" && <SubjectManagement />}
            {activeTab === "Classrooms" && <ClassroomManagement />}
            {activeTab === "Classroom Subjects" && <ClassroomSubjectManagement />}
            {activeTab === "Enrollments" && <EnrollmentManagement />}
            {activeTab === "Attendance" && <Box sx={!canManage(user?.roles, "Attendance") && user?.roles?.some((role) => String(role?.authority || role?.name || role).includes("STUDENT")) ? { "& .MuiButton-contained": { display: "none" } } : {}}><AttendanceManagement /></Box>}
            {activeTab === "Exam Marks" && <Box sx={!canManage(user?.roles, "Exam Marks") && user?.roles?.some((role) => String(role?.authority || role?.name || role).includes("STUDENT")) ? { "& .MuiButton-contained": { display: "none" } } : {}}><ExamMarkManagement /></Box>}
            {activeTab === "Report Cards" && <ReportCardManagement />}
            {activeTab === "Promotions" && <PromotionManagement />}
            {activeTab === "Events" && <Box sx={!canManage(user?.roles, "Events") ? { "& .MuiButton-contained": { display: "none" }, "& .MuiSelect-select": { pointerEvents: "none", opacity: 0.7 } } : {}}><EventManagement /></Box>}
            {activeTab === "Finance" && <FinanceManagement />}
            {activeTab === "Library" && <Box sx={!canManage(user?.roles, "Library") ? { "& td .MuiButton-root": { display: "none" } } : {}}><LibraryManagement /></Box>}

            {/* Fallback Screen for Missing Routes */}
            {!validTabs.includes(activeTab) && (
              <Box sx={{ p: 3, bgcolor: "background.paper", borderRadius: "16px" }}>
                <Typography color="text.secondary">
                  {activeTab} module coming soon...
                </Typography>
              </Box>
            )}
          </Suspense>
        </Box>
      </Box>
      </SaveFeedbackProvider>
    </ThemeProvider>
  );
}

export default App;
