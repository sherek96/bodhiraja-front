import React, { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";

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
  const { showError } = useSaveFeedback();
  const hasFullAccess = canManage(user?.roles, "Classrooms");
  // 1. Relational Framework & Dataset States
  const [classrooms, setClassrooms] = useState([]);
  const [activeYear, setActiveYear] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 2. Interactive Component Overlay States
  const [selectedClassroom, setSelectedClassroom] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [rosterClassroom, setRosterClassroom] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);

  // 3. Service Pipeline: Resolve active cycle timeline context before loading rooms
  const loadClassroomWorkspace = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch current system timeline context first
      const currentYear = await AcademicYearService.getByActive();
      if (!currentYear) {
        throw new Error("No active academic year configuration detected. Please initialize a timeline profile first.");
      }
      setActiveYear(currentYear);

      // Secure target list subset using the newly resolved ID parameter
      const data = await ClassroomService.getByYear(currentYear.id);
      setClassrooms(data || []);
    } catch (err) {
      console.error("Classroom environment initialization failure:", err);
      setError(
        err.message || "Failed to establish a secure data stream to the classroom repository server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClassroomWorkspace();
  }, []);

  // 4. TRANSACTION PIPELINE: Secure Container Purging
  const handleDeleteClassroom = async (classroom) => {
    const confirmDeletion = window.confirm(
      `Archive the planned classroom "${classroom.name}"? Its record will be retained and no academic history will be deleted.`
    );

    if (!confirmDeletion) return;

    try {
      await ClassroomService.delete(classroom.id);
      setSelectedClassroom(null);
      await loadClassroomWorkspace(); // Refresh pipeline post-eviction
    } catch (err) {
      console.error("Classroom eviction failure down the wire:", err);
      alert(`System Repository Error: ${err}`);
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
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={loadClassroomWorkspace}
          disabled={loading}
          sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600 }}
        >
          Reload
        </Button>

        <Button
          variant="contained"
          disableElevation
          startIcon={<AddIcon />}
          disabled={!hasFullAccess}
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
        </Button>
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
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Institutional Classroom Inventory
          </Typography>
          {activeYear && (
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.5 }}>
              Filtering active container allocations for target cycle: <strong style={{ color: "#f2994a" }}>{activeYear.name}</strong>
            </Typography>
          )}
        </Box>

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
              Parsing active division scopes from relational database partitions...
            </Typography>
          </Box>
        )}

        {error && (
          <Box sx={{ py: 2 }}>
            <Alert severity="error" variant="filled" sx={{ borderRadius: "10px" }}>
              {error} — Verify your local Hibernate mapped sequences or Spring Boot connection boundaries.
            </Alert>
          </Box>
        )}

        {!loading && !error && (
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
        activeYear={activeYear}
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
      <StudentView open={Boolean(studentProfile)} onClose={() => setStudentProfile(null)} student={studentProfile} canManage={false} />
    </Box>
  );
}

export default ClassroomManagement;
