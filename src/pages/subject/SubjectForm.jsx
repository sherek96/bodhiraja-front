import React, { useState, useEffect } from "react";
import Drawer from "@mui/material/Drawer";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import TextField from "@mui/material/TextField";
import Alert from "@mui/material/Alert";
import MenuItem from "@mui/material/MenuItem";

// Premium Modern UI Icons
import CloseIcon from "@mui/icons-material/Close";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";

// Centralized service gateway connection
import { SubjectService } from "../../services/api";
import FormValidationSummary from "../../components/FormValidationSummary";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

const drawerWidth = 440; // Preserves structural alignment consistency across all modules

function SubjectForm({ open, onClose, selectedSubject, onSaveSuccess }) {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  // 1. Form Core Operational States
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [status, setStatus] = useState("ACTIVE");
  
  // 2. Interface Lifecycle States
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Polymorphic Pipeline: Sync or reset states whenever drawer lifecycle boundaries transition
  useEffect(() => {
    if (open) {
      if (selectedSubject) {
        // Edit Mode: Hydrate inputs with existing database record parameters
        setName(selectedSubject.name || "");
        setCode(selectedSubject.code || "");
        setStatus(selectedSubject.status || "ACTIVE");
      } else {
        // Create Mode: Establish clean baseline conditions
        resetForm();
      }
    } else {
      resetForm();
    }
  }, [open, selectedSubject]);

  const resetForm = () => {
    setName("");
    setCode("");
    setStatus("ACTIVE");
    setFormError("");
    setFieldErrors({});
    setSubmitting(false);
  };

  const validate = () => ({
    ...(!name.trim() && { name: "Subject name is required." }),
    ...(!code.trim() && { code: "Catalog code is required." }),
  });

  // Payload Validation & Transaction Processing
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    // Enforce localized structural requirements prior to hitting the network wire
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    if (!(await confirmSave({ title: selectedSubject ? "Confirm subject changes" : "Confirm subject registration", message: selectedSubject ? "Save the updated subject details?" : "Create this subject?" }))) return;

    // Map payload mapping parameters. Notice how we inject the 'id' parameter 
    // dynamically if we are currently executing a modification task.
    const payload = {
      name: name.trim(),
      code: code.trim().toUpperCase(), // Normalizes codes to uppercase automatically (e.g., PALI101)
      status,
      ...(selectedSubject && { id: selectedSubject.id }) 
    };

    setSubmitting(true);
    try {
      // Spring Boot @PostMapping processes both saves and updates symmetrically via Hibernate merges
      await SubjectService.create(payload);
      
      if (onSaveSuccess) onSaveSuccess();
      onClose();
      showSaveSuccess(selectedSubject ? "Subject changes saved successfully." : "Subject created successfully.");
    } catch (err) {
      // Direct extraction of unique constraint error messages thrown from SubjectServiceImpl
      setFormError(err || "An operational failure occurred during curriculum serialization routing.");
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
            {selectedSubject ? "Modify Subject Specification" : "Register New Subject"}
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

          {/* Curriculum Mapping Inputs */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
              <MenuBookOutlinedIcon color="primary" sx={{ fontSize: 18 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "primary.main" }}>
                Curriculum Identity Profiles
              </Typography>
            </Box>

            <TextField
              label="Subject Name"
              required
              variant="outlined"
              size="small"
              placeholder="e.g., Pali Language, Buddhist Culture"
              fullWidth
              value={name}
              onChange={(e) => { setName(e.target.value); setFieldErrors((old) => ({ ...old, name: "" })); }}
              onBlur={() => setFieldErrors((old) => ({ ...old, name: validate().name || "" }))}
              error={Boolean(fieldErrors.name)}
              helperText={fieldErrors.name}
            />

            {selectedSubject && (
              <TextField
                select
                label="Subject Status"
                size="small"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="INACTIVE">Inactive</MenuItem>
              </TextField>
            )}

            <TextField
              label="Catalog Code"
              required
              variant="outlined"
              size="small"
              placeholder="e.g., PALI101, BUDD204"
              fullWidth
              value={code}
              onChange={(e) => { setCode(e.target.value); setFieldErrors((old) => ({ ...old, code: "" })); }}
              onBlur={() => setFieldErrors((old) => ({ ...old, code: validate().code || "" }))}
              error={Boolean(fieldErrors.code)}
              helperText={fieldErrors.code}
              slotProps={{
                htmlInput: { style: { textTransform: "uppercase" } }
              }}
            />
          </Box>

          <Divider />

          {/* Context Advisory Tag */}
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", px: 1 }}>
            Notice: Modifying curriculum details here dynamically cascades updates across relevant academic registries, grade sheets, and course maps processing this identifier string.
          </Typography>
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
            {submitting ? "Routing..." : selectedSubject ? "Save Modifications" : "Provision Subject"}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}

export default SubjectForm;
