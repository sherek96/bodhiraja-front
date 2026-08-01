import React, { useEffect, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";

function AcademicYearRolloverDialog({ open, source, years, onClose, onConfirm, loading }) {
  const [targetId, setTargetId] = useState("");
  useEffect(() => { if (!open) setTargetId(""); }, [open]);
  const targets = years.filter((year) => year.status === "PLANNED" && year.id !== source?.id && year.startDate > source?.startDate);

  return (
    <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
      <DialogTitle sx={{ fontWeight: 800 }}>Copy next-year setup</DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "12px !important" }}>
        <Alert severity="info" variant="outlined">
          This copies classrooms, capacities, class teachers, subjects, and subject teachers from {source?.name}. Student enrollments are not copied.
        </Alert>
        <TextField select label="Target planned year" value={targetId} onChange={(event) => setTargetId(event.target.value)} fullWidth>
          {targets.map((year) => <MenuItem key={year.id} value={year.id}>{year.name} ({year.startDate})</MenuItem>)}
        </TextField>
        {!targets.length && <Typography variant="body2" color="text.secondary">Create a later Planned academic year before copying this setup.</Typography>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onClose} disabled={loading}>Cancel</Button>
        <Button variant="contained" onClick={() => onConfirm(Number(targetId))} disabled={!targetId || loading}>
          {loading ? "Copying..." : "Copy setup"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default AcademicYearRolloverDialog;
