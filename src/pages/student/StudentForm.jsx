import React, { useState, useEffect } from "react";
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

// Premium Modern Icons
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import ClearIcon from "@mui/icons-material/Clear";

// Centralized service connections
import { StudentService, GuardianService, getAssetUrl } from "../../services/api";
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

  // Dynamic API Fetch Execution Loop
  useEffect(() => {
    if (!open) return;

    const hydrateStudentOptions = async () => {
      setLoadingOptions(true);
      try {
        // Fetch statuses from backend along with full list of system guardians
        const [resStatuses, resGuardians, resRelationships] = await Promise.all([
          StudentService.getStatuses().catch(() => []),
          // Assuming GuardianService exposes an entity retrieval pattern
          GuardianService.getAll().catch(() => []), 
          StudentService.getGuardianRelationships().catch(() => []),
        ]);

        setStatuses(Array.isArray(resStatuses) ? resStatuses : []);
        setGuardians(Array.isArray(resGuardians) ? resGuardians.filter((guardian) => guardian.status === "ACTIVE") : []);
        setRelationships(Array.isArray(resRelationships) ? resRelationships : []);
      } catch (err) {
        console.error("Intercepted operational dataset hydration failure:", err);
      } finally {
        setLoadingOptions(false);
      }
    };

    hydrateStudentOptions();
  }, [open]);

  // Sync internal state tracking when modal flags mount or change targets
  useEffect(() => {
    if (open) {
      setErrors({});
      setProfilePictureFile(null);
      setProfilePreview(getAssetUrl(student?.profilePicture));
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
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }
    const confirmed = await confirmSave({
      title: isEditMode ? "Confirm student changes" : "Confirm student registration",
      message: isEditMode ? "Save the updated student details?" : "Create this student profile?",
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
        savedStudent = await StudentService.create(payload);
      }

      if (profilePictureFile) await StudentService.uploadProfilePicture(savedStudent.id, profilePictureFile);

      await onSaveSuccess();
      onClose();
      showSaveSuccess(isEditMode ? "Student changes saved successfully." : "Student registered successfully.");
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
          : "Enroll New Student Profile"}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontWeight: 400 }}>
          {isEditMode
            ? "Update relational attributes, monastic parameters, and status flags."
            : "Register a student and attach their corresponding security guardian."}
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
                  }}
                  error={Boolean(errors.joinDate)} helperText={errors.joinDate}
                />
              </Grid>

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
            disabled={submitting || loadingOptions}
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
                : "Complete Enrollment"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default StudentForm;
