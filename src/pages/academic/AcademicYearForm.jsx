import React, { useEffect, useState } from "react";
import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Alert from "@mui/material/Alert";
import CloseIcon from "@mui/icons-material/Close";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import { AcademicYearService } from "../../services/api";
import FormValidationSummary from "../../components/FormValidationSummary";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

const drawerWidth = 440;

function AcademicYearForm({ open, onClose, onSaveSuccess, academicYear }) {
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  const editing = Boolean(academicYear?.id);
  const archived = academicYear?.status === "ARCHIVED";
  const [values, setValues] = useState({ name: "", startDate: "", endDate: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setValues({
        name: academicYear?.name || "",
        startDate: academicYear?.startDate || "",
        endDate: academicYear?.endDate || "",
      });
      setFieldErrors({});
      setFormError("");
    }
  }, [open, academicYear]);

  const validate = () => {
    const errors = {};
    if (!values.name.trim()) errors.name = "Academic year label is required.";
    if (!values.startDate) errors.startDate = "Start date is required.";
    if (!values.endDate) errors.endDate = "End date is required.";
    if (values.startDate && values.endDate && values.endDate <= values.startDate) {
      errors.endDate = "End date must be later than the start date.";
    }
    return errors;
  };

  const update = (field) => (event) => {
    setValues((old) => ({ ...old, [field]: event.target.value }));
    setFieldErrors((old) => ({ ...old, [field]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length || archived) return;
    const confirmed = await confirmSave({
      title: editing ? "Confirm academic year changes" : "Create academic year",
      message: editing
        ? `Save the updated dates and name for ${academicYear.name}? Lifecycle changes are handled from the academic-year table.`
        : "Create this year as Planned? It can be made Current after its setup is complete.",
      confirmLabel: editing ? "Save changes" : "Create year",
    });
    if (!confirmed) return;

    setSubmitting(true);
    setFormError("");
    try {
      await AcademicYearService.create({ ...values, name: values.name.trim(), id: academicYear?.id });
      await onSaveSuccess?.();
      onClose();
      showSaveSuccess(editing ? "Academic year updated successfully." : "Planned academic year created successfully.");
    } catch (error) {
      const message = error?.message || String(error) || "Unable to save the academic year.";
      setFormError(message);
      showError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer anchor="right" open={open} onClose={onClose} sx={{ width: drawerWidth, flexShrink: 0,
      "& .MuiDrawer-paper": { width: drawerWidth, boxSizing: "border-box" } }}>
      <Box component="form" onSubmit={handleSubmit} sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 3, py: 2, borderBottom: "1px solid #edf2f7" }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "primary.main" }}>
            {editing ? `Edit ${academicYear.name}` : "Add Academic Year"}
          </Typography>
          <IconButton onClick={onClose} size="small"><CloseIcon fontSize="small" /></IconButton>
        </Box>
        <Box sx={{ flex: 1, overflowY: "auto", p: 3, display: "flex", flexDirection: "column", gap: 3 }}>
          {archived && <Alert severity="warning">Archived academic years are read-only and cannot be edited.</Alert>}
          {formError && <Alert severity="error">{formError}</Alert>}
          <FormValidationSummary errors={fieldErrors} />
          <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
            <CalendarTodayOutlinedIcon color="primary" fontSize="small" />
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Timeline details</Typography>
          </Box>
          <TextField label="Academic Year Label" required size="small" value={values.name} onChange={update("name")}
            error={Boolean(fieldErrors.name)} helperText={fieldErrors.name} disabled={archived} />
          <TextField label="Start Date" type="date" required size="small" value={values.startDate} onChange={update("startDate")}
            error={Boolean(fieldErrors.startDate)} helperText={fieldErrors.startDate} disabled={archived} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField label="End Date" type="date" required size="small" value={values.endDate} onChange={update("endDate")}
            error={Boolean(fieldErrors.endDate)} helperText={fieldErrors.endDate} disabled={archived} slotProps={{ inputLabel: { shrink: true } }} />
          <Alert severity="info" variant="outlined">
            New years start as Planned. Use the table actions to make a year Current, close it, archive it, or copy its setup.
          </Alert>
        </Box>
        <Box sx={{ p: 2.5, borderTop: "1px solid #edf2f7", display: "flex", gap: 2 }}>
          <Button variant="outlined" color="inherit" fullWidth onClick={onClose} disabled={submitting} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button type="submit" variant="contained" fullWidth disabled={submitting || archived} startIcon={<SaveOutlinedIcon />} sx={{ textTransform: "none" }}>
            {submitting ? "Saving..." : editing ? "Save changes" : "Create planned year"}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}

export default AcademicYearForm;
