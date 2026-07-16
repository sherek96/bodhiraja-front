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
import Avatar from "@mui/material/Avatar";
import FormHelperText from "@mui/material/FormHelperText";
import Chip from "@mui/material/Chip";

// Premium Modern Icons
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import ClearIcon from "@mui/icons-material/Clear";

import { GuardianService, getAssetUrl } from "../../services/api";
import { parseSriLankanNic, validateGuardianForm } from "../../utils/validators";
import FormValidationSummary from "../../components/FormValidationSummary";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

const initialFormState = {
  title: "",
  fullName: "",
  nic: "",
  dob: "",
  gender: "",
  phonePrimary: "",
  whatsappNumber: "",
  email: "",
  address: "",
  status: "ACTIVE",
};

function GuardianForm({ open, onClose, guardian, onSaveSuccess }) {
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  const isEditMode = Boolean(guardian);

  const [formData, setFormData] = useState(initialFormState);
  const [submitting, setSubmitting] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [statuses, setStatuses] = useState([]);
  const [genders, setGenders] = useState([]);
  const [titles, setTitles] = useState([]);
  const [errors, setErrors] = useState({});
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [profilePreview, setProfilePreview] = useState("");
  const [fileError, setFileError] = useState("");

  useEffect(() => {
    if (!open) return;

    const hydrateGuardianStatuses = async () => {
      setLoadingOptions(true);
      try {
        const [resStatuses, resGenders, resTitles] = await Promise.all([
          GuardianService.getStatuses().catch(() => []),
          GuardianService.getGenders().catch(() => []),
          GuardianService.getTitles().catch(() => []),
        ]);
        setStatuses(Array.isArray(resStatuses) ? resStatuses : []);
        setGenders(Array.isArray(resGenders) ? resGenders : []);
        setTitles(Array.isArray(resTitles) ? resTitles : []);
      } catch (err) {
        console.error("Intercepted operational dataset hydration failure:", err);
      } finally {
        setLoadingOptions(false);
      }
    };

    hydrateGuardianStatuses();
  }, [open]);

  useEffect(() => {
    if (open) {
      setErrors({});
      setProfilePictureFile(null);
      setFileError("");
      setProfilePreview(getAssetUrl(guardian?.profilePicture));
      if (guardian) {
        setFormData({
          ...guardian,
          whatsappNumber: guardian.whatsappNumber || "",
          email: guardian.email || "",
          address: guardian.address || "",
          status: guardian.status || "ACTIVE",
          dob: guardian.dob || "",
          gender: guardian.gender || "",
        });
      } else {
        setFormData(initialFormState);
      }
    }
  }, [open, guardian]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    if (name === "nic") {
      const nicData = parseSriLankanNic(value);
      const inferredDob = nicData ? [nicData.birthdate.getFullYear(), String(nicData.birthdate.getMonth() + 1).padStart(2, "0"), String(nicData.birthdate.getDate()).padStart(2, "0")].join("-") : "";
      setFormData((prev) => ({ ...prev, nic: value, dob: inferredDob || prev.dob, gender: nicData?.gender || prev.gender }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateGuardianForm(formData, isEditMode);
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }
    const confirmed = await confirmSave({
      title: isEditMode ? "Confirm guardian changes" : "Confirm guardian registration",
      message: isEditMode ? "Save the updated guardian details?" : "Create this guardian profile?",
    });
    if (!confirmed) return;
    setSubmitting(true);

    const payload = {
      ...formData,
      fullName: formData.fullName.trim().replace(/\s+/g, " "), nic: formData.nic.trim().toUpperCase(),
      phonePrimary: formData.phonePrimary.replace(/\D/g, ""),
      whatsappNumber: formData.whatsappNumber.replace(/\D/g, ""), email: formData.email.trim().toLowerCase(),
      address: formData.address.trim().replace(/\s+/g, " "),
    };

    // Business Rule Compliance: Strip status out completely during new insertions
    if (!isEditMode) {
      delete payload.status;
    }

    try {
      let savedGuardian;
      if (isEditMode) {
        savedGuardian = await GuardianService.update(guardian.id, payload);
      } else {
        savedGuardian = await GuardianService.create(payload);
      }

      if (profilePictureFile) await GuardianService.uploadProfilePicture(savedGuardian.id, profilePictureFile);

      await onSaveSuccess();
      onClose();
      showSaveSuccess(isEditMode ? "Guardian changes saved successfully." : "Guardian registered successfully.");
    } catch (err) {
      showError(err?.message || String(err) || "Unable to save the guardian profile.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleBlur = (event) => {
    const name = event.target.name;
    if (!name) return;
    const validationErrors = validateGuardianForm(formData, isEditMode);
    setErrors((prev) => ({ ...prev, [name]: validationErrors[name] }));
  };

  const visibleStatuses = guardian?.status === "INACTIVE" ? [...statuses] : statuses.filter((status) => status !== "INACTIVE");
  if (isEditMode && guardian?.status && !visibleStatuses.includes(guardian.status)) {
    visibleStatuses.push(guardian.status);
  }
  const nicMetadata = parseSriLankanNic(formData.nic);
  const nicFormat = /^\d{12}$/.test(formData.nic?.trim() || "") ? "New 12-digit NIC" : /^\d{9}[vVxX]$/.test(formData.nic?.trim() || "") ? "Legacy NIC" : "";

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
        {isEditMode ? `Modify Guardian Profile: ${guardian?.fullName}` : "Register New Security Guardian"}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontWeight: 400 }}>
          {isEditMode 
            ? "Update relational addresses, active lines, and dependency status flags." 
            : "Establish a parent or guardian record inside the institutional pool."}
        </Typography>
      </DialogTitle>

      <Box component="form" onSubmit={handleSubmit} onBlur={handleBlur} noValidate>
        <DialogContent dividers sx={{ borderTop: "1px solid #edf2f7", borderBottom: "1px solid #edf2f7", py: 3 }}>
          {loadingOptions ? (
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", py: 6, gap: 2 }}>
              <CircularProgress color="secondary" size={32} />
              <Typography variant="body2" color="text.secondary">Assembling enum specifications...</Typography>
            </Box>
          ) : (
            <>
            <FormValidationSummary errors={errors} />
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Avatar src={profilePreview || undefined} sx={{ width: 72, height: 72, bgcolor: "secondary.main" }}>
                    {formData.fullName?.charAt(0)?.toUpperCase() || "G"}
                  </Avatar>
                  <Button variant="outlined" component="label">
                    Choose Profile Picture
                    <input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      if (file && file.size > 5 * 1024 * 1024) { setFileError("Profile picture must not exceed 5 MB."); event.target.value = ""; return; }
                      setFileError("");
                      setProfilePictureFile(file);
                      setProfilePreview(file ? URL.createObjectURL(file) : getAssetUrl(guardian?.profilePicture));
                    }} />
                  </Button>
                  <Typography variant="caption" color={fileError ? "error" : "text.secondary"}>{fileError || "JPG, PNG or WebP. Maximum 5 MB."}</Typography>
                </Box>
              </Grid>
              
              {/* Honorific Selector */}
              <Grid size={{ xs: 12, sm: 3 }}>
                <FormControl fullWidth required error={Boolean(errors.title)}>
                  <InputLabel>Title</InputLabel>
                  <Select name="title" value={formData.title} label="Title" onChange={handleChange}>
                    {titles.map((t) => (
                      <MenuItem key={t} value={t}>{t}</MenuItem>
                    ))}
                  </Select>
                  {errors.title && <FormHelperText>{errors.title}</FormHelperText>}
                </FormControl>
              </Grid>

              {/* Full Name */}
              <Grid size={{ xs: 12, sm: 9 }}>
                <TextField
                  name="fullName"
                  label="Full Legal Name"
                  fullWidth
                  required
                  value={formData.fullName}
                  onChange={handleChange}
                  sx={{ textTransform: "capitalize" }}
                  error={Boolean(errors.fullName)} helperText={errors.fullName}
                />
              </Grid>

              {/* National Identity Verification */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  name="nic"
                  label="National ID Card Number (NIC)"
                  fullWidth
                  required
                  value={formData.nic}
                  onChange={handleChange}
                  slotProps={{ htmlInput: { style: { fontFamily: "monospace" } } }}
                  error={Boolean(errors.nic)}
                  helperText={errors.nic}
                />
                {nicMetadata && <Chip size="small" color="success" label={`NIC verified · ${nicFormat}`} sx={{ mt: 1 }} />}
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField name="dob" label="Date of Birth" type="date" fullWidth required value={formData.dob} onChange={handleChange}
                  error={Boolean(errors.dob)} helperText={errors.dob || "Automatically inferred from a valid NIC."}
                  slotProps={{ inputLabel: { shrink: true }, htmlInput: { readOnly: Boolean(nicMetadata) } }} />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth required error={Boolean(errors.gender)}>
                  <InputLabel>Gender</InputLabel>
                  <Select name="gender" value={formData.gender} label="Gender" onChange={handleChange} disabled={Boolean(nicMetadata)}>
                    {genders.map((gender) => <MenuItem key={gender} value={gender}>{gender}</MenuItem>)}
                  </Select>
                  {errors.gender && <FormHelperText>{errors.gender}</FormHelperText>}
                </FormControl>
              </Grid>

              {/* Primary Contact Details */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  name="phonePrimary"
                  label="Primary Phone Mobile"
                  fullWidth
                  required
                  value={formData.phonePrimary}
                  onChange={handleChange}
                  slotProps={{ htmlInput: { style: { fontFamily: "monospace" } } }}
                  error={Boolean(errors.phonePrimary)} helperText={errors.phonePrimary}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}><TextField name="whatsappNumber" label="WhatsApp Number (Optional)" fullWidth value={formData.whatsappNumber} onChange={handleChange} error={Boolean(errors.whatsappNumber)} helperText={errors.whatsappNumber} /></Grid>
              <Grid size={{ xs: 12, sm: 6 }}><TextField name="email" label="Email Address (Optional)" type="email" fullWidth value={formData.email} onChange={handleChange} error={Boolean(errors.email)} helperText={errors.email} /></Grid>

              {/* Operational Status Override (Edit Mode Exclusive) */}
              {isEditMode && (
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth required>
                    <InputLabel>Profile Operational Status</InputLabel>
                    <Select name="status" value={formData.status} label="Profile Operational Status" onChange={handleChange}>
                      {visibleStatuses.map((s) => (
                        <MenuItem key={s} value={s}>{s}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              )}

              {/* Physical Address Footprint */}
              <Grid size={{ xs: 12 }}>
                <TextField
                  name="address"
                  label="Permanent Residential Address"
                  fullWidth
                  multiline
                  rows={2}
                  required
                  value={formData.address}
                  onChange={handleChange}
                  error={Boolean(errors.address)} helperText={errors.address}
                />
              </Grid>
            </Grid>
            </>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, gap: 1.5 }}>
          <Button onClick={onClose} disabled={submitting} startIcon={<ClearIcon />} sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600, color: "text.secondary" }}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" color="primary" disabled={submitting || loadingOptions} startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <SaveOutlinedIcon />} sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600, px: 3, boxShadow: "none" }}>
            {submitting ? "Persisting..." : isEditMode ? "Save Modifications" : "Confirm Registration"}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default GuardianForm;
