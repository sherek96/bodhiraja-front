import { useMemo, useState } from "react";
import { Box, Chip, IconButton, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, TextField, Tooltip } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { compareRows, pageRows } from "./libraryUtils";

function BookTable({ books = [], canManage, limitedView = false, onView, onEdit, onDelete }) {
  const [search, setSearch] = useState("");
  const [availability, setAvailability] = useState("ALL");
  const [sort, setSort] = useState({ key: "title", direction: "asc" });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const rows = useMemo(() => books.filter((book) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || (limitedView ? [book.title] : [book.title, book.author, book.isbn])
      .some((value) => String(value || "").toLowerCase().includes(term));
    const matchesAvailability = availability === "ALL" || (availability === "AVAILABLE" ? book.availableCopies > 0 : book.availableCopies === 0);
    return matchesSearch && matchesAvailability;
  }).sort((a, b) => compareRows(a, b, sort.key, sort.direction)), [books, search, availability, sort, limitedView]);
  const changeSort = (key) => setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }));

  return <>
    <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}>
      <TextField size="small" label={limitedView ? "Search title" : "Search title, author or ISBN"} value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} sx={{ minWidth: 280, flex: 1 }} />
      <TextField select size="small" label="Availability" value={availability} onChange={(e) => { setAvailability(e.target.value); setPage(0); }} sx={{ minWidth: 170 }}><MenuItem value="ALL">All books</MenuItem><MenuItem value="AVAILABLE">Available</MenuItem><MenuItem value="UNAVAILABLE">Unavailable</MenuItem></TextField>
    </Box>
    <TableContainer sx={{ border: "1px solid #edf2f7", borderRadius: "12px" }}><Table><TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow>
      <TableCell><TableSortLabel active={sort.key === "title"} direction={sort.direction} onClick={() => changeSort("title")}>Title</TableSortLabel></TableCell>
      {!limitedView && <TableCell><TableSortLabel active={sort.key === "author"} direction={sort.direction} onClick={() => changeSort("author")}>Author & category</TableSortLabel></TableCell>}
      <TableCell align="right"><TableSortLabel active={sort.key === "availableCopies"} direction={sort.direction} onClick={() => changeSort("availableCopies")}>Available</TableSortLabel></TableCell>
      {!limitedView && <TableCell align="right">Actions</TableCell>}
    </TableRow></TableHead><TableBody>{pageRows(rows, page, rowsPerPage).map((book) => <TableRow key={book.id} hover>
      <TableCell sx={{ fontWeight: 700 }}>{book.title}{!limitedView && <Box component="span" sx={{ display: "block", fontSize: 12, color: "text.secondary", fontWeight: 400 }}>{book.isbn || "No ISBN"}</Box>}</TableCell>
      {!limitedView && <TableCell>{book.author}<Box component="span" sx={{ display: "block", fontSize: 12, color: "text.secondary" }}>{book.bookCategory?.name || "Uncategorized"}</Box></TableCell>}
      <TableCell align="right"><Chip label={`${book.availableCopies} / ${book.totalCopies}`} size="small" color={book.availableCopies > 0 ? "success" : "error"} /></TableCell>
      {!limitedView && <TableCell align="right"><Tooltip title="View"><IconButton onClick={() => onView(book)}><VisibilityOutlinedIcon fontSize="small" /></IconButton></Tooltip>{canManage && <><Tooltip title="Edit"><IconButton onClick={() => onEdit(book)}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip><Tooltip title="Delete"><IconButton color="error" onClick={() => onDelete(book)}><DeleteOutlineOutlinedIcon fontSize="small" /></IconButton></Tooltip></>}</TableCell>}
    </TableRow>)}{rows.length === 0 && <TableRow><TableCell colSpan={limitedView ? 2 : 4} align="center" sx={{ py: 7 }}>No matching books found.</TableCell></TableRow>}</TableBody></Table></TableContainer>
    <TablePagination component="div" count={rows.length} page={page} onPageChange={(_, value) => setPage(value)} rowsPerPage={rowsPerPage} onRowsPerPageChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(0); }} />
  </>;
}
export default BookTable;
