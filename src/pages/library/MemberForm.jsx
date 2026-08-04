import { useState } from "react";
import { Autocomplete, Box, Button, CircularProgress, Drawer, IconButton, MenuItem, TextField, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { getStudentDisplayName } from "../../utils/studentNames";

function MemberForm({ open, members, students, employees, saving, onClose, onSubmit }) {
  const [form, setForm] = useState({ type: "STUDENT", person: null });
  const registeredIds = new Set((members || []).map((item) =>
    form.type === "STUDENT" ? item.student?.id : item.employee?.id
  ).filter(Boolean));
  const people = form.type === "STUDENT" ? students : employees;
  const options = people.filter((person) => !registeredIds.has(person.id));
  const submit = (event) => { event.preventDefault(); onSubmit({ status: "ACTIVE", ...(form.type === "STUDENT" ? { student: { id: form.person.id } } : { employee: { id: form.person.id } }) }); };
  return <Drawer anchor="right" open={open} onClose={() => !saving && onClose()} slotProps={{ paper: { sx: { width: { xs: "100%", sm: 440 } } } }}><Box sx={{ p: 3, display: "flex", justifyContent: "space-between" }}><Typography variant="h6" fontWeight={800}>Add member</Typography><IconButton onClick={onClose}><CloseIcon /></IconButton></Box><Box component="form" onSubmit={submit} sx={{ p: 3, borderTop: "1px solid #edf2f7", display: "flex", flexDirection: "column", gap: 2 }}><TextField select label="Member type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, person: null })}><MenuItem value="STUDENT">Student</MenuItem><MenuItem value="EMPLOYEE">Staff</MenuItem></TextField><Autocomplete options={options} value={form.person} onChange={(_, value) => setForm({ ...form, person: value })} getOptionLabel={(item) => form.type === "STUDENT" ? getStudentDisplayName(item, "") : item?.fullName || ""} isOptionEqualToValue={(option, value) => option.id === value.id} renderInput={(params) => <TextField {...params} label={form.type === "STUDENT" ? "Student" : "Staff"} required helperText="A LIB number will be assigned after saving" />} /><Button type="submit" variant="contained" disabled={saving || !form.person}>{saving ? <CircularProgress size={20} color="inherit" /> : "Add member"}</Button></Box></Drawer>;
}
export default MemberForm;
