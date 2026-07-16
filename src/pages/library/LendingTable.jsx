import { useMemo, useState } from "react";
import { Box, Button, Chip, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, TextField } from "@mui/material";
import { compareRows, memberName, pageRows } from "./libraryUtils";

function LendingTable({ lendings = [], overdueOnly = false, canManage, onReturn, onView }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(overdueOnly ? "OVERDUE" : "ALL");
  const [sort, setSort] = useState({ key: "dueDate", direction: "desc" });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const rows = useMemo(() => lendings.filter((item) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || `${item.book?.title || ""} ${memberName(item.libraryMember)} ${item.libraryMember?.membershipNo || ""}`.toLowerCase().includes(term);
    return matchesSearch && (overdueOnly ? item.status === "OVERDUE" : status === "ALL" || item.status === status);
  }).sort((a, b) => compareRows(a, b, sort.key, sort.direction)), [lendings, overdueOnly, search, status, sort]);
  const changeSort = (key) => setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }));
  const statusColor = (value) => value === "OVERDUE" ? "error" : value === "RETURNED" ? "success" : "primary";

  return <><Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}><TextField size="small" label="Search book, member or membership number" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} sx={{ minWidth: 310, flex: 1 }} />{!overdueOnly && <TextField select size="small" label="Loan status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }} sx={{ minWidth: 160 }}><MenuItem value="ALL">All loans</MenuItem><MenuItem value="ISSUED">Issued</MenuItem><MenuItem value="OVERDUE">Overdue</MenuItem><MenuItem value="RETURNED">Returned</MenuItem></TextField>}</Box>
    <TableContainer sx={{ border: overdueOnly ? "1px solid #ffcdd2" : "1px solid #edf2f7", borderRadius: "12px" }}><Table><TableHead sx={{ bgcolor: overdueOnly ? "#fff5f5" : "#f8fafc" }}><TableRow><TableCell>Book & member</TableCell><TableCell><TableSortLabel active={sort.key === "dueDate"} direction={sort.direction} onClick={() => changeSort("dueDate")}>Due date</TableSortLabel></TableCell><TableCell align="right">Status / fine</TableCell><TableCell align="right">Action</TableCell></TableRow></TableHead><TableBody>
      {pageRows(rows, page, rowsPerPage).map((item) => <TableRow key={item.id} hover onClick={() => onView(item)} sx={{ cursor: "pointer", bgcolor: item.status === "OVERDUE" ? "rgba(211,47,47,0.035)" : "inherit" }}><TableCell><Box sx={{ fontWeight: 700 }}>{item.book?.title}</Box><Box sx={{ fontSize: 12, color: "text.secondary" }}>{memberName(item.libraryMember)} · {item.libraryMember?.membershipNo}</Box></TableCell><TableCell sx={{ color: item.status === "OVERDUE" ? "error.main" : "inherit", fontWeight: item.status === "OVERDUE" ? 700 : 400 }}>{item.dueDate}</TableCell><TableCell align="right"><Chip label={item.status} size="small" color={statusColor(item.status)} />{Number(item.fineAmount) > 0 && <Box sx={{ fontSize: 12, mt: 0.5 }}>Rs. {Number(item.fineAmount).toLocaleString()}</Box>}</TableCell><TableCell align="right">{canManage && item.status !== "RETURNED" && <Button size="small" variant="outlined" color={item.status === "OVERDUE" ? "error" : "primary"} onClick={(event) => { event.stopPropagation(); onReturn(item); }}>Return</Button>}</TableCell></TableRow>)}
      {rows.length === 0 && <TableRow><TableCell colSpan={4} align="center" sx={{ py: 7 }}>{overdueOnly ? "No overdue loans." : "No matching lending records."}</TableCell></TableRow>}
    </TableBody></Table></TableContainer><TablePagination component="div" count={rows.length} page={page} onPageChange={(_, value) => setPage(value)} rowsPerPage={rowsPerPage} onRowsPerPageChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(0); }} /></>;
}
export default LendingTable;
