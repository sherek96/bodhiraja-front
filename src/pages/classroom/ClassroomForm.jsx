import { useState, useEffect } from "react";
import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Alert from "@mui/material/Alert";
import Divider from "@mui/material/Divider";
import CircularProgress from "@mui/material/CircularProgress";
import Autocomplete from "@mui/material/Autocomplete";

// Modern Minimalist Icons
import CloseIcon from "@mui/icons-material/Close";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";

import { ClassroomService, EmployeeService } from "../../services/api";
import FormValidationSummary from "../../components/FormValidationSummary";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

function ClassroomForm({ open, onClose, selectedClassroom, activeYear, classrooms = [], onSaveSuccess }) {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  // 1. Local UI State Variables
  const [name, setName] = useState("");
  const [capacity, setCapacity] = useState(40);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [teacherOptions, setTeacherOptions] = useState([]);
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = Boolean(selectedClassroom);

  // 2. Lifecycle Sync: Populates the form when an edit operation is dispatched
  useEffect(() => {
    if (open) {
      if (selectedClassroom) {
        setName(selectedClassroom.name || "");
        setCapacity(selectedClassroom.capacity || 40);
        setSelectedTeacher(selectedClassroom.classTeacher || null);
      } else {
        setName(""); // Fresh clean slate for new entries
        setCapacity(40);
        setSelectedTeacher(null);
      }
      setError("");
      setFieldErrors({});
    }
  }, [open, selectedClassroom]);

  useEffect(() => {
    if (!open) return;

    const loadTeachers = async () => {
      setIsLoadingTeachers(true);
      try {
        const employees = await EmployeeService.getAll();
        const assignedTeacherIds = new Set(
          classrooms
            .filter((classroom) => classroom.id !== selectedClassroom?.id)
            .map((classroom) => classroom.classTeacher?.id)
            .filter(Boolean),
        );
        setTeacherOptions(
          (employees || []).filter(
            (employee) => employee.status !== "TERMINATED" && !assignedTeacherIds.has(employee.id),
          ),
        );
      } catch (err) {
        console.error("Teacher option hydration failed:", err);
        setError("Unable to load teacher list. Please reload and try again.");
      } finally {
        setIsLoadingTeachers(false);
      }
    };

    loadTeachers();
  }, [open, classrooms, selectedClassroom]);

  const validate = () => ({
    ...(!name.trim() && { name: "Classroom name is required." }),
    ...((!capacity || Number(capacity) < 1 || Number(capacity) > 500) && { capacity: "Capacity must be between 1 and 500." }),
    ...(!selectedTeacher && { teacher: "Class teacher is required." }),
  });

  // 3. Operational Pipeline: Form Submission Handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const errors = validate();
    if (!isEditMode && (!activeYear?.id || activeYear.status !== "PLANNED")) {
      setError("Select a planned academic year before creating a classroom.");
      return;
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    if (!(await confirmSave({ title: isEditMode ? "Confirm classroom changes" : "Confirm classroom allocation", message: isEditMode ? "Save this classroom and teacher assignment?" : "Create this classroom and assign the selected teacher?" }))) return;
    setIsSubmitting(true);

    // Build the payload mapping structure to mirror your Spring Boot model
    const payload = {
      name: name.trim(),
      capacity: Number(capacity),
      classTeacher: { id: selectedTeacher.id },
      academicYear: { id: isEditMode ? selectedClassroom.academicYear.id : activeYear.id },
    };

    // Append the primary key if we are mutating an existing record
    if (isEditMode) {
      payload.id = selectedClassroom.id;
    }

    try {
      await ClassroomService.create(payload);
      await onSaveSuccess(); // Trigger parent workspace reload
      onClose();       // Collapse the drawer smoothly
      showSaveSuccess(isEditMode ? "Classroom changes saved successfully." : "Classroom created successfully.");
    } catch (err) {
      console.error("Classroom submission transmission blocked:", err);
      // Catch validation exceptions thrown from your ClassroomServiceImpl guardrails
      setError(err.message || "An error occurred while saving the classroom configuration.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={isSubmitting ? null : onClose} // Prevent accidental close during data writes
      slotProps={{
        paper: { sx: { width: 400, borderLeft: "1px solid #edf2f7", p: 0 } },
      }}
    >
      {/* DRAWER PANEL HEADER CONTAINER */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", p: 3, pb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <MeetingRoomOutlinedIcon sx={{ color: "secondary.main" }} />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {isEditMode ? "Modify Classroom" : "Allocate Classroom"}
          </Typography>
        </Box>
        <IconButton onClick={onClose} disabled={isSubmitting} size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      <Divider />

      {/* INTERACTIVE FORM SCROLL AREA */}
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
        {/* INPUT LAYOUT CONTROLS */}
        <Box sx={{ p: 3, display: "flex", flexDirection: "column", gap: 3.5 }}>
          {error && (
            <Alert severity="error" variant="standard" sx={{ borderRadius: "8px", fontSize: "13px" }}>
              {error}
            </Alert>
          )}
          <FormValidationSummary errors={fieldErrors} />

          {/* CLASSROOM SPECIFICATION TEXT INPUT */}
          <TextField
            label="Classroom Name"
            required
            autoFocus // Automatically grabs focus inside the portal layout to stop the aria-hidden console alert
            variant="outlined"
            size="small"
            placeholder="e.g., Grade 10 - A, Hall 03 B"
            fullWidth
            disabled={isSubmitting}
            value={name}
            onChange={(e) => { setName(e.target.value); setFieldErrors((old) => ({ ...old, name: "" })); }}
            onBlur={() => setFieldErrors((old) => ({ ...old, name: validate().name || "" }))}
            error={Boolean(fieldErrors.name)}
            helperText={fieldErrors.name}
            sx={{
              "& .MuiOutlinedInput-root": { borderRadius: "8px" },
            }}
          />

          <TextField
            label="Student Capacity"
            type="number"
            required
            size="small"
            fullWidth
            disabled={isSubmitting}
            value={capacity}
            onChange={(event) => { setCapacity(event.target.value); setFieldErrors((old) => ({ ...old, capacity: "" })); }}
            onBlur={() => setFieldErrors((old) => ({ ...old, capacity: validate().capacity || "" }))}
            error={Boolean(fieldErrors.capacity)}
            helperText={fieldErrors.capacity || "Maximum number of students for this classroom."}
            slotProps={{ htmlInput: { min: 1, max: 500 } }}
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: "8px" } }}
          />

          <Autocomplete
            options={teacherOptions}
            loading={isLoadingTeachers}
            value={selectedTeacher}
            onChange={(event, value) => { setSelectedTeacher(value); setFieldErrors((old) => ({ ...old, teacher: "" })); }}
            getOptionLabel={(option) => {
              if (!option) return "";
              const title = option.title ? `${option.title}. ` : "";
              const code = option.empNo ? ` (${option.empNo})` : "";
              return `${title}${option.fullName || "Unnamed Teacher"}${code}`;
            }}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            disabled={isSubmitting}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Class Teacher"
                required
                size="small"
                placeholder="Select the assigned teacher"
                onBlur={() => setFieldErrors((old) => ({ ...old, teacher: validate().teacher || "" }))}
                error={Boolean(fieldErrors.teacher)}
                helperText={fieldErrors.teacher}
                sx={{
                  "& .MuiOutlinedInput-root": { borderRadius: "8px" },
                }}
              />
            )}
          />

          {/* TEMPORAL CONTEXT LOCK BOX */}
          <Box
            sx={{
              p: 2,
              borderRadius: "8px",
              bgcolor: "rgba(242, 153, 74, 0.05)",
              border: "1px dashed rgba(242, 153, 74, 0.2)",
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: "block", mb: 0.5 }}>
              BOUNDING ACADEMIC CYCLE CONTEXT
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, color: "secondary.main" }}>
              {isEditMode ? selectedClassroom.academicYear?.name : activeYear?.name}
            </Typography>
          </Box>
        </Box>

        {/* BOTTOM ACTION BAR HOUSING */}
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
              "Provision Room"
            )}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}

export default ClassroomForm;
