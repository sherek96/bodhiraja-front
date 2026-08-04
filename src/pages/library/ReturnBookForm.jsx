import { useMemo, useState } from "react";
import { Alert, Box, Button, CircularProgress, Drawer, IconButton, TextField, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { fineFor, memberName } from "./libraryUtils";

const today = () => new Date().toISOString().slice(0, 10);
function ReturnBookForm({ open, lending, saving, onClose, onSubmit }) {
  const [form, setForm] = useState({ returnDate: today() });
  const fine = useMemo(() => fineFor(lending, form.returnDate), [lending, form.returnDate]);
  const submit = (event) => { event.preventDefault(); onSubmit({ returnDate: form.returnDate }); };
  return <Drawer anchor="right" open={open} onClose={() => !saving && onClose()} slotProps={{ paper: { sx: { width: { xs: "100%", sm: 440 } } } }}><Box sx={{ p: 3, display: "flex", justifyContent: "space-between" }}><Typography variant="h6" fontWeight={800}>Return book</Typography><IconButton onClick={onClose}><CloseIcon /></IconButton></Box><Box component="form" onSubmit={submit} sx={{ p: 3, borderTop: "1px solid #edf2f7", display: "flex", flexDirection: "column", gap: 2 }}><Box><Typography fontWeight={800}>{lending?.book?.title}</Typography><Typography variant="body2" color="text.secondary">{memberName(lending?.libraryMember)} · Due {lending?.dueDate}</Typography></Box><TextField label="Return date" type="date" value={form.returnDate} onChange={(e) => setForm({ ...form, returnDate: e.target.value })} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: lending?.issueDate } }} /><Alert severity={fine > 0 ? "warning" : "success"}>{fine > 0 ? `Fine preview: Rs. ${fine.toLocaleString()} (${fine / 10} late day${fine / 10 === 1 ? "" : "s"}). It will be recorded under Library Fund / Library Fees.` : "No overdue fine is due for this return."}</Alert><Button type="submit" variant="contained" disabled={saving}>{saving ? <CircularProgress size={20} color="inherit" /> : `Confirm return${fine > 0 ? ` · Rs. ${fine.toLocaleString()}` : ""}`}</Button></Box></Drawer>;
}
export default ReturnBookForm;
