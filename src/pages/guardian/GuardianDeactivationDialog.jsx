import { useEffect, useState } from "react";
import { Alert, Autocomplete, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField, Typography } from "@mui/material";
import { StudentService } from "../../services/api";

export default function GuardianDeactivationDialog({ guardian, affectedStudents = [], guardians = [], saving, onClose, onConfirm }) {
  const [replacement, setReplacement] = useState(null);
  const [relationship, setRelationship] = useState("");
  const [relationships, setRelationships] = useState([]);
  const needsReassignment = affectedStudents.length > 0;

  useEffect(() => {
    if (!guardian) return;
    setReplacement(null); setRelationship("");
    StudentService.getGuardianRelationships().then((data) => setRelationships(data || [])).catch(() => setRelationships([]));
  }, [guardian]);

  return <Dialog open={Boolean(guardian)} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
    <DialogTitle fontWeight={800}>Deactivate guardian</DialogTitle>
    <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "12px !important" }}>
      <Alert severity={needsReassignment ? "warning" : "info"}>
        {needsReassignment
          ? `${guardian?.fullName} is the only guardian for ${affectedStudents.length} active student${affectedStudents.length === 1 ? "" : "s"}. Select a replacement before continuing.`
          : `${guardian?.fullName} has no active students requiring reassignment.`}
      </Alert>
      {needsReassignment && <>
        <Box>
          <Typography variant="subtitle2" fontWeight={800} mb={1}>Affected students</Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {affectedStudents.map((student) => <Box key={student.id} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, p: 1.25, border: "1px solid #edf2f7", borderRadius: "10px" }}>
              <Box><Typography variant="body2" fontWeight={700}>{student.fullName}</Typography><Typography variant="caption" color="text.secondary">{student.admissionNo}</Typography></Box>
            </Box>)}
          </Box>
        </Box>
        <Alert severity="error" variant="outlined">Deactivation is blocked until an active replacement guardian and the new relationship are selected.</Alert>
        <Autocomplete options={guardians.filter((item) => item.id !== guardian?.id && item.status === "ACTIVE")} value={replacement} onChange={(event, value) => setReplacement(value)} getOptionLabel={(item) => `${item.fullName} (${item.nic || "No NIC"})`} isOptionEqualToValue={(option, value) => option.id === value.id} renderInput={(params) => <TextField {...params} required label="Replacement guardian" helperText="All affected active students will be reassigned." />} />
        <TextField select required label="New relationship to students" value={relationship} onChange={(event) => setRelationship(event.target.value)}>
          {relationships.map((item) => <MenuItem key={item} value={item}>{item.replaceAll("_", " ")}</MenuItem>)}
        </TextField>
      </>}
      <Typography variant="body2" color="text.secondary">The guardian profile will become inactive. Reassignment and deactivation are saved as one transaction.</Typography>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2.5 }}><Button onClick={onClose} disabled={saving}>Cancel</Button><Button color="error" variant="contained" disabled={saving || (needsReassignment && (!replacement || !relationship))} onClick={() => onConfirm(needsReassignment ? { replacementGuardianId: replacement.id, replacementRelationship: relationship } : {})}>{saving ? "Deactivating…" : "Deactivate guardian"}</Button></DialogActions>
  </Dialog>;
}
