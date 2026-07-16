import { useEffect, useState } from "react";
import { Avatar, Box, Button, Chip, IconButton, InputAdornment, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Tooltip, Typography } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { getAssetUrl } from "../../services/api";

const relationships = ["FATHER", "MOTHER", "TEMPLE_GUARDIAN", "GRANDPARENT", "UNCLE", "AUNT", "SIBLING", "LEGAL_GUARDIAN", "OTHER"];

export default function GuardianTable({ guardians = [], totalElements = 0, page = 0, rowsPerPage = 10, onQueryChange, onPageChange, onRowsPerPageChange, onViewClick }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [relationship, setRelationship] = useState("");
  const [gender, setGender] = useState("");
  const [multipleStudents, setMultipleStudents] = useState("");
  const [missingContact, setMissingContact] = useState("");
  const [orderBy, setOrderBy] = useState("fullName");
  const [order, setOrder] = useState("asc");

  useEffect(() => {
    const timer = window.setTimeout(() => onQueryChange({ search: search.trim(), status, relationship, gender, multipleStudents,
      missingContact, sort: `${orderBy},${order}` }), 300);
    return () => window.clearTimeout(timer);
  }, [search, status, relationship, gender, multipleStudents, missingContact, orderBy, order, onQueryChange]);

  const clear = () => { setSearch(""); setStatus(""); setRelationship(""); setGender(""); setMultipleStudents(""); setMissingContact(""); setOrderBy("fullName"); setOrder("asc"); };
  const selectProps = { size: "small", sx: { minWidth: 145 } };
  return <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25 }}>
      <TextField size="small" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, NIC, phone or email…" sx={{ minWidth: 280 }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }} />
      <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} {...selectProps}><MenuItem value="">All statuses</MenuItem><MenuItem value="ACTIVE">Active</MenuItem><MenuItem value="INACTIVE">Inactive</MenuItem></TextField>
      <TextField select label="Relationship" value={relationship} onChange={(e) => setRelationship(e.target.value)} {...selectProps}><MenuItem value="">All relationships</MenuItem>{relationships.map((item) => <MenuItem key={item} value={item}>{item.replaceAll("_", " ")}</MenuItem>)}</TextField>
      <TextField select label="Gender" value={gender} onChange={(e) => setGender(e.target.value)} {...selectProps}><MenuItem value="">All genders</MenuItem><MenuItem value="MALE">Male</MenuItem><MenuItem value="FEMALE">Female</MenuItem></TextField>
      <TextField select label="Student links" value={multipleStudents} onChange={(e) => setMultipleStudents(e.target.value)} {...selectProps}><MenuItem value="">Any count</MenuItem><MenuItem value="true">Multiple students</MenuItem><MenuItem value="false">One or none</MenuItem></TextField>
      <TextField select label="Contact completeness" value={missingContact} onChange={(e) => setMissingContact(e.target.value)} {...selectProps}><MenuItem value="">All contacts</MenuItem><MenuItem value="true">Missing contact</MenuItem><MenuItem value="false">Complete contact</MenuItem></TextField>
      <TextField select label="Sort by" value={orderBy} onChange={(e) => setOrderBy(e.target.value)} {...selectProps}><MenuItem value="fullName">Name</MenuItem><MenuItem value="nic">NIC</MenuItem><MenuItem value="phonePrimary">Primary phone</MenuItem><MenuItem value="linkedStudentCount">Linked students</MenuItem><MenuItem value="status">Status</MenuItem><MenuItem value="createdAt">Registration date</MenuItem></TextField>
      <TextField select label="Direction" value={order} onChange={(e) => setOrder(e.target.value)} {...selectProps}><MenuItem value="asc">Ascending</MenuItem><MenuItem value="desc">Descending</MenuItem></TextField>
      <Button onClick={clear}>Clear filters</Button>
    </Box>
    <TableContainer><Table sx={{ minWidth: 900 }}><TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow>{["Guardian", "NIC", "Primary Mobile", "Students", "Status", "Registered", ""].map((label) => <TableCell key={label} align={label === "" ? "right" : "left"} sx={{ fontWeight: 800 }}>{label}</TableCell>)}</TableRow></TableHead>
      <TableBody>{guardians.length ? guardians.map((row) => <TableRow key={row.id} hover><TableCell><Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}><Avatar src={getAssetUrl(row.profilePicture) || undefined}>{row.fullName?.[0]}</Avatar><Box><Typography variant="body2" fontWeight={700}>{row.title ? `${row.title}. ` : ""}{row.fullName}</Typography><Typography variant="caption" color="text.secondary">{row.email || "—"}</Typography></Box></Box></TableCell><TableCell sx={{ fontFamily: "monospace" }}>{row.nic || "—"}</TableCell><TableCell sx={{ fontFamily: "monospace" }}>{row.phonePrimary || "—"}</TableCell><TableCell><Chip size="small" label={row.linkedStudentCount ?? 0} /></TableCell><TableCell><Chip size="small" color={row.status === "ACTIVE" ? "success" : "default"} label={row.status} /></TableCell><TableCell>{row.createdAt ? new Date(row.createdAt).toLocaleDateString() : "—"}</TableCell><TableCell align="right"><Tooltip title="View profile"><IconButton onClick={() => onViewClick(row)}><VisibilityOutlinedIcon fontSize="small" /></IconButton></Tooltip></TableCell></TableRow>) : <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}>No matching guardian profiles found.</TableCell></TableRow>}</TableBody>
    </Table></TableContainer>
    <TablePagination rowsPerPageOptions={[5, 10, 25, 50]} component="div" count={totalElements} page={page} rowsPerPage={rowsPerPage} onPageChange={(event, value) => onPageChange(value)} onRowsPerPageChange={(event) => onRowsPerPageChange(Number(event.target.value))} />
  </Box>;
}
