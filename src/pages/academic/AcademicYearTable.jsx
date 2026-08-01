import { useState } from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TablePagination from "@mui/material/TablePagination";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Chip from "@mui/material/Chip";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import SearchIcon from "@mui/icons-material/Search";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PlayCircleOutlineIcon from "@mui/icons-material/PlayCircleOutlined";
import LockClockOutlinedIcon from "@mui/icons-material/LockClockOutlined";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";

const STATUS = {
  PLANNED: { label: "Planned", color: "#0d4fb5", bg: "#e8f1ff", border: "#a9c8f5" },
  CURRENT: { label: "Current", color: "#176b45", bg: "#e5f7ee", border: "#95d6b6" },
  COMPLETED: { label: "Completed", color: "#875d05", bg: "#fff5d6", border: "#efd17c" },
  ARCHIVED: { label: "Archived", color: "#526176", bg: "#edf1f6", border: "#bdc8d7" },
};

function Action({ title, onClick, children, disabled }) {
  return <Tooltip title={title}><span><IconButton size="small" onClick={onClick} disabled={disabled}>{children}</IconButton></span></Tooltip>;
}

function AcademicYearTable({ timelines = [], canEdit, onEdit, onActivate, onCloseYear, onArchive, onCopy }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const filtered = timelines.filter((row) => row.name?.toLowerCase().includes(query.toLowerCase().trim()));
  const rows = filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <TextField placeholder="Search academic years..." size="small" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }}
        sx={{ maxWidth: 380 }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }} />
      <TableContainer>
        <Table sx={{ minWidth: 1050 }}>
          <TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow>
            <TableCell sx={{ fontWeight: 700 }}>Academic year</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Date range</TableCell>
            <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700 }}>Classrooms</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700 }}>Students</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700 }}>Subjects</TableCell>
            <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
          </TableRow></TableHead>
          <TableBody>
            {!rows.length ? <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}>No academic years found.</TableCell></TableRow> : rows.map((row) => {
              const config = STATUS[row.status] || STATUS[row.isCurrent ? "CURRENT" : "COMPLETED"];
              return <TableRow key={row.id} hover>
                <TableCell><Typography variant="body2" sx={{ fontWeight: 700 }}>{row.name}</Typography></TableCell>
                <TableCell>{row.startDate} – {row.endDate}</TableCell>
                <TableCell><Chip label={config.label} size="small" sx={{
                  minWidth: 104,
                  justifyContent: "flex-start",
                  fontWeight: 800,
                  color: config.color,
                  bgcolor: config.bg,
                  border: `1px solid ${config.border}`,
                  "& .MuiChip-label": { px: 1.25 },
                  "&::before": {
                    content: '""',
                    width: 8,
                    height: 8,
                    ml: 1.25,
                    borderRadius: "50%",
                    bgcolor: config.color,
                    flexShrink: 0,
                  },
                }} /></TableCell>
                <TableCell align="center">{row.classroomCount ?? 0}</TableCell>
                <TableCell align="center">{row.studentCount ?? 0}</TableCell>
                <TableCell align="center">{row.subjectCount ?? 0}</TableCell>
                <TableCell align="right">
                  <Action title={row.status === "ARCHIVED" ? "Archived years are read-only" : "Edit academic year"} onClick={() => onEdit(row)} disabled={!canEdit || row.status === "ARCHIVED"}><EditOutlinedIcon fontSize="small" /></Action>
                  {row.status === "PLANNED" && <Action title="Make current" onClick={() => onActivate(row)} disabled={!canEdit}><PlayCircleOutlineIcon fontSize="small" /></Action>}
                  {row.status === "CURRENT" && <Action title="Close academic year" onClick={() => onCloseYear(row)} disabled={!canEdit}><LockClockOutlinedIcon fontSize="small" /></Action>}
                  {row.status === "COMPLETED" && <Action title="Archive academic year" onClick={() => onArchive(row)} disabled={!canEdit}><ArchiveOutlinedIcon fontSize="small" /></Action>}
                  {row.status !== "ARCHIVED" && <Action title="Copy classrooms and subject allocations" onClick={() => onCopy(row)} disabled={!canEdit}><ContentCopyOutlinedIcon fontSize="small" /></Action>}
                </TableCell>
              </TableRow>;
            })}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination component="div" count={filtered.length} page={page} rowsPerPage={rowsPerPage} rowsPerPageOptions={[5, 10, 25]}
        onPageChange={(_, value) => setPage(value)} onRowsPerPageChange={(event) => { setRowsPerPage(Number(event.target.value)); setPage(0); }} />
    </Box>
  );
}

export default AcademicYearTable;
