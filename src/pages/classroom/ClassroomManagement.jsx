import { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Chip from "@mui/material/Chip";

// Centralized service gateway connection
import { ClassroomService, AcademicYearService, StudentService } from "../../services/api";

// Child Layout Components
import ClassroomTable from "./ClassroomTable";
import ClassroomForm from "./ClassroomForm";
import ClassroomRosterDrawer from "./ClassroomRosterDrawer";
import StudentView from "../student/StudentView";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

function ClassroomManagement() {
  const { user } = useAuth();
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  const hasFullAccess = canManage(user?.roles, "Classrooms");
  // 1. Relational Framework & Dataset States
  const [classrooms, setClassrooms] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [workspaceYear, setWorkspaceYear] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 2. Interactive Component Overlay States
  const [selectedClassroom, setSelectedClassroom] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [rosterClassroom, setRosterClassroom] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);

  // Planned years are valid setup workspaces even before the first year is activated.
  const loadClassroomWorkspace = async (preferredYearId = workspaceYear?.id) => {
    setLoading(true);
    setError(null);
    try {
      const years = (await AcademicYearService.getSummaries()) || [];
      setAcademicYears(years);
      const selectedYear = years.find((year) => year.id === preferredYearId)
        || years.find((year) => year.status === "CURRENT")
        || years.find((year) => year.status === "PLANNED")
        || years[0]
        || null;
      setWorkspaceYear(selectedYear);
      if (!selectedYear) {
        setClassrooms([]);
        return;
      }
      const data = await ClassroomService.getByYear(selectedYear.id);
      setClassrooms(data || []);
    } catch (err) {
      console.error("Classroom environment initialization failure:", err);
      setError(
        err.message || "Unable to load classrooms."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClassroomWorkspace();
    // The initial workspace is resolved from the available academic years.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleYearChange = async (yearId) => {
    const selectedYear = academicYears.find((year) => year.id === Number(yearId));
    if (!selectedYear) return;
    setWorkspaceYear(selectedYear);
    setLoading(true);
    setError(null);
    try {
      setClassrooms((await ClassroomService.getByYear(selectedYear.id)) || []);
    } catch (err) {
      setError(err.message || "Unable to load classrooms for the selected academic year.");
    } finally {
      setLoading(false);
    }
  };

  // 4. TRANSACTION PIPELINE: Secure Container Purging
  const handleDeleteClassroom = async (classroom) => {
    const confirmDeletion = await confirmSave({ title: "Archive classroom", message: `Archive the planned classroom “${classroom.name}”?`, severity: "warning", notice: "Its record will be retained and no academic history will be deleted.", confirmLabel: "Archive" });

    if (!confirmDeletion) return;

    try {
      await ClassroomService.delete(classroom.id);
      setSelectedClassroom(null);
      await loadClassroomWorkspace(); // Refresh pipeline post-eviction
      showSaveSuccess(`${classroom.name} was archived.`);
    } catch (err) {
      console.error("Classroom eviction failure down the wire:", err);
      showError(err?.message || String(err) || "Unable to archive the classroom.");
    }
  };

  // 5. Navigation & Action Dispatchers
  const handleEditDispatch = (classroom) => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur(); // Keeps our background layout node pristine
    }
    setSelectedClassroom(classroom);
    setIsFormOpen(true);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      
      {/* TOP CONTROLS BAR */}
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        {hasFullAccess && workspaceYear?.status === "PLANNED" && <Button
          variant="contained"
          disableElevation
          startIcon={<AddIcon />}
          onClick={(e) => {
            e.currentTarget.blur(); // Fixes the background aria-hidden focus trap bug completely
            setSelectedClassroom(null);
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
          Add Classroom
        </Button>}
      </Box>

      {/* MAIN DATA ARCHIVE HOUSING */}
      <Card
        elevation={0}
        sx={{
          p: 4,
          minHeight: "350px",
          border: "1px solid #edf2f7",
          borderRadius: "16px",
          bgcolor: "white",
        }}
      >
        <Box sx={{ mb: 3, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 2, flexWrap: "wrap" }}>
          <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Classrooms
          </Typography>
          {workspaceYear && (
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.5 }}>
              Academic year: <strong>{workspaceYear.name}</strong>. Classrooms can be changed while the year is Planned.
            </Typography>
          )}
          </Box>
          {academicYears.length > 0 && <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <TextField select label="Academic Year" size="small" value={workspaceYear?.id || ""}
              onChange={(event) => handleYearChange(event.target.value)} sx={{ minWidth: 220 }}>
              {academicYears.map((year) => <MenuItem key={year.id} value={year.id}>{year.name}</MenuItem>)}
            </TextField>
            {workspaceYear && <Chip label={workspaceYear.status} size="small" color={workspaceYear.status === "CURRENT" ? "success" : "default"} />}
          </Box>}
        </Box>

        {!loading && !academicYears.length && <Alert severity="info">Create a planned academic year before configuring classrooms.</Alert>}
        {!loading && workspaceYear && workspaceYear.status !== "PLANNED" && <Alert severity="info" sx={{ mb: 2 }}>This academic year is {workspaceYear.status.toLowerCase()} and read-only for classroom structure. Select a Planned year to add or edit classrooms.</Alert>}

        {loading && (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              py: 8,
              gap: 2,
            }}
          >
            <CircularProgress color="secondary" />
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Loading classrooms...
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

        {!loading && !error && academicYears.length > 0 && (
          <ClassroomTable
            classrooms={classrooms}
            onViewClick={setRosterClassroom}
            onEditClick={handleEditDispatch}
            onDeleteClick={handleDeleteClassroom}
            canManage={hasFullAccess}
          />
        )}
      </Card>

      {/* SLIDEOUT CONFIGURATION UTILITY INPUT PANEL */}
      <ClassroomForm
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedClassroom(null);
        }}
        selectedClassroom={selectedClassroom}
        activeYear={workspaceYear}
        classrooms={classrooms}
        onSaveSuccess={loadClassroomWorkspace}
      />
      <ClassroomRosterDrawer
        open={Boolean(rosterClassroom)}
        classroom={rosterClassroom}
        onClose={() => setRosterClassroom(null)}
        onStudentClick={async (student) => {
          try {
            const profile = await StudentService.getById(student.studentId);
            setRosterClassroom(null);
            setStudentProfile(profile);
          } catch (err) {
            showError(err?.message || String(err) || "Unable to load the student profile.");
          }
        }}
      />
      <StudentView open={Boolean(studentProfile)} onClose={() => setStudentProfile(null)} student={studentProfile} canManage={false}
        showGuardian={canManage(user?.roles, "Guardians")} showLibrary={canManage(user?.roles, "Library")} />
    </Box>
  );
}

export default ClassroomManagement;
