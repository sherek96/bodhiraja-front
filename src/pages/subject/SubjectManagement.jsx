import React, { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";

// Centralized service gateway connection
import { SubjectService } from "../../services/api";

// Child Components
import SubjectTable from "./SubjectTable";
import SubjectForm from "./SubjectForm";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

function SubjectManagement() {
  const { user } = useAuth();
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  const hasFullAccess = canManage(user?.roles, "Subjects");
  // 1. Core Network Lifecycle States
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 2. Interactive Component Control States
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // 3. Service Request: Pull down curriculum master catalog from gateway
  const fetchSubjects = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await SubjectService.getAll();
      setSubjects(data || []);
    } catch (err) {
      console.error("Backend curriculum repository connection failure:", err);
      setError(
        err || "Unable to load subjects."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  // 4. TRANSACTION PIPELINE: Secure Record Eviction
  const handleDeleteSubject = async (subject) => {
    const confirmDeletion = await confirmSave({ title: "Archive subject", message: `Archive “${subject.name} (${subject.code})”?`, severity: "warning", notice: "Existing allocations, marks, and reports will remain available.", confirmLabel: "Archive" });

    if (!confirmDeletion) return;

    try {
      // Execute deletion request through the configured api gateway endpoint
      await SubjectService.delete(subject.id);
      
      // Post-eviction sequence: Clear state selection caches and refresh the active data pipeline
      setSelectedSubject(null);
      await fetchSubjects();
      showSaveSuccess(`${subject.name} was archived.`);
    } catch (err) {
      console.error("Curriculum eviction transmission error:", err);
      showError(err?.message || String(err) || "Unable to archive the subject.");
    }
  };

  // 5. Navigation Control Handlers
  const handleEditDispatch = (subject) => {
    setSelectedSubject(subject);
    setIsFormOpen(true);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      
      {/* TOP CONTROLS BAR */}
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        {hasFullAccess && <Button
          variant="contained"
          disableElevation
          startIcon={<AddIcon />}
          onClick={() => {
            setSelectedSubject(null); // Explicit reset back to null coordinates for write-only "Create" mode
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
          Add Subject
        </Button>}
      </Box>

      {/* MAIN REGISTRY WORKPLACE CARD */}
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
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
          Subjects
        </Typography>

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
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ fontWeight: 500 }}
            >
              Loading subjects...
            </Typography>
          </Box>
        )}

        {error && (
          <Box sx={{ py: 2 }}>
            <Alert
              severity="error"
              variant="filled"
              sx={{ borderRadius: "10px" }}
            >
              {error}
            </Alert>
          </Box>
        )}

        {!loading && !error && (
          <SubjectTable
            subjects={subjects}
            onEditClick={handleEditDispatch}
            onDeleteClick={handleDeleteSubject}
            canManage={hasFullAccess}
          />
        )}
      </Card>

      {/* DUAL-PURPOSE CONFIGURATION FORM DRAWER */}
      <SubjectForm
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedSubject(null);
        }}
        selectedSubject={selectedSubject}
        onSaveSuccess={fetchSubjects}
      />
    </Box>
  );
}

export default SubjectManagement;
