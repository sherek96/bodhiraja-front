import React, { useState, useEffect } from "react";
import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import TextField from "@mui/material/TextField";
import Switch from "@mui/material/Switch";
import Alert from "@mui/material/Alert";

// Premium Modern UI Icons
import CloseIcon from "@mui/icons-material/Close";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";

// Centralized service gateway connection
import { AcademicYearService } from "../../services/api";
import FormValidationSummary from "../../components/FormValidationSummary";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

const drawerWidth = 440; // Identical spacing blueprint to preserve structural uniformity

function AcademicYearForm({ open, onClose, onSaveSuccess }) {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  // 1. Form Core Operational States
  const [yearName, setYearName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isCurrent, setIsCurrent] = useState(false);
  
  // 2. Interface Lifecycle States
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Clear state parameters whenever drawer visibility transitions out
  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open]);

  const resetForm = () => {
    setYearName("");
    setStartDate("");
    setEndDate("");
    setIsCurrent(false);
    setFormError("");
    setFieldErrors({});
    setSubmitting(false);
  };

  const validate = () => {
    const errors = {};
    if (!yearName.trim()) errors.yearName = "Academic year label is required.";
    if (!startDate) errors.startDate = "Start date is required.";
    if (!endDate) errors.endDate = "End date is required.";
    if (startDate && endDate && endDate <= startDate) errors.endDate = "End date must be later than the start date.";
    return errors;
  };

  // Payload Validation & Submission Processing
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    if (!(await confirmSave({ title: "Confirm academic year", message: "Create this academic year and apply its timeline settings?" }))) return;

    // Map Entity Payload matching Spring Boot serialization criteria
    const payload = {
      name: yearName.trim(),
      startDate,
      endDate,
      isCurrent: isCurrent,
    };

    setSubmitting(true);
    try {
      await AcademicYearService.create(payload);
      
      if (onSaveSuccess) onSaveSuccess();
      onClose();
      showSaveSuccess("Academic year created successfully.");
    } catch (err) {
      setFormError(err.response?.data || err.message || "An error occurred during transaction routing.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        "& .MuiDrawer-paper": {
          width: drawerWidth,
          boxSizing: "border-box",
          borderLeft: "1px solid #edf2f7",
          display: "flex",
          flexDirection: "column",
          height: "100vh",
        },
      }}
    >
      {/* FORM CORE WRAPPER */}
      <Box
        component="form"
        onSubmit={handleSubmit}
        noValidate
        sx={{ display: "flex", flexDirection: "column", height: "100%" }}
      >
        {/* HEADER BLOCK */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 3,
            py: 2,
            borderBottom: "1px solid #edf2f7",
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "primary.main" }}>
            Initialize Academic Calendar Window
          </Typography>
          <IconButton onClick={onClose} size="small" sx={{ color: "text.secondary" }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* SCROLLABLE FORM BODY WORKSPACE */}
        <Box sx={{ flex: 1, overflowY: "auto", p: 3, display: "flex", flexDirection: "column", gap: 3.5 }}>
          {formError && (
            <Alert severity="error" sx={{ borderRadius: "8px", fontWeight: 500 }}>
              {formError}
            </Alert>
          )}
          <FormValidationSummary errors={fieldErrors} />

          {/* Core Configuration Parameters */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
              <CalendarTodayOutlinedIcon color="primary" sx={{ fontSize: 18 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "primary.main" }}>
                Timeline Parameters
              </Typography>
            </Box>

            <TextField
              label="Academic Year Label"
              required
              variant="outlined"
              size="small"
              placeholder="e.g., 2026, 2027"
              fullWidth
              value={yearName}
              onChange={(e) => { setYearName(e.target.value); setFieldErrors((old) => ({ ...old, yearName: "" })); }}
              onBlur={() => setFieldErrors((old) => ({ ...old, yearName: validate().yearName || "" }))}
              error={Boolean(fieldErrors.yearName)}
              helperText={fieldErrors.yearName}
            />

            <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
              <TextField
                label="Start Date"
                type="date"
                required
                size="small"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setFieldErrors((old) => ({ ...old, startDate: "", endDate: "" })); }}
                onBlur={() => setFieldErrors((old) => ({ ...old, startDate: validate().startDate || "", endDate: validate().endDate || old.endDate }))}
                error={Boolean(fieldErrors.startDate)}
                helperText={fieldErrors.startDate}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                label="End Date"
                type="date"
                required
                size="small"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setFieldErrors((old) => ({ ...old, endDate: "" })); }}
                onBlur={() => setFieldErrors((old) => ({ ...old, endDate: validate().endDate || "" }))}
                error={Boolean(fieldErrors.endDate)}
                helperText={fieldErrors.endDate}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Box>
          </Box>

          <Divider />

          {/* System Timeline Active Lifecycle Control */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              bgcolor: "#f8fafc",
              p: 2,
              borderRadius: "12px",
              border: "1px solid #edf2f7"
            }}
          >
            <Box sx={{ pr: 2 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: "text.primary" }}>
                Set as Current Timeline Context
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Flip to instantly activate this year configuration across global system operational pipelines.
              </Typography>
            </Box>
            <Switch
              checked={isCurrent}
              onChange={(e) => setIsCurrent(e.target.checked)}
              color="success"
            />
          </Box>
        </Box>

        {/* FIXED ACTION STICKY FORM FOOTER */}
        <Box
          sx={{
            p: 2.5,
            borderTop: "1px solid #edf2f7",
            display: "flex",
            gap: 2,
            bgcolor: "white",
          }}
        >
          <Button
            variant="outlined"
            color="inherit"
            fullWidth
            onClick={onClose}
            disabled={submitting}
            sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600, py: 1.2 }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            disabled={submitting}
            startIcon={<SaveOutlinedIcon />}
            sx={{
              bgcolor: "primary.main",
              color: "white",
              borderRadius: "10px",
              textTransform: "none",
              fontWeight: 600,
              py: 1.2,
              boxShadow: "none",
              "&:hover": { bgcolor: "#1a202c", boxShadow: "none" },
            }}
          >
            {submitting ? "Routing..." : "Provision Window"}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}

export default AcademicYearForm;
