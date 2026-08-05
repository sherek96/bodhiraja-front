import { useState, useEffect, useCallback } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
import CircularProgress from "@mui/material/CircularProgress";
import LinearProgress from "@mui/material/LinearProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";

// Centralized service gateway connection
import { GuardianService, StudentService } from "../../services/api";

// Child Components
import StudentTable from "./StudentTable";
import StudentView from "./StudentView";
import StudentForm from "./StudentForm";
import StudentReports from "./StudentReports";
import { useAuth } from "../../context/AuthContext";
import { canAccess, canManage, hasRole } from "../../security/accessControl";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";
import { getStudentDisplayName } from "../../utils/studentNames";

function StudentManagement() {
  const { user } = useAuth();
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  const hasFullAccess = canManage(user?.roles, "Students");
  const showGuardian = canAccess(user?.roles, "Guardians");
  const showLibraryHistory = canManage(user?.roles, "Library") || hasRole(user?.roles, "STUDENT");
  // 1. Core Network Lifecycle States
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [totalElements, setTotalElements] = useState(0);
  const [summary, setSummary] = useState({ active: 0, monk: 0, lay: 0 });
  const [guardians, setGuardians] = useState([]);
  const [query, setQuery] = useState({ sort: "admissionNo,asc" });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [reportsOpen, setReportsOpen] = useState(false);

  // 2. Interactive Control States
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // 3. Service Request Engine
  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await StudentService.getPage({ ...query, page, size: rowsPerPage });
      setStudents(data.content || []);
      setTotalElements(data.totalElements || 0);
      setSummary(data.summary || { active: 0, monk: 0, lay: 0 });
    } catch (err) {
      console.error("Backend connection failure:", err);
      setError(
        err || "Unable to load students.",
      );
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [query, page, rowsPerPage]);

  useEffect(() => {
    const timer = window.setTimeout(fetchStudents, 50);
    return () => window.clearTimeout(timer);
  }, [fetchStudents]);

  useEffect(() => {
    if (!showGuardian) {
      setGuardians([]);
      return;
    }
    GuardianService.getAll().then((data) => setGuardians(data || [])).catch(() => setGuardians([]));
  }, [showGuardian]);

  const handleQueryChange = useCallback((nextQuery) => {
    setQuery((currentQuery) => {
      const keys = new Set([...Object.keys(currentQuery), ...Object.keys(nextQuery)]);
      const changed = [...keys].some((key) => (currentQuery[key] || "") !== (nextQuery[key] || ""));
      return changed ? nextQuery : currentQuery;
    });
    setPage(0);
  }, []);

  // 4. Soft Delete Deactivation Handler
  const handleSoftDelete = async (student) => {
    const confirmDeactivation = await confirmSave({
      title: "Deactivate student profile",
      message: `${getStudentDisplayName(student)} will be marked as dropped out and will no longer be treated as an active student.`,
      severity: "warning",
      notice: "The linked login account will also be disabled immediately.",
      confirmLabel: "Deactivate student",
    });
    if (!confirmDeactivation) return;

    try {
      await StudentService.delete(student.id);
      
      setIsDrawerOpen(false);
      setSelectedStudent(null);
      await fetchStudents(); // Refresh live loop
      showSaveSuccess(`${getStudentDisplayName(student)} was deactivated and the linked login account was disabled.`);
    } catch (err) {
      console.error("Failed to deactivate student profile:", err);
      showError(err?.message || String(err) || "Unable to deactivate the student profile.");
    }
  };

  // 5. Dynamic Academic Summary KPI Metrics
  const totalStudents = totalElements;
  const activeStudents = summary.active;
  const monkStudents = summary.monk;
  const layStudents = summary.lay;

  // 6. Navigation Control Handlers
  const handleViewStudent = (student) => {
    setSelectedStudent(student);
    setIsDrawerOpen(true);
  };

  const handleEditStudent = (student) => {
    setSelectedStudent(student);
    setIsFormOpen(true);
    setIsDrawerOpen(false);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {/* Top Action Controls Bar */}
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        {hasFullAccess && <Button variant="outlined" startIcon={<AssessmentOutlinedIcon />} onClick={() => setReportsOpen(true)} sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600 }}>Reports</Button>}
        {hasFullAccess && <Button
          variant="contained"
          disableElevation
          startIcon={<AddIcon />}
          onClick={() => {
            setSelectedStudent(null);
            setIsFormOpen(true);
          }}
          sx={{
            bgcolor: "secondary.main",
            color: "white",
            borderRadius: "10px",
            px: 3,
            py: 1.2,
            fontSize: "14px",
            fontWeight: 600,
            textTransform: "none",
            "&:hover": { bgcolor: "#e08534" },
          }}
        >
          Register Student
        </Button>}
      </Box>

      {/* Dynamic KPI Monitor Matrix */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card elevation={0} sx={{ border: "1px solid #edf2f7", borderRadius: "14px", bgcolor: "white" }}>
            <Box sx={{ p: 3 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Total Students
              </Typography>
              <Typography variant="h3" sx={{ fontWeight: 800, mt: 1, color: "primary.main" }}>
                {loading ? <CircularProgress size={24} color="inherit" /> : totalStudents}
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card elevation={0} sx={{ border: "1px solid #edf2f7", borderRadius: "14px", bgcolor: "white" }}>
            <Box sx={{ p: 3 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Active Attendees
              </Typography>
              <Typography variant="h3" sx={{ fontWeight: 800, mt: 1, color: "success.main" }}>
                {loading ? <CircularProgress size={24} color="inherit" /> : activeStudents}
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card elevation={0} sx={{ border: "1px solid #edf2f7", borderRadius: "14px", bgcolor: "white" }}>
            <Box sx={{ p: 3 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Monk / Lay Student Split
              </Typography>
              <Typography variant="h3" sx={{ fontWeight: 800, mt: 1, color: "secondary.main" }}>
                {loading ? <CircularProgress size={24} color="inherit" /> : `${monkStudents} / ${layStudents}`}
              </Typography>
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Main Table Workspace */}
      <Card elevation={0} sx={{ p: 4, minHeight: "350px", border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
          Student Registry
        </Typography>

        {loading && !hasLoaded && (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", py: 8, gap: 2 }}>
            <CircularProgress color="secondary" />
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Loading students...
            </Typography>
          </Box>
        )}

        {error && (
          <Box sx={{ py: 2 }}>
            <Alert severity="error" variant="filled" sx={{ borderRadius: "10px" }}>
              {error}
            </Alert>
          </Box>
        )}

        {hasLoaded && !error && (
          <Box sx={{ position: "relative" }}>
            {loading && <LinearProgress color="secondary" sx={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 1 }} />}
            <StudentTable
            students={students}
            totalElements={totalElements}
            page={page}
            rowsPerPage={rowsPerPage}
            guardianOptions={guardians}
            showGuardian={showGuardian}
            onQueryChange={handleQueryChange}
            onPageChange={setPage}
            onRowsPerPageChange={(size) => { setRowsPerPage(size); setPage(0); }}
            onViewClick={handleViewStudent}
            onEditClick={handleEditStudent}
            />
          </Box>
        )}
      </Card>

      {/* Slide-out Student Profile Inspector Panel */}
      <StudentView
        open={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedStudent(null);
        }}
        student={selectedStudent}
        onEditClick={handleEditStudent}
        onDeleteClick={handleSoftDelete}
        canManage={hasFullAccess}
        showGuardian={showGuardian}
        showLibrary={showLibraryHistory}
      />

      {/* Registration & Mutation Modal Dialog */}
      <StudentForm
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedStudent(null);
        }}
        student={selectedStudent}
        onSaveSuccess={fetchStudents}
      />
      {hasFullAccess && <StudentReports open={reportsOpen} onClose={() => setReportsOpen(false)} filters={query} />}
    </Box>
  );
}

export default StudentManagement;
