import { useMemo, useState } from "react";
import { Box, Chip, IconButton, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, TextField, Tooltip } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { compareRows, memberName, pageRows } from "./libraryUtils";

function MemberTable({ members = [], canManage, onView, onEdit, onStatusChange }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [sort, setSort] = useState({ key: "membershipNo", direction: "asc" });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const rows = useMemo(() => members.filter((member) => {
    const term = search.trim().toLowerCase();
    return (!term || `${member.membershipNo} ${memberName(member)}`.toLowerCase().includes(term)) && (status === "ALL" || member.status === status);
  }).sort((a, b) => sort.key === "memberName" ? compareRows({ value: memberName(a) }, { value: memberName(b) }, "value", sort.direction) : compareRows(a, b, sort.key, sort.direction)), [members, search, status, sort]);
  const changeSort = (key) => setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }));

  return <>
    <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}><TextField size="small" label="Search member or membership number" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} sx={{ minWidth: 300, flex: 1 }} /><TextField select size="small" label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} sx={{ minWidth: 160 }}><MenuItem value="ALL">All members</MenuItem><MenuItem value="ACTIVE">Active</MenuItem><MenuItem value="SUSPENDED">Suspended</MenuItem></TextField></Box>
    <TableContainer sx={{ border: "1px solid #edf2f7", borderRadius: "12px" }}><Table><TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow><TableCell><TableSortLabel active={sort.key === "membershipNo"} direction={sort.direction} onClick={() => changeSort("membershipNo")}>Membership</TableSortLabel></TableCell><TableCell><TableSortLabel active={sort.key === "memberName"} direction={sort.direction} onClick={() => changeSort("memberName")}>Member</TableSortLabel></TableCell><TableCell align="right">Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead><TableBody>
      {pageRows(rows, page, rowsPerPage).map((member) => <TableRow key={member.id} hover><TableCell>{member.membershipNo}</TableCell><TableCell>{memberName(member)}<Box component="span" sx={{ display: "block", fontSize: 12, color: "text.secondary" }}>{member.student ? "Student" : "Staff"}</Box></TableCell><TableCell align="right"><Chip label={member.status} size="small" color={member.status === "ACTIVE" ? "success" : "warning"} /></TableCell><TableCell align="right"><Tooltip title="View"><IconButton onClick={() => onView(member)}><VisibilityOutlinedIcon fontSize="small" /></IconButton></Tooltip>{canManage && <><Tooltip title="Edit"><IconButton onClick={() => onEdit(member)}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip><Tooltip title={member.status === "ACTIVE" ? "Suspend" : "Reactivate"}><IconButton color={member.status === "ACTIVE" ? "warning" : "success"} onClick={() => onStatusChange(member)}>{member.status === "ACTIVE" ? <BlockOutlinedIcon fontSize="small" /> : <CheckCircleOutlineIcon fontSize="small" />}</IconButton></Tooltip></>}</TableCell></TableRow>)}
      {rows.length === 0 && <TableRow><TableCell colSpan={4} align="center" sx={{ py: 7 }}>No matching members found.</TableCell></TableRow>}
    </TableBody></Table></TableContainer><TablePagination component="div" count={rows.length} page={page} onPageChange={(_, value) => setPage(value)} rowsPerPage={rowsPerPage} onRowsPerPageChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(0); }} />
  </>;
}
export default MemberTable;
