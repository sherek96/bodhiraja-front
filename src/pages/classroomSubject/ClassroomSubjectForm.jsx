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

import CloseIcon from "@mui/icons-material/Close";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";

import {
  ClassroomService,
  ClassroomSubjectService,
  AcademicYearService,
  EmployeeService,
  SubjectService,
} from "../../services/api";
import FormValidationSummary from "../../components/FormValidationSummary";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

function ClassroomSubjectForm({ open, onClose, selectedAllocation, allocations = [], onSaveSuccess }) {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  const [classrooms, setClassrooms] = useState([]);
  const [plannedYears, setPlannedYears] = useState([]);
  const [selectedYear, setSelectedYear] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [selectedClassroom, setSelectedClassroom] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = Boolean(selectedAllocation);

  const availableSubjects = subjects.filter((subject) => {
    if (!selectedClassroom) return true;

    return !allocations.some((allocation) =>
      allocation.classroom?.id === selectedClassroom.id
      && allocation.subject?.id === subject.id
      && allocation.id !== selectedAllocation?.id
      && allocation.isActive !== false
    );
  });

  useEffect(() => {
    if (!open) return;

    if (selectedAllocation) {
      setSelectedYear(selectedAllocation.classroom?.academicYear || null);
      setSelectedClassroom(selectedAllocation.classroom || null);
      setSelectedSubject(selectedAllocation.subject || null);
      setSelectedTeacher(selectedAllocation.teacher || null);
    } else {
      setSelectedYear(null);
      setSelectedClassroom(null);
      setSelectedSubject(null);
      setSelectedTeacher(null);
    }
    setError("");
    setFieldErrors({});
  }, [open, selectedAllocation]);

  useEffect(() => {
    if (!open) return;

    const loadOptions = async () => {
      setLoadingOptions(true);
      try {
        const [yearData, classroomData, subjectData, employeeData] = await Promise.all([
          AcademicYearService.getSummaries(),
          ClassroomService.getAll(),
          SubjectService.getAll(),
          EmployeeService.getAll(),
        ]);
        const availableYears = (yearData || []).filter((year) => year.status === "PLANNED");
        const editableClassrooms = (classroomData || []).filter((classroom) =>
          classroom.status === "PLANNED" && classroom.academicYear?.status === "PLANNED");
        setPlannedYears(availableYears);
        setClassrooms(editableClassrooms);
        setSelectedYear((current) => current
          || availableYears.find((year) => year.id === selectedAllocation?.classroom?.academicYear?.id)
          || availableYears[0]
          || null);
        setSubjects((subjectData || []).filter((subject) => (subject.status || "ACTIVE") === "ACTIVE"));
        setTeachers((employeeData || []).filter((employee) => employee.status === "ACTIVE" || employee.status === "ON_LEAVE"));
      } catch (err) {
        console.error("Classroom subject option hydration failed:", err);
        setError(err.message || "Unable to load planned classrooms, subjects, or teachers.");
      } finally {
        setLoadingOptions(false);
      }
    };

    loadOptions();
  }, [open, selectedAllocation]);

  const getTeacherLabel = (teacher) => {
    if (!teacher) return "";
    const title = teacher.title ? `${teacher.title}. ` : "";
    const code = teacher.empNo ? ` (${teacher.empNo})` : "";
    return `${title}${teacher.fullName || "Unnamed Teacher"}${code}`;
  };

  const validate = () => ({
    ...(!selectedYear && { academicYear: "A planned academic year is required." }),
    ...(!selectedClassroom && { classroom: "Classroom is required." }),
    ...(!selectedSubject && { subject: "Subject is required." }),
    ...(!selectedTeacher && { teacher: "Subject teacher is required." }),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    if (!(await confirmSave({ title: isEditMode ? "Confirm allocation changes" : "Confirm subject allocation", message: "Save this classroom, subject, and teacher assignment?" }))) return;

    const payload = {
      classroom: { id: selectedClassroom.id },
      subject: { id: selectedSubject.id },
      teacher: { id: selectedTeacher.id },
    };

    if (isEditMode) {
      payload.id = selectedAllocation.id;
    }

    setIsSubmitting(true);
    try {
      await ClassroomSubjectService.create(payload);
      if (onSaveSuccess) await onSaveSuccess();
      onClose();
      showSaveSuccess(isEditMode ? "Subject allocation updated successfully." : "Subject allocated successfully.");
    } catch (err) {
      setError(err.message || err || "Unable to save the classroom subject allocation.");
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
          <AutoStoriesOutlinedIcon sx={{ color: "secondary.main" }} />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {isEditMode ? "Modify Allocation" : "Assign Subject"}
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
            options={plannedYears}
            loading={loadingOptions}
            value={selectedYear}
            onChange={(event, value) => {
              setSelectedYear(value);
              setSelectedClassroom(null);
              setSelectedSubject(null);
              setFieldErrors((old) => ({ ...old, academicYear: "", classroom: "" }));
            }}
            getOptionLabel={(option) => option?.name || ""}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            disabled={isSubmitting || isEditMode}
            renderInput={(params) => (
              <TextField {...params} label="Planned Academic Year" required size="small"
                error={Boolean(fieldErrors.academicYear)}
                helperText={fieldErrors.academicYear || (!loadingOptions && !plannedYears.length
                  ? "Create a planned academic year first."
                  : "Select the year whose classroom structure you are preparing.")} />
            )}
          />

          <Autocomplete
            options={classrooms.filter((classroom) => classroom.academicYear?.id === selectedYear?.id)}
            loading={loadingOptions}
            value={selectedClassroom}
            onChange={(event, value) => {
              setSelectedClassroom(value);
              setSelectedSubject(null);
              setFieldErrors((old) => ({ ...old, classroom: "", subject: "" }));
            }}
            getOptionLabel={(option) => option?.name || ""}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            disabled={isSubmitting || !selectedYear}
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

          <Autocomplete
            options={availableSubjects}
            loading={loadingOptions}
            value={selectedSubject}
            onChange={(event, value) => { setSelectedSubject(value); setFieldErrors((old) => ({ ...old, subject: "" })); }}
            getOptionLabel={(option) => {
              if (!option) return "";
              return option.code ? `${option.name} (${option.code})` : option.name || "";
            }}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            disabled={isSubmitting || !selectedClassroom}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Subject"
                required
                size="small"
                placeholder="Select subject"
                onBlur={() => setFieldErrors((old) => ({ ...old, subject: validate().subject || "" }))}
                error={Boolean(fieldErrors.subject)}
                helperText={fieldErrors.subject || (selectedClassroom && !availableSubjects.length
                  ? "All active subjects are already allocated to this classroom."
                  : "Subjects already allocated to this classroom are hidden.")}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: "8px" } }}
              />
            )}
          />

          <Autocomplete
            options={teachers}
            loading={loadingOptions}
            value={selectedTeacher}
            onChange={(event, value) => { setSelectedTeacher(value); setFieldErrors((old) => ({ ...old, teacher: "" })); }}
            getOptionLabel={getTeacherLabel}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            disabled={isSubmitting}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Subject Teacher"
                required
                size="small"
                placeholder="Select teacher"
                onBlur={() => setFieldErrors((old) => ({ ...old, teacher: validate().teacher || "" }))}
                error={Boolean(fieldErrors.teacher)}
                helperText={fieldErrors.teacher}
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
              ALLOCATION SAFETY RULE
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, color: "text.secondary" }}>
              Subject allocations are prepared while the academic year is Planned. They become read-only when the year is made Current.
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
              "Create Allocation"
            )}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}

export default ClassroomSubjectForm;
