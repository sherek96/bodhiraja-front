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
import { SubjectService } from "../../services/api";

// Child Components
import SubjectTable from "./SubjectTable";
import SubjectForm from "./SubjectForm";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";

function SubjectManagement() {
  const { user } = useAuth();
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
        err || "Failed to establish a secure connection to the Spring Boot curriculum provider."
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
    const confirmDeletion = window.confirm(
      `Archive "${subject.name} (${subject.code})"? It will become read-only, while existing allocations, marks, and reports remain available.`
    );

    if (!confirmDeletion) return;

    try {
      // Execute deletion request through the configured api gateway endpoint
      await SubjectService.delete(subject.id);
      
      // Post-eviction sequence: Clear state selection caches and refresh the active data pipeline
      setSelectedSubject(null);
      await fetchSubjects();
    } catch (err) {
      console.error("Curriculum eviction transmission error:", err);
      alert(`System Repository Error: ${err}`);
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
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchSubjects}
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
        </Button>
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
          Curriculum Master Registry Catalog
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
              Streaming curriculum partitions from master data core...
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
              {error} — Verify Authorization headers, unique field configurations, or Spring Boot service logs.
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
