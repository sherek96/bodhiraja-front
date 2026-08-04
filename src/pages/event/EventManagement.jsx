import React, { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import EventNoteOutlinedIcon from "@mui/icons-material/EventNoteOutlined";
import { EventService } from "../../services/api";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";

const displayDate = (value) => {
  if (!value) return "";
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString();
};
function EventManagement() {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  const { user } = useAuth();
  const hasFullAccess = canManage(user?.roles, "Events");
  const [events, setEvents] = useState([]); const [categories, setCategories] = useState([]);
  const [open, setOpen] = useState(false); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false); const [categoryName, setCategoryName] = useState(""); const [savingCategory, setSavingCategory] = useState(false);
  const [form, setForm] = useState({ name: "", note: "", startDate: "", endDate: "", budgetAllocation: "0", eventCategory: null });
  const load = async () => { setLoading(true); setError(""); try { const [e,c] = await Promise.all([EventService.getAll(), EventService.getCategories()]); setEvents(e || []); setCategories(c || []); } catch (err) { setError(err.message || "Unable to load event data."); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);
  const create = async (event) => { event.preventDefault(); if (!form.name || !form.startDate || !form.eventCategory) return setError("Name, start date, and category are required."); if (!(await confirmSave({ title: "Confirm event", message: "Create this event with the selected schedule and budget?" }))) return; setSaving(true); setError(""); try { await EventService.create({ name: form.name.trim(), note: form.note.trim() || null, startDate: form.startDate, endDate: form.endDate || null, budgetAllocation: Number(form.budgetAllocation || 0), eventCategory: { id: form.eventCategory.id } }); setOpen(false); setForm({ name: "", note: "", startDate: "", endDate: "", budgetAllocation: "0", eventCategory: null }); await load(); showSaveSuccess("Event created successfully."); } catch (err) { setError(err.message || "Unable to create event."); } finally { setSaving(false); } };
  const createCategory = async (event) => { event.preventDefault(); const name = categoryName.trim(); if (!name) return setError("Event category name is required."); setSavingCategory(true); setError(""); try { const created = await EventService.createCategory({ name }); setCategories((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name))); setForm((current) => ({ ...current, eventCategory: created })); setCategoryName(""); setCategoryOpen(false); setOpen(true); showSaveSuccess("Event category created successfully."); } catch (err) { setError(err.message || "Unable to create event category."); } finally { setSavingCategory(false); } };
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
    {hasFullAccess && <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}><Button variant="outlined" startIcon={<AddIcon />} onClick={() => setCategoryOpen(true)} sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 700 }}>Add Category</Button><Button variant="contained" disableElevation startIcon={<AddIcon />} onClick={() => setOpen(true)} sx={{ bgcolor: "secondary.main", borderRadius: "10px", textTransform: "none", fontWeight: 700, "&:hover": { bgcolor: "#e08534" } }}>Create Event</Button></Box>}
    <Card elevation={0} sx={{ p: 4, border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}><Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}><EventNoteOutlinedIcon sx={{ color: "secondary.main" }} /><Box><Typography variant="h6" sx={{ fontWeight: 800 }}>Event Registry</Typography><Typography variant="body2" color="text.secondary">Plan event dates and allocated budgets.</Typography></Box></Box>{error && <Alert severity="error" variant="filled" sx={{ mb: 3, borderRadius: "10px" }}>{error}</Alert>}{loading ? <Box sx={{ py: 8, display: "grid", placeItems: "center" }}><CircularProgress color="secondary" /></Box> : <TableContainer sx={{ border: "1px solid #edf2f7", borderRadius: "12px" }}><Table><TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow><TableCell sx={{ fontWeight: 700 }}>Event</TableCell><TableCell sx={{ fontWeight: 700 }}>Date</TableCell><TableCell align="right" sx={{ fontWeight: 700 }}>Budget</TableCell></TableRow></TableHead><TableBody>{events.length ? events.map((item) => <TableRow key={item.id} hover><TableCell><Typography variant="body2" sx={{ fontWeight: 700 }}>{item.name}</Typography><Typography variant="caption" color="text.secondary">{item.eventCategory?.name || "Uncategorized"}</Typography></TableCell><TableCell><Typography variant="body2">{displayDate(item.startDate)}</Typography><Typography variant="caption" color="text.secondary">{item.endDate ? `to ${displayDate(item.endDate)}` : "Single-day event"}</Typography></TableCell><TableCell align="right" sx={{ fontWeight: 700 }}>LKR {Number(item.budgetAllocation || 0).toLocaleString()}</TableCell></TableRow>) : <TableRow><TableCell colSpan={3} align="center" sx={{ py: 7 }}><Typography color="text.secondary">No events have been created.</Typography></TableCell></TableRow>}</TableBody></Table></TableContainer>}</Card>
    <Drawer anchor="right" open={categoryOpen} onClose={() => !savingCategory && setCategoryOpen(false)} slotProps={{ paper: { sx: { width: 400, p: 0 } } }}><Box sx={{ p: 3, display: "flex", alignItems: "center", justifyContent: "space-between" }}><Typography variant="h6" sx={{ fontWeight: 800 }}>Add Event Category</Typography><IconButton onClick={() => setCategoryOpen(false)} disabled={savingCategory}><CloseIcon /></IconButton></Box><Box component="form" onSubmit={createCategory} sx={{ borderTop: "1px solid #edf2f7", p: 3, display: "flex", flexDirection: "column", gap: 2.5 }}><TextField label="Category Name" required autoFocus value={categoryName} onChange={(e) => setCategoryName(e.target.value)} slotProps={{ htmlInput: { maxLength: 45 } }} helperText="For example: Religious Ceremony, Examination, or Sports" /><Button type="submit" variant="contained" disabled={savingCategory || !categoryName.trim()} sx={{ bgcolor: "secondary.main", borderRadius: "10px", textTransform: "none", fontWeight: 700 }}>{savingCategory ? <CircularProgress size={20} sx={{ color: "white" }} /> : "Save Category"}</Button></Box></Drawer>
    <Drawer anchor="right" open={open} onClose={() => !saving && setOpen(false)} slotProps={{ paper: { sx: { width: 440, p: 0 } } }}><Box sx={{ p: 3, display: "flex", alignItems: "center", justifyContent: "space-between" }}><Typography variant="h6" sx={{ fontWeight: 800 }}>Create Event</Typography><IconButton onClick={() => setOpen(false)}><CloseIcon /></IconButton></Box><Box component="form" onSubmit={create} sx={{ borderTop: "1px solid #edf2f7", p: 3, display: "flex", flexDirection: "column", gap: 2.5 }}><TextField label="Event Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /><Autocomplete options={categories} value={form.eventCategory} onChange={(e,v) => setForm({ ...form, eventCategory: v })} getOptionLabel={(x) => x?.name || ""} renderInput={(p) => <TextField {...p} label="Category" required helperText={categories.length ? "" : "No categories yet. Use Add Category to create one."} />} /><Button variant="text" startIcon={<AddIcon />} onClick={() => { setOpen(false); setCategoryOpen(true); }} sx={{ alignSelf: "flex-start", mt: -2, textTransform: "none" }}>Create a new category</Button><TextField label="Start Date" type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} /><TextField label="End Date" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: form.startDate || undefined } }} /><TextField label="Budget Allocation (LKR)" type="number" slotProps={{ htmlInput: { min: 0 } }} value={form.budgetAllocation} onChange={(e) => setForm({ ...form, budgetAllocation: e.target.value })} /><TextField label="Note" multiline minRows={3} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /><Button type="submit" variant="contained" disabled={saving} sx={{ bgcolor: "secondary.main", borderRadius: "10px", textTransform: "none", fontWeight: 700 }}>{saving ? <CircularProgress size={20} sx={{ color: "white" }} /> : "Create Event"}</Button></Box></Drawer>
  </Box>;
}
export default EventManagement;
