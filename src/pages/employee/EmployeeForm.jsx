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
import Avatar from "@mui/material/Avatar";
import FormHelperText from "@mui/material/FormHelperText"; // Added for structural dropdown validation
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import ClearIcon from "@mui/icons-material/Clear";

// Centralized service connection and frontend validator engine
import { EmployeeService, getAssetUrl } from "../../services/api";
import { parseSriLankanNic, validateEmployeeForm } from "../../utils/validators";
import FormValidationSummary from "../../components/FormValidationSummary";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

const initialFormState = {
  title: "",
  fullName: "",
  nic: "",
  dob: "",
  designation: { id: "" },
  teacherGrade: "",
  status: "",
  joinDate: "",
  phonePrimary: "",
  phoneSecondary: "",
  email: "",
  address: "",
};

function EmployeeForm({ open, onClose, employee, onSaveSuccess }) {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  const isEditMode = Boolean(employee);

  // Core Dynamic Form States
  const [formData, setFormData] = useState(initialFormState);
  const [errors, setErrors] = useState({}); // Tracking dictionary for input alerts
  const [submitting, setSubmitting] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [profilePreview, setProfilePreview] = useState("");

  // Dropdown option states
  const [titles, setTitles] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [teacherGrades, setTeacherGrades] = useState([]);
  const [statuses, setStatuses] = useState([]);

  // Dynamic API Fetch utilizing our Service Engine
  useEffect(() => {
    if (!open) return;

    const hydrateDropdownOptions = async () => {
      setLoadingOptions(true);
      try {
        const [resTitles, resDesignations, resGrades, resStatuses] =
          await Promise.all([
            EmployeeService.getTitles().catch(() => []),
            EmployeeService.getDesignations().catch(() => []),
            EmployeeService.getTeacherGrades().catch(() => []),
            EmployeeService.getStatuses().catch(() => []),
          ]);

        setTitles(Array.isArray(resTitles) ? resTitles : []);
        setDesignations(Array.isArray(resDesignations) ? resDesignations : []);
        setTeacherGrades(Array.isArray(resGrades) ? resGrades : []);
        setStatuses(Array.isArray(resStatuses) ? resStatuses : []);
      } catch (err) {
        console.error("Intercepted option mapping failure:", err);
      } finally {
        setLoadingOptions(false);
      }
    };

    hydrateDropdownOptions();
  }, [open]);

  // Sync state values and wipe old errors when modal opens or shifts profiles
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setProfilePictureFile(null);
      setProfilePreview(getAssetUrl(employee?.profilePicture));
      setErrors({}); // Complete safety flush of old warning state indicators
      if (employee) {
        setFormData({
          ...employee,
          designation: employee.designation
            ? { id: employee.designation.id }
            : { id: "" },
          teacherGrade: employee.teacherGrade
            ? typeof employee.teacherGrade === "object"
              ? employee.teacherGrade.name
              : employee.teacherGrade
            : "",
          status: employee.status || "",
          dob: employee.dob || "",
          joinDate: employee.joinDate || "",
          phoneSecondary: employee.phoneSecondary || "",
          email: employee.email || "",
          address: employee.address || "",
        });
      } else {
        setFormData(initialFormState);
      }
    }
  }, [open, employee]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    // --- UX UPGRADE: Real-time Error Clearance ---
    // Identify which key in the error object matches this target element input
    const errorTargetKey = name === "designationId" ? "designation" : name;
    if (errors[errorTargetKey]) {
      setErrors((prev) => {
        const structuralCopy = { ...prev };
        delete structuralCopy[errorTargetKey];
        return structuralCopy;
      });
    }

    if (name === "nic") {
      const nicMetadata = parseSriLankanNic(value);
      const inferredDob = nicMetadata
        ? [
            nicMetadata.birthdate.getFullYear(),
            String(nicMetadata.birthdate.getMonth() + 1).padStart(2, "0"),
            String(nicMetadata.birthdate.getDate()).padStart(2, "0"),
          ].join("-")
        : "";

      setFormData((prev) => ({ ...prev, nic: value, dob: inferredDob || prev.dob }));
      if (nicMetadata?.gender === "FEMALE") {
        setErrors((prev) => ({
          ...prev,
          nic: "This ID belongs to a female. Check the ID again.",
        }));
      }
    } else if (name === "designationId") {
      setFormData((prev) => ({ ...prev, designation: { id: value } }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

   const clientValidationErrors = validateEmployeeForm(formData, isEditMode);
    if (Object.keys(clientValidationErrors).length > 0) {
      setErrors(clientValidationErrors);
      return; // Absolute termination of submission loop
    }

    const confirmed = await confirmSave({
      title: isEditMode ? "Confirm employee changes" : "Confirm employee registration",
      message: isEditMode ? "Save the updated employee details?" : "Create this employee profile?",
    });
    if (!confirmed) return;

    setSubmitting(true);

    const payload = {
      ...formData,
      designation: formData.designation.id
        ? { id: parseInt(formData.designation.id, 10) }
        : null,
      teacherGrade: formData.teacherGrade || null,
    };

    if (!isEditMode) {
      delete payload.status;
    }

    console.log("🚀 [Form Submission] Outgoing Payload Details:", payload);

    try {
      let savedEmployee;
      if (isEditMode) {
        savedEmployee = await EmployeeService.update(employee.id, payload);
      } else {
        savedEmployee = await EmployeeService.create(payload);
      }

      if (profilePictureFile) {
        await EmployeeService.uploadProfilePicture(savedEmployee.id, profilePictureFile);
      }

      await onSaveSuccess();
      onClose();
      showSaveSuccess(isEditMode ? "Employee changes saved successfully." : "Employee registered successfully.");
    } catch (err) {
      console.error("❌ [Server Response Error] Full Wrapper Object:", err);

      if (err.response) {
        console.error(
          "🔥 [Spring Boot Detailed Diagnostic]:",
          err.response.data,
        );
      }
      // --- 2. SERVER SIDE EXCEPTION INTERCEPTION MATRIX ---
      const serverErrorMessage = String(err);
      const incomingServerErrors = {};

      if (serverErrorMessage.includes("belongs to a female")) {
        incomingServerErrors.nic =
          "This ID belongs to a female. Check the ID again.";
      } else if (serverErrorMessage.includes("Date of birth")) {
        incomingServerErrors.dob = serverErrorMessage
          .replace("Error:", "")
          .trim();
      } else if (serverErrorMessage.includes("Duplicate NIC")) {
        incomingServerErrors.nic =
          "Database Conflict: This National ID is already assigned to an active staff profile.";
      } else if (serverErrorMessage.includes("Duplicate Phone Number")) {
        incomingServerErrors.phonePrimary =
          "Database Conflict: This primary mobile number is already taken.";
      } else if (serverErrorMessage.includes("Duplicate Email")) {
        incomingServerErrors.email =
          "Database Conflict: This email address is already logged on another institutional profile.";
      } else if (serverErrorMessage.includes("already exists")) {
        // Captures Spring Boot structural role constraints dynamically (e.g., Active Principal counts)
        const cleanMessage = serverErrorMessage
          .replace("Runtime Exception:", "")
          .replace("Error:", "")
          .trim();
        incomingServerErrors.designation = cleanMessage;
      } else if (serverErrorMessage.toLowerCase().includes("profile picture")) {
        incomingServerErrors.profilePicture = serverErrorMessage
          .replace("Error:", "")
          .trim();
      } else {
        // Fallback safety route if exception breaks unmapped system logic
        alert(`System Submission Failure: ${err}`);
      }

      setErrors(incomingServerErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBlur = (event) => {
    const rawName = event.target.name;
    if (!rawName) return;
    const name = rawName === "designationId" ? "designation" : rawName;
    const validationErrors = validateEmployeeForm(formData, isEditMode);
    setErrors((prev) => ({ ...prev, [name]: validationErrors[name] }));
  };

  const visibleStatuses = [...statuses];
  if (
    isEditMode &&
    employee?.status === "TERMINATED" &&
    !visibleStatuses.includes("TERMINATED")
  ) {
    visibleStatuses.push("TERMINATED");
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
          ? `Modify Profile: ${employee?.fullName}`
          : "Register New Institutional Profile"}
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 0.5, fontWeight: 400 }}
        >
          {isEditMode
            ? "Update historical registry metrics and classifications."
            : "Add a new member to the core institution system."}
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
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                py: 6,
                gap: 2,
              }}
            >
              <CircularProgress color="secondary" size={32} />
              <Typography variant="body2" color="text.secondary">
                Hydrating institutional API arrays...
              </Typography>
            </Box>
          ) : (
            <>
            <FormValidationSummary errors={errors} />
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Avatar
                    src={profilePreview || undefined}
                    sx={{ width: 72, height: 72, bgcolor: "secondary.main" }}
                  >
                    {formData.fullName?.charAt(0)?.toUpperCase() || "E"}
                  </Avatar>
                  <Button variant="outlined" component="label">
                    Choose Profile Picture
                    <input
                      hidden
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => {
                        const file = event.target.files?.[0] || null;
                        if (file && file.size > 5 * 1024 * 1024) {
                          setErrors((prev) => ({ ...prev, profilePicture: "Profile picture must not exceed 5 MB." }));
                          event.target.value = "";
                          return;
                        }
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next.profilePicture;
                          return next;
                        });
                        setProfilePictureFile(file);
                        setProfilePreview(file ? URL.createObjectURL(file) : "");
                      }}
                    />
                  </Button>
                  <Typography variant="caption" color="text.secondary">
                    JPG, PNG or WebP. Maximum 5 MB.
                  </Typography>
                </Box>
                {errors.profilePicture && (
                  <FormHelperText error>{errors.profilePicture}</FormHelperText>
                )}
              </Grid>
              {isEditMode && (
                <Grid size={{ xs: 12 }}>
                  <TextField
                    label="System Serial ID (Read Only)"
                    fullWidth
                    variant="filled"
                    value={formData.empNo || ""}
                    disabled
                  />
                </Grid>
              )}

              {/* Title Input Dropdown */}
              <Grid size={{ xs: 12, sm: 3 }}>
                <FormControl fullWidth required error={Boolean(errors.title)}>
                  <InputLabel>Title</InputLabel>
                  <Select
                    name="title"
                    value={formData.title}
                    label="Title"
                    onChange={handleChange}
                  >
                    {titles.length === 0 ? (
                      <MenuItem value="" disabled>
                        No titles loaded
                      </MenuItem>
                    ) : (
                      titles.map((t) => (
                        <MenuItem key={t} value={t}>
                          {t}
                        </MenuItem>
                      ))
                    )}
                  </Select>
                  {errors.title && (
                    <FormHelperText>{errors.title}</FormHelperText>
                  )}
                </FormControl>
              </Grid>

              {/* Full Official Name */}
              <Grid size={{ xs: 12, sm: 9 }}>
                <TextField
                  name="fullName"
                  label="Full Official Name"
                  fullWidth
                  required
                  value={formData.fullName}
                  onChange={handleChange}
                  error={Boolean(errors.fullName)}
                  helperText={errors.fullName}
                />
              </Grid>

              {/* National Identity Card (NIC) */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  name="nic"
                  label="National ID Card Number (NIC)"
                  fullWidth
                  required
                  value={formData.nic}
                  onChange={handleChange}
                  error={Boolean(errors.nic)}
                  helperText={errors.nic}
                  slotProps={{
                    htmlInput: { style: { fontFamily: "monospace" } },
                  }}
                />
              </Grid>

              {/* Date of Birth */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  name="dob"
                  label="Date of Birth"
                  type="date"
                  fullWidth
                  required
                  value={formData.dob}
                  onChange={handleChange}
                  error={Boolean(errors.dob)}
                  helperText={errors.dob || "Automatically inferred from a valid NIC."}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>

              {/* Designation Input Dropdown */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl
                  fullWidth
                  required
                  error={Boolean(errors.designation)}
                >
                  <InputLabel>Institutional Designation</InputLabel>
                  <Select
                    name="designationId"
                    value={formData.designation.id}
                    label="Institutional Designation"
                    onChange={handleChange}
                  >
                    {designations.length === 0 ? (
                      <MenuItem value="" disabled>
                        No designations found
                      </MenuItem>
                    ) : (
                      designations.map((d) => (
                        <MenuItem key={d.id} value={d.id}>
                          {d.name}
                        </MenuItem>
                      ))
                    )}
                  </Select>
                  {errors.designation && (
                    <FormHelperText>{errors.designation}</FormHelperText>
                  )}
                </FormControl>
              </Grid>

              {/* Teacher Grade Selection */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth error={Boolean(errors.teacherGrade)}>
                  <InputLabel>Teacher Grade </InputLabel>
                  <Select
                    name="teacherGrade"
                    value={formData.teacherGrade}
                    label="Teacher Grade"
                    onChange={handleChange}
                    required
                  >
                    {teacherGrades.length === 0 ? (
                      <MenuItem value="" disabled>
                        No grades loaded
                      </MenuItem>
                    ) : (
                      teacherGrades.map((g) => (
                        <MenuItem key={g.name} value={g.name}>
                          {g.displayName}
                        </MenuItem>
                      ))
                    )}
                  </Select>
                  {errors.teacherGrade && (
                    <FormHelperText>{errors.teacherGrade}</FormHelperText>
                  )}
                </FormControl>
              </Grid>

              {/* Appointment Date */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  name="joinDate"
                  label="Official Appointment Date"
                  type="date"
                  fullWidth
                  required
                  value={formData.joinDate}
                  onChange={handleChange}
                  error={Boolean(errors.joinDate)}
                  helperText={errors.joinDate}
                  slotProps={{
                    inputLabel: { shrink: true },
                  }}
                />
              </Grid>

              {/* Operational Status (Edit Mode Only) */}
              {isEditMode && (
                <Grid size={{ xs: 12 }}>
                  <FormControl
                    fullWidth
                    required
                    error={Boolean(errors.status)}
                  >
                    <InputLabel>Operational Status Override</InputLabel>
                    <Select
                      name="status"
                      value={formData.status}
                      label="Operational Status Override"
                      onChange={handleChange}
                    >
                      {visibleStatuses.length === 0 ? (
                        <MenuItem value="" disabled>
                          No statuses loaded
                        </MenuItem>
                      ) : (
                        visibleStatuses.map((s) => (
                          <MenuItem
                            key={s}
                            value={s}
                            disabled={s === "TERMINATED"}
                          >
                            {s}
                          </MenuItem>
                        ))
                      )}
                    </Select>
                    {errors.status && (
                      <FormHelperText>{errors.status}</FormHelperText>
                    )}
                  </FormControl>
                </Grid>
              )}

              {/* Primary Contact Mobile */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  name="phonePrimary"
                  label="Primary Contact Mobile"
                  fullWidth
                  required
                  value={formData.phonePrimary}
                  onChange={handleChange}
                  error={Boolean(errors.phonePrimary)}
                  helperText={errors.phonePrimary}
                />
              </Grid>

              {/* Secondary Contact Mobile */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  name="phoneSecondary"
                  label="WhatsApp Number (Optional)"
                  fullWidth
                  value={formData.phoneSecondary}
                  onChange={handleChange}
                  error={Boolean(errors.phoneSecondary)}
                  helperText={errors.phoneSecondary}
                />
              </Grid>

              {/* Email Address */}
              <Grid size={{ xs: 12 }}>
                <TextField
                  name="email"
                  label="Official Email Core Address"
                  type="email"
                  fullWidth
                  required
                  value={formData.email}
                  onChange={handleChange}
                  error={Boolean(errors.email)}
                  helperText={errors.email}
                />
              </Grid>

              {/* Residential Physical Address */}
              <Grid size={{ xs: 12 }}>
                <TextField
                  name="address"
                  label="Residential Physical Address"
                  fullWidth
                  multiline
                  rows={2}
                  required
                  value={formData.address}
                  onChange={handleChange}
                  error={Boolean(errors.address)}
                  helperText={errors.address}
                />
              </Grid>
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
                ? "Save Modifications"
                : "Confirm Registration"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default EmployeeForm;
