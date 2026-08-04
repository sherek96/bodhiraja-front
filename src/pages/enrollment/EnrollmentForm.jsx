import { useState, useEffect } from "react";
import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Alert from "@mui/material/Alert";
import Divider from "@mui/material/Divider";
import CircularProgress from "@mui/material/CircularProgress";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import Switch from "@mui/material/Switch";

import CloseIcon from "@mui/icons-material/Close";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";

const todayIso = () => new Date().toISOString().slice(0, 10);

import {
  ClassroomService,
  EnrollmentService,
  StudentService,
} from "../../services/api";
import FormValidationSummary from "../../components/FormValidationSummary";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";
import { getStudentDisplayName } from "../../utils/studentNames";

function EnrollmentForm({ open, onClose, selectedEnrollment, onSaveSuccess }) {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  const [students, setStudents] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedClassroom, setSelectedClassroom] = useState(null);
  const [enrollmentDate, setEnrollmentDate] = useState(todayIso());
  const [isActive, setIsActive] = useState(true);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = Boolean(selectedEnrollment);

  useEffect(() => {
    if (!open) return;

    if (selectedEnrollment) {
      setSelectedStudent(selectedEnrollment.student || null);
      setSelectedClassroom(selectedEnrollment.classroom || null);
      setEnrollmentDate(selectedEnrollment.enrollmentDate || todayIso());
      setIsActive(selectedEnrollment.isActive !== false);
    } else {
      setSelectedStudent(null);
      setSelectedClassroom(null);
      setEnrollmentDate(todayIso());
      setIsActive(true);
    }
    setError("");
    setFieldErrors({});
  }, [open, selectedEnrollment]);

  useEffect(() => {
    if (!open) return;

    const loadOptions = async () => {
      setLoadingOptions(true);
      try {
        const [studentData, classroomData] = await Promise.all([
          StudentService.getAll(),
          ClassroomService.getAll(),
        ]);

        setStudents((studentData || []).filter((student) => student.status === "ACTIVE"));
        setClassrooms(classroomData || []);
      } catch (err) {
        console.error("Enrollment option hydration failed:", err);
        setError("Unable to load students or classrooms.");
      } finally {
        setLoadingOptions(false);
      }
    };

    loadOptions();
  }, [open]);

  const getStudentLabel = (student) => {
    if (!student) return "";
    const code = student.admissionNo ? `[${student.admissionNo}] ` : "";
    return `${code}${getStudentDisplayName(student)}`;
  };

  const getClassroomLabel = (classroom) => {
    if (!classroom) return "";
    const year = classroom.academicYear?.name ? ` (${classroom.academicYear.name})` : "";
    return `${classroom.name || "Unnamed Classroom"}${year}`;
  };

  const validate = () => ({
    ...(!selectedStudent && { student: "Student is required." }),
    ...(!enrollmentDate && { enrollmentDate: "Enrollment date is required." }),
    ...(!selectedClassroom && { classroom: "Classroom is required." }),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    if (!(await confirmSave({ title: isEditMode ? "Confirm enrollment changes" : "Confirm student enrollment", message: "Save this student and classroom enrollment?" }))) return;

    const payload = {
      student: { id: selectedStudent.id },
      classroom: { id: selectedClassroom.id },
      enrollmentDate,
      isActive,
    };

    if (isEditMode) {
      payload.id = selectedEnrollment.id;
    }

    setIsSubmitting(true);
    try {
      await EnrollmentService.create(payload);
      if (onSaveSuccess) onSaveSuccess();
      onClose();
      showSaveSuccess(isEditMode ? "Enrollment updated successfully." : "Student enrolled successfully.");
    } catch (err) {
      setError(err.message || err || "Unable to save the enrollment record.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={isSubmitting ? null : onClose}
      slotProps={{
        paper: { sx: { width: 440, borderLeft: "1px solid #edf2f7", p: 0 } },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", p: 3, pb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <HowToRegOutlinedIcon sx={{ color: "secondary.main" }} />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {isEditMode ? "Modify Enrollment" : "Enroll Student"}
          </Typography>
        </Box>
        <IconButton onClick={onClose} disabled={isSubmitting} size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Divider />

      <Box
        component="form"
        onSubmit={handleSubmit}
        noValidate
        sx={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "space-between",
        }}
      >
        <Box sx={{ p: 3, display: "flex", flexDirection: "column", gap: 3.5 }}>
          {error && (
            <Alert severity="error" variant="standard" sx={{ borderRadius: "8px", fontSize: "13px" }}>
              {error}
            </Alert>
          )}
          <FormValidationSummary errors={fieldErrors} />

          <Autocomplete
            options={students}
            loading={loadingOptions}
            value={selectedStudent}
            onChange={(event, value) => { setSelectedStudent(value); setFieldErrors((old) => ({ ...old, student: "" })); }}
            getOptionLabel={getStudentLabel}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            disabled={isSubmitting}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Student"
                required
                size="small"
                placeholder="Select active student"
                onBlur={() => setFieldErrors((old) => ({ ...old, student: validate().student || "" }))}
                error={Boolean(fieldErrors.student)}
                helperText={fieldErrors.student}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: "8px" } }}
              />
            )}
          />

          <TextField
            label="Enrollment Date"
            type="date"
            required
            size="small"
            value={enrollmentDate}
            onChange={(event) => { setEnrollmentDate(event.target.value); setFieldErrors((old) => ({ ...old, enrollmentDate: "" })); }}
            onBlur={() => setFieldErrors((old) => ({ ...old, enrollmentDate: validate().enrollmentDate || "" }))}
            error={Boolean(fieldErrors.enrollmentDate)}
            helperText={fieldErrors.enrollmentDate}
            disabled={isSubmitting}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: "8px" } }}
          />

          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", p: 2, borderRadius: "8px", bgcolor: "#f8fafc", border: "1px solid #edf2f7" }}>
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>Active Enrollment</Typography>
              <Typography variant="caption" color="text.secondary">Inactive enrollments remain as historical records.</Typography>
            </Box>
            <Switch checked={isActive} onChange={(event) => setIsActive(event.target.checked)} disabled={isSubmitting} color="success" />
          </Box>

          <Autocomplete
            options={classrooms}
            loading={loadingOptions}
            value={selectedClassroom}
            onChange={(event, value) => { setSelectedClassroom(value); setFieldErrors((old) => ({ ...old, classroom: "" })); }}
            getOptionLabel={getClassroomLabel}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            disabled={isSubmitting}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Classroom"
                required
                size="small"
                placeholder="Select classroom"
                onBlur={() => setFieldErrors((old) => ({ ...old, classroom: validate().classroom || "" }))}
                error={Boolean(fieldErrors.classroom)}
                helperText={fieldErrors.classroom}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: "8px" } }}
              />
            )}
          />

          <Box
            sx={{
              p: 2,
              borderRadius: "8px",
              bgcolor: "rgba(242, 153, 74, 0.05)",
              border: "1px dashed rgba(242, 153, 74, 0.2)",
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: "block", mb: 0.5 }}>
              ENROLLMENT SAFETY RULE
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, color: "text.secondary" }}>
              A student can only be enrolled once within the selected classroom's academic year.
            </Typography>
          </Box>
        </Box>

        <Box sx={{ p: 3, bgcolor: "#f8fafc", borderTop: "1px solid #edf2f7", display: "flex", gap: 2 }}>
          <Button
            fullWidth
            variant="outlined"
            disabled={isSubmitting}
            onClick={onClose}
            sx={{ borderRadius: "8px", textTransform: "none", fontWeight: 600, color: "text.secondary" }}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            fullWidth
            variant="contained"
            disableElevation
            disabled={isSubmitting}
            sx={{
              borderRadius: "8px",
              textTransform: "none",
              fontWeight: 600,
              bgcolor: "secondary.main",
              "&:hover": { bgcolor: "#e08534" },
            }}
          >
            {isSubmitting ? (
              <CircularProgress size={24} sx={{ color: "white" }} />
            ) : isEditMode ? (
              "Save Modifications"
            ) : (
              "Create Enrollment"
            )}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}

export default EnrollmentForm;
