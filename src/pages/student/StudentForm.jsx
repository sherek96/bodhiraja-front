import { useState, useEffect } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import Select from "@mui/material/Select";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import Autocomplete from "@mui/material/Autocomplete";
import Avatar from "@mui/material/Avatar";
import Alert from "@mui/material/Alert";
import Chip from "@mui/material/Chip";
import Switch from "@mui/material/Switch";

// Premium Modern Icons
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import ClearIcon from "@mui/icons-material/Clear";

// Centralized service connections
import { StudentService, StudentAdmissionService, GuardianService, getAssetUrl } from "../../services/api";
import { validateStudentForm } from "../../utils/validators";
import FormValidationSummary from "../../components/FormValidationSummary";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

const initialFormState = {
  fullName: "",
  studentType: "LAY", // Sensible default state
  dateOfOrdination: "",
  ordinationName: "",
  previousSchool: "",
  dob: "",
  status: "ACTIVE",
  joinDate: "",
  guardian: null, // Holds selected guardian object structure
  guardianRelationship: "OTHER",
};

function StudentForm({ open, onClose, student, onSaveSuccess }) {
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  const isEditMode = Boolean(student);

  // Core Dynamic Form States
  const [formData, setFormData] = useState(initialFormState);
  const [submitting, setSubmitting] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [profilePreview, setProfilePreview] = useState("");
  const [errors, setErrors] = useState({});

  // Dynamic Lookup Arrays
  const [guardians, setGuardians] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [admissionContext, setAdmissionContext] = useState(null);
  const [admissionContextError, setAdmissionContextError] = useState("");
  const [selectedClassroom, setSelectedClassroom] = useState(null);
  const [createUserAccount, setCreateUserAccount] = useState(false);
  const [accountUsername, setAccountUsername] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("");

  // Dynamic API Fetch Execution Loop
  useEffect(() => {
    if (!open) return;

    const hydrateStudentOptions = async () => {
      setLoadingOptions(true);
      try {
        // Fetch statuses from backend along with full list of system guardians
        const [resStatuses, resGuardians, resRelationships, resAdmissionContext] = await Promise.all([
          StudentService.getStatuses().catch(() => []),
          // Assuming GuardianService exposes an entity retrieval pattern
          GuardianService.getAll().catch(() => []), 
          StudentService.getGuardianRelationships().catch(() => []),
          isEditMode ? Promise.resolve(null) : StudentAdmissionService.getContext().catch((error) => {
            setAdmissionContextError(error?.message || String(error));
            return null;
          }),
        ]);

        setStatuses(Array.isArray(resStatuses) ? resStatuses : []);
        setGuardians(Array.isArray(resGuardians) ? resGuardians.filter((guardian) => guardian.status === "ACTIVE") : []);
        setRelationships(Array.isArray(resRelationships) ? resRelationships : []);
        setAdmissionContext(resAdmissionContext);
      } catch (err) {
        console.error("Intercepted operational dataset hydration failure:", err);
      } finally {
        setLoadingOptions(false);
      }
    };

    hydrateStudentOptions();
  }, [open, isEditMode]);

  // Sync internal state tracking when modal flags mount or change targets
  useEffect(() => {
    if (open) {
      setErrors({});
      setProfilePictureFile(null);
      setProfilePreview(getAssetUrl(student?.profilePicture));
      setAdmissionContextError("");
      setSelectedClassroom(null);
      setCreateUserAccount(false);
      setAccountUsername("");
      setTemporaryPassword("");
      if (student) {
        setFormData({
          ...student,
          studentType: student.studentType || "LAY",
          dateOfOrdination: student.dateOfOrdination || "",
          ordinationName: student.ordinationName || "",
          previousSchool: student.previousSchool || "",
          dob: student.dob || "",
          status: student.status || "ACTIVE",
          joinDate: student.joinDate || "",
          guardian: student.guardian || null,
          guardianRelationship: student.guardianRelationship || "OTHER",
        });
      } else {
        setFormData(initialFormState);
      }
    }
  }, [open, student]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "studentType" && value === "LAY" ? { ordinationName: "", dateOfOrdination: "" } : {}),
    }));
  };

  const handleGuardianChange = (event, newValue) => {
    setErrors((prev) => ({ ...prev, guardian: undefined }));
    setFormData((prev) => ({ ...prev, guardian: newValue }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateStudentForm(formData, isEditMode);
    if (!isEditMode && !selectedClassroom) validationErrors.classroom = "Select a classroom for the initial enrollment.";
    if (!isEditMode && createUserAccount && temporaryPassword.length < 8) {
      validationErrors.temporaryPassword = "Temporary password must contain at least 8 characters.";
    }
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }
    const confirmed = await confirmSave({
      title: isEditMode ? "Confirm student changes" : "Confirm student registration",
      message: isEditMode
        ? "Save the updated student details?"
        : `Create the student profile and enroll them in ${selectedClassroom?.name} for ${admissionContext?.academicYearName}?${createUserAccount ? " A login account will also be created." : ""}`,
    });
    if (!confirmed) return;
    setSubmitting(true);

    // Build standard payload relational structures
    const payload = {
      ...formData,
      // Pass the relational primary key abstraction map back to JPA
      guardian: formData.guardian ? { id: formData.guardian.id } : null,
      // Business Rule: Nullify ordination date if student is Lay
      dateOfOrdination: formData.studentType === "MONK" ? formData.dateOfOrdination : null,
      ordinationName: formData.studentType === "MONK" ? formData.ordinationName : null,
    };

    // Requirement Check: Omit status string entirely when registering fresh profiles
    if (!isEditMode) {
      delete payload.status;
    }

    try {
      let savedStudent;
      if (isEditMode) {
        savedStudent = await StudentService.update(student.id, payload);
      } else {
        const result = await StudentAdmissionService.admit({
          student: payload,
          classroomId: selectedClassroom.id,
          createUserAccount,
          username: accountUsername.trim() || null,
          temporaryPassword: createUserAccount ? temporaryPassword : null,
        });
        savedStudent = result.student;
      }

      if (profilePictureFile) await StudentService.uploadProfilePicture(savedStudent.id, profilePictureFile);

      await onSaveSuccess();
      onClose();
      showSaveSuccess(isEditMode ? "Student changes saved successfully." : "Student registered and enrolled successfully.");
    } catch (err) {
      showError(err?.message || String(err) || "Unable to save the student profile.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBlur = (event) => {
    const name = event.target.name;
    if (!name) return;
    const validationErrors = validateStudentForm(formData, isEditMode);
    setErrors((prev) => ({ ...prev, [name]: validationErrors[name] }));
  };

  // Safely evaluate visible state codes contextually during runtime execution
  const visibleStatuses = [...statuses];
  if (isEditMode && student?.status && !visibleStatuses.includes(student.status)) {
    visibleStatuses.push(student.status);
  }

  return (
    <Dialog
      open={open}
      onClose={submitting ? null : onClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: { sx: { borderRadius: "16px", p: 1 } },
      }}
    >
      <DialogTitle sx={{ fontWeight: 800, color: "primary.main", pb: 1 }}>
        {isEditMode
          ? `Modify Academic Profile: ${student?.fullName}`
          : "Register and Enroll Student"}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontWeight: 400 }}>
          {isEditMode
            ? "Update relational attributes, monastic parameters, and status flags."
            : "Create the permanent profile and initial current-year classroom enrollment in one transaction."}
        </Typography>
      </DialogTitle>

      <Box component="form" onSubmit={handleSubmit} onBlur={handleBlur} noValidate>
        <DialogContent
          dividers
          sx={{
            borderTop: "1px solid #edf2f7",
            borderBottom: "1px solid #edf2f7",
            py: 3,
          }}
        >
          {loadingOptions ? (
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", py: 6, gap: 2 }}>
              <CircularProgress color="secondary" size={32} />
              <Typography variant="body2" color="text.secondary">
                Assembling system dependency indices...
              </Typography>
            </Box>
          ) : (
            <>
            <FormValidationSummary errors={errors} />
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Avatar src={profilePreview || undefined} sx={{ width: 72, height: 72, bgcolor: "secondary.main" }}>
                    {formData.fullName?.charAt(0)?.toUpperCase() || "S"}
                  </Avatar>
                  <Button variant="outlined" component="label">
                    Choose Profile Picture
                    <input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      if (file && file.size > 5 * 1024 * 1024) { showError("Profile picture must not exceed 5 MB."); event.target.value = ""; return; }
                      setProfilePictureFile(file);
                      setProfilePreview(file ? URL.createObjectURL(file) : getAssetUrl(student?.profilePicture));
                    }} />
                  </Button>
                  <Typography variant="caption" color="text.secondary">JPG, PNG or WebP. Maximum 5 MB.</Typography>
                </Box>
              </Grid>
              
              {/* 1. System Read-Only Serial Meta Info (Edit Mode Exclusive) */}
              {isEditMode && (
                <Grid size={{ xs: 12 }}>
                  <TextField
                    label="Institutional Registration ID (Read Only)"
                    fullWidth
                    variant="filled"
                    value={formData.admissionNo || ""}
                    disabled
                  />
                </Grid>
              )}

              {/* 2. Guardian Type-to-Search Box (Placed prominently at top) */}
              <Grid size={{ xs: 12 }}>
                <Autocomplete
                  options={guardians}
                  value={formData.guardian}
                  onChange={handleGuardianChange}
                  getOptionLabel={(option) => 
                    option.fullName ? `${option.title ? option.title + ". " : ""}${option.fullName} (${option.nic || "No NIC"})` : ""
                  }
                  isOptionEqualToValue={(option, value) => option.id === value?.id}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Assigned Guardian Lookup"
                      placeholder="Type name or National ID (NIC) to narrow filter..."
                      required
                      error={Boolean(errors.guardian)}
                      helperText={errors.guardian || "Every registered individual must remain attached to an active guardian."}
                    />
                  )}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: "10px",
                    }
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth required error={Boolean(errors.guardianRelationship)}>
                  <InputLabel>Relationship to Student</InputLabel>
                  <Select name="guardianRelationship" value={formData.guardianRelationship} label="Relationship to Student" onChange={handleChange}>
                    {relationships.map((relationship) => <MenuItem key={relationship} value={relationship}>{relationship.replaceAll("_", " ")}</MenuItem>)}
                  </Select>
                  {errors.guardianRelationship && <Typography variant="caption" color="error" sx={{ ml: 1.75, mt: 0.5 }}>{errors.guardianRelationship}</Typography>}
                </FormControl>
              </Grid>

              {/* 3. Core Demographic Inputs */}
              <Grid size={{ xs: 12, sm: 8 }}>
                <TextField
                  name="fullName"
                  label="Full Registered Name"
                  fullWidth
                  required
                  value={formData.fullName}
                  onChange={handleChange}
                  sx={{ textTransform: "capitalize" }}
                  error={Boolean(errors.fullName)} helperText={errors.fullName}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  name="dob"
                  label="Date of Birth"
                  type="date"
                  fullWidth
                  required
                  value={formData.dob}
                  onChange={handleChange}
                  slotProps={{
                    inputLabel: { shrink: true },
                  }}
                  error={Boolean(errors.dob)} helperText={errors.dob}
                />
              </Grid>

              {/* 4. Student Track Selection Matrix */}
              <Grid size={{ xs: 12 }}>
                <FormControl component="fieldset">
                  <FormLabel sx={{ fontWeight: 600, fontSize: "14px", mb: 0.5 }}>Student Classification Track</FormLabel>
                  <RadioGroup
                    row
                    name="studentType"
                    value={formData.studentType}
                    onChange={handleChange}
                  >
                    <FormControlLabel value="LAY" control={<Radio color="primary" />} label="Lay Student" />
                    <FormControlLabel value="MONK" control={<Radio color="secondary" />} label="Monastic (Monk)" />
                  </RadioGroup>
                </FormControl>
              </Grid>

              {/* 5. Conditional Layout Channeling */}
              {formData.studentType === "MONK" && (
                <>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField name="ordinationName" label="Ordination Name" fullWidth required value={formData.ordinationName}
                    onChange={handleChange} error={Boolean(errors.ordinationName)} helperText={errors.ordinationName} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    name="dateOfOrdination"
                    label="Official Date of Ordination (Upasampada/Pabbajja)"
                    type="date"
                    fullWidth
                    required={formData.studentType === "MONK"}
                    value={formData.dateOfOrdination}
                    onChange={handleChange}
                    slotProps={{
                      inputLabel: { shrink: true },
                    }}
                    error={Boolean(errors.dateOfOrdination)} helperText={errors.dateOfOrdination}
                  />
                </Grid>
                </>
              )}

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField name="previousSchool" label="Previous School or Pirivena" fullWidth required
                  value={formData.previousSchool} onChange={handleChange}
                  error={Boolean(errors.previousSchool)} helperText={errors.previousSchool} />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  name="joinDate"
                  label="Institutional Admission Date"
                  type="date"
                  fullWidth
                  required
                  value={formData.joinDate}
                  onChange={handleChange}
                  slotProps={{
                    inputLabel: { shrink: true },
                    htmlInput: !isEditMode && admissionContext ? {
                      min: admissionContext.startDate,
                      max: admissionContext.endDate,
                    } : undefined,
                  }}
                  error={Boolean(errors.joinDate)} helperText={errors.joinDate}
                />
              </Grid>

              {!isEditMode && (
                <Grid size={{ xs: 12 }}>
                  <Box sx={{ p: 2.5, border: "1px solid #dce7f8", borderRadius: "14px", bgcolor: "#f8fbff" }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Initial Classroom Enrollment</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      The student profile and enrollment will be saved together. If either fails, neither record will be created.
                    </Typography>
                    {admissionContextError && <Alert severity="warning" sx={{ mb: 2 }}>{admissionContextError}</Alert>}
                    {admissionContext && <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2, flexWrap: "wrap" }}>
                      <Chip label={`Current year: ${admissionContext.academicYearName}`} color="success" size="small" />
                      <Typography variant="caption" color="text.secondary">{admissionContext.startDate} – {admissionContext.endDate}</Typography>
                    </Box>}
                    <Autocomplete
                      options={(admissionContext?.classrooms || []).filter((classroom) => classroom.availablePlaces > 0)}
                      value={selectedClassroom}
                      onChange={(event, value) => {
                        setSelectedClassroom(value);
                        setErrors((current) => ({ ...current, classroom: undefined }));
                      }}
                      getOptionLabel={(option) => `${option.name} — ${option.availablePlaces} place${option.availablePlaces === 1 ? "" : "s"} available`}
                      isOptionEqualToValue={(option, value) => option.id === value?.id}
                      disabled={!admissionContext || submitting}
                      renderInput={(params) => <TextField {...params} label="Current-Year Classroom" required
                        error={Boolean(errors.classroom)}
                        helperText={errors.classroom || (admissionContext && !admissionContext.classrooms?.length
                          ? "No active classrooms exist in the current academic year."
                          : "Only classrooms with available capacity are shown.")} />}
                    />
                    {selectedClassroom && <Box sx={{ display: "flex", gap: 1, mt: 1.5, flexWrap: "wrap" }}>
                      <Chip size="small" label={`Capacity ${selectedClassroom.capacity}`} />
                      <Chip size="small" label={`Enrolled ${selectedClassroom.enrolledStudents}`} />
                      <Chip size="small" color="success" label={`Available ${selectedClassroom.availablePlaces}`} />
                    </Box>}
                  </Box>
                </Grid>
              )}

              {!isEditMode && (
                <Grid size={{ xs: 12 }}>
                  <Box sx={{ p: 2.5, border: "1px solid #dce7f8", borderRadius: "14px" }}>
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Student Login Account</Typography>
                        <Typography variant="body2" color="text.secondary">Optional. The admission number is used as the username unless another username is entered.</Typography>
                      </Box>
                      <Switch checked={createUserAccount} onChange={(event) => setCreateUserAccount(event.target.checked)} />
                    </Box>
                    {createUserAccount && <Grid container spacing={2} sx={{ mt: 0.5 }}>
                      <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth label="Username (optional)" value={accountUsername}
                        onChange={(event) => setAccountUsername(event.target.value)} helperText="Leave empty to use the generated admission number." /></Grid>
                      <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth required type="password" label="Temporary Password"
                        value={temporaryPassword} onChange={(event) => { setTemporaryPassword(event.target.value); setErrors((current) => ({ ...current, temporaryPassword: undefined })); }}
                        error={Boolean(errors.temporaryPassword)} helperText={errors.temporaryPassword || "Minimum 8 characters. The student should change it after login."} /></Grid>
                    </Grid>}
                  </Box>
                </Grid>
              )}

              {/* 6. Lifecycle Override Field (Hidden on Create, Exposed for Maintenance) */}
              {isEditMode && (
                <Grid size={{ xs: 12 }}>
                  <FormControl fullWidth required>
                    <InputLabel>Academic Enrollment Status Override</InputLabel>
                    <Select
                      name="status"
                      value={formData.status}
                      label="Academic Enrollment Status Override"
                      onChange={handleChange}
                    >
                      {visibleStatuses.length === 0 ? (
                        <MenuItem value="" disabled>
                          No operational statuses mapped
                        </MenuItem>
                      ) : (
                        visibleStatuses.map((s) => (
                          <MenuItem key={s} value={s}>
                            {s.replace("_", " ")}
                          </MenuItem>
                        ))
                      )}
                    </Select>
                  </FormControl>
                </Grid>
              )}

            </Grid>
            </>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, gap: 1.5 }}>
          <Button
            onClick={onClose}
            disabled={submitting}
            startIcon={<ClearIcon />}
            sx={{
              borderRadius: "10px",
              textTransform: "none",
              fontWeight: 600,
              color: "text.secondary",
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={submitting || loadingOptions || (!isEditMode && !admissionContext)}
            startIcon={
              submitting ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <SaveOutlinedIcon />
              )
            }
            sx={{
              borderRadius: "10px",
              textTransform: "none",
              fontWeight: 600,
              px: 3,
              boxShadow: "none",
            }}
          >
            {submitting
              ? "Persisting..."
              : isEditMode
                ? "Commit Modifications"
                : "Register and Enroll"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default StudentForm;
