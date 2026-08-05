import React, { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";

import { EnrollmentService } from "../../services/api";
import EnrollmentTable from "./EnrollmentTable";
import EnrollmentForm from "./EnrollmentForm";
import { getStudentDisplayName } from "../../utils/studentNames";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

function EnrollmentManagement() {
  const { user } = useAuth();
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  const hasFullAccess = canManage(user?.roles, "Enrollments");
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const fetchEnrollments = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await EnrollmentService.getAll();
      setEnrollments(data || []);
    } catch (err) {
      console.error("Enrollment registry stream failed:", err);
      setError(
        err.message ||
          err ||
          "Unable to load enrollments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEnrollments();
  }, []);

  const handleDeleteEnrollment = async (enrollment) => {
    const studentName = getStudentDisplayName(enrollment.student, "this student");
    const classroomName = enrollment.classroom?.name || "this classroom";
    const confirmDeletion = await confirmSave({ title: "Withdraw enrollment", message: `Withdraw ${studentName} from ${classroomName}?`, severity: "warning", notice: "The enrollment and its academic history will be retained.", confirmLabel: "Withdraw" });

    if (!confirmDeletion) return;

    try {
      await EnrollmentService.delete(enrollment.id);
      setSelectedEnrollment(null);
      await fetchEnrollments();
      showSaveSuccess(`${studentName} was withdrawn from ${classroomName}.`);
    } catch (err) {
      console.error("Enrollment cancellation failed:", err);
      showError(err?.message || String(err) || "Unable to withdraw the enrollment.");
    }
  };

  const handleEditDispatch = (enrollment) => {
    setSelectedEnrollment(enrollment);
    setIsFormOpen(true);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        {hasFullAccess && <Button
          variant="contained"
          disableElevation
          startIcon={<AddIcon />}
          onClick={() => {
            setSelectedEnrollment(null);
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
          Enroll Student
        </Button>}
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
            Student Enrollment Registry
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.5 }}>
            Bind students to classrooms for the classroom academic year context.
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
              Loading enrollments...
            </Typography>
          </Box>
        )}

        {error && (
          <Box sx={{ py: 2 }}>
            <Alert severity="error" variant="filled" sx={{ borderRadius: "10px" }}>
              {error} — Verify student and classroom records are available.
            </Alert>
          </Box>
        )}

        {!loading && !error && (
          <EnrollmentTable
            enrollments={enrollments}
            onEditClick={handleEditDispatch}
            onDeleteClick={handleDeleteEnrollment}
            canManage={hasFullAccess}
          />
        )}
      </Card>

      <EnrollmentForm
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedEnrollment(null);
        }}
        selectedEnrollment={selectedEnrollment}
        onSaveSuccess={fetchEnrollments}
      />
    </Box>
  );
}

export default EnrollmentManagement;
