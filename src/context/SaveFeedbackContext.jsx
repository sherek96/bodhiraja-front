import React, { createContext, useContext, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";

const SaveFeedbackContext = createContext(null);

export function SaveFeedbackProvider({ children }) {
  const [confirmation, setConfirmation] = useState(null);
  const [success, setSuccess] = useState("");
  const [failure, setFailure] = useState("");
  const resolverRef = useRef(null);

  const confirmSave = ({ title = "Confirm save", message = "Please confirm that you want to save these details.", severity = "info", confirmLabel = "Confirm save", notice } = {}) =>
    new Promise((resolve) => {
      resolverRef.current = resolve;
      setConfirmation({ title, message, severity, confirmLabel, notice });
    });

  const closeConfirmation = (accepted) => {
    resolverRef.current?.(accepted);
    resolverRef.current = null;
    setConfirmation(null);
  };

  const showSaveSuccess = (message = "Saved successfully.") => setSuccess(message);
  const showError = (message = "The operation could not be completed.") => setFailure(message);

  return (
    <SaveFeedbackContext.Provider value={{ confirmSave, showSaveSuccess, showError }}>
      {children}

      <Dialog
        open={Boolean(confirmation)}
        onClose={() => closeConfirmation(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{ paper: { sx: { borderRadius: "16px", p: 0.5 } } }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: "primary.main", pb: 1 }}>
          {confirmation?.title}
        </DialogTitle>
        <DialogContent>
          <Alert severity={confirmation?.severity || "info"} variant="outlined" sx={{ mb: 2 }}>
            {confirmation?.notice || "Review the details before continuing."}
          </Alert>
          <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "pre-line" }}>
            {confirmation?.message}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button color="inherit" onClick={() => closeConfirmation(false)} sx={{ textTransform: "none", fontWeight: 700 }}>
            Go back
          </Button>
          <Button variant="contained" onClick={() => closeConfirmation(true)} sx={{ textTransform: "none", fontWeight: 700, boxShadow: "none" }}>
            {confirmation?.confirmLabel || "Confirm save"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(success)}
        autoHideDuration={4500}
        onClose={() => setSuccess("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity="success" variant="filled" onClose={() => setSuccess("")} sx={{ minWidth: 300, boxShadow: "0 12px 32px rgba(15, 23, 42, 0.16)" }}>
          {success}
        </Alert>
      </Snackbar>
      <Snackbar open={Boolean(failure)} autoHideDuration={6000} onClose={() => setFailure("")} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
        <Alert severity="error" variant="filled" onClose={() => setFailure("")} sx={{ minWidth: 300, boxShadow: "0 12px 32px rgba(15, 23, 42, 0.16)" }}>
          {failure}
        </Alert>
      </Snackbar>
    </SaveFeedbackContext.Provider>
  );
}

export function useSaveFeedback() {
  const context = useContext(SaveFeedbackContext);
  if (!context) throw new Error("useSaveFeedback must be used inside SaveFeedbackProvider.");
  return context;
}
