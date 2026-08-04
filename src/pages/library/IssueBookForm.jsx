import { useState } from "react";
import { Autocomplete, Box, Button, CircularProgress, Drawer, IconButton, TextField, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { memberName } from "./libraryUtils";

const toIsoDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
const today = () => toIsoDate(new Date());
const addDays = (value, numberOfDays) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + numberOfDays);
  return toIsoDate(date);
};
function IssueBookForm({ open, books, members, saving, onClose, onSubmit }) {
  const [form, setForm] = useState(() => {
    const issueDate = today();
    return { book: null, member: null, issueDate, dueDate: addDays(issueDate, 7) };
  });
  const changeIssueDate = (issueDate) => setForm({
    ...form,
    issueDate,
    dueDate: addDays(issueDate, 7),
  });
  const submit = (event) => { event.preventDefault(); onSubmit({ book: { id: form.book.id }, libraryMember: { id: form.member.id }, issueDate: form.issueDate, dueDate: form.dueDate || null }); };
  return <Drawer anchor="right" open={open} onClose={() => !saving && onClose()} slotProps={{ paper: { sx: { width: { xs: "100%", sm: 440 } } } }}><Box sx={{ p: 3, display: "flex", justifyContent: "space-between" }}><Typography variant="h6" fontWeight={800}>Issue book</Typography><IconButton onClick={onClose}><CloseIcon /></IconButton></Box><Box component="form" onSubmit={submit} sx={{ p: 3, borderTop: "1px solid #edf2f7", display: "flex", flexDirection: "column", gap: 2 }}><Autocomplete options={books.filter((book) => book.availableCopies > 0)} value={form.book} onChange={(_, value) => setForm({ ...form, book: value })} getOptionLabel={(item) => `${item?.title || ""} (${item?.availableCopies || 0} available)`} renderInput={(params) => <TextField {...params} label="Available book" required />} /><Autocomplete options={members.filter((member) => member.status === "ACTIVE")} value={form.member} onChange={(_, value) => setForm({ ...form, member: value })} getOptionLabel={(item) => `${item?.membershipNo || ""} · ${memberName(item)}`} renderInput={(params) => <TextField {...params} label="Active member" required />} /><TextField label="Issue date" type="date" required value={form.issueDate} onChange={(e) => changeIssueDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} /><TextField label="Due date" type="date" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} helperText="Defaults to 7 days; maximum loan period is 14 days" slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: addDays(form.issueDate, 1), max: addDays(form.issueDate, 14) } }} /><Button type="submit" variant="contained" disabled={saving || !form.book || !form.member || !form.issueDate || !form.dueDate}>{saving ? <CircularProgress size={20} color="inherit" /> : "Issue book"}</Button></Box></Drawer>;
}
export default IssueBookForm;
