import React, { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";

import { ClassroomSubjectService } from "../../services/api";
import ClassroomSubjectTable from "./ClassroomSubjectTable";
import ClassroomSubjectForm from "./ClassroomSubjectForm";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

function ClassroomSubjectManagement() {
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  const [allocations, setAllocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedAllocation, setSelectedAllocation] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const fetchAllocations = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ClassroomSubjectService.getAll();
      setAllocations(data || []);
    } catch (err) {
      console.error("Classroom subject allocation stream failed:", err);
      setError(
        err.message ||
          err ||
          "Failed to load classroom subject allocations from the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllocations();
  }, []);

  const handleDeleteAllocation = async (allocation) => {
    const classroomName = allocation.classroom?.name || "this classroom";
    const subjectName = allocation.subject?.name || "this subject";
    const confirmDeletion = await confirmSave({ title: "Remove subject allocation", message: `Remove ${subjectName} from ${classroomName}?`, severity: "warning", confirmLabel: "Remove" });

    if (!confirmDeletion) return;

    try {
      await ClassroomSubjectService.delete(allocation.id);
      setSelectedAllocation(null);
      await fetchAllocations();
      showSaveSuccess(`${subjectName} was removed from ${classroomName}.`);
    } catch (err) {
      console.error("Classroom subject deallocation failed:", err);
      showError(err?.message || String(err) || "Unable to remove the subject allocation.");
    }
  };

  const handleEditDispatch = (allocation) => {
    setSelectedAllocation(allocation);
    setIsFormOpen(true);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        <Button
          variant="contained"
          disableElevation
          startIcon={<AddIcon />}
          onClick={() => {
            setSelectedAllocation(null);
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
          Assign Subject
        </Button>
      </Box>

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
            Classroom Subject Allocation Matrix
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.5 }}>
            Bind subjects and responsible teachers to classroom containers.
          </Typography>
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
              Loading subject allocations...
            </Typography>
          </Box>
        )}

        {error && (
          <Box sx={{ py: 2 }}>
            <Alert severity="error" variant="filled" sx={{ borderRadius: "10px" }}>
              {error} — Verify classroom, subject, and teacher records are available.
            </Alert>
          </Box>
        )}

        {!loading && !error && (
          <ClassroomSubjectTable
            allocations={allocations}
            onEditClick={handleEditDispatch}
            onDeleteClick={handleDeleteAllocation}
          />
        )}
      </Card>

      <ClassroomSubjectForm
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedAllocation(null);
        }}
        selectedAllocation={selectedAllocation}
        allocations={allocations}
        onSaveSuccess={fetchAllocations}
      />
    </Box>
  );
}

export default ClassroomSubjectManagement;
