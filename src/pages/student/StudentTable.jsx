import React, { useEffect, useState } from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import TablePagination from "@mui/material/TablePagination";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import TableSortLabel from "@mui/material/TableSortLabel";
import { getAssetUrl } from "../../services/api";

// Premium Modern Icons
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import SearchIcon from "@mui/icons-material/Search";

// 1. Student Enrollment Status Configuration Dictionary
const STATUS_CONFIG = {
  ACTIVE: { label: "Active", bg: "rgba(46, 125, 50, 0.08)", text: "#2e7d32" },
  GRADUATED: { label: "Graduated", bg: "rgba(2, 136, 209, 0.08)", text: "#0288d1" },
  SUSPENDED: { label: "Suspended", bg: "rgba(237, 108, 2, 0.08)", text: "#ed6c02" },
  DROPPED_OUT: { label: "Dropped Out", bg: "rgba(211, 47, 47, 0.08)", text: "#d32f2f" },
};

// 2. Student Institutional Designation Mapping (Honoring Monastic Context)
const TYPE_CONFIG = {
  MONK: { label: "Monk", bg: "rgba(230, 126, 34, 0.12)", text: "#d35400" }, // Devotional Saffron/Orange Theme
  LAY: { label: "Lay Student", bg: "rgba(113, 128, 150, 0.12)", text: "#4a5568" },
};

function StudentTable({ students = [], totalElements = 0, page = 0, rowsPerPage = 10, guardianOptions = [], onQueryChange, onPageChange, onRowsPerPageChange, onViewClick }) {
  // Linear Data Pipeline States
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [guardianFilter, setGuardianFilter] = useState("");
  const [joinDateFrom, setJoinDateFrom] = useState("");
  const [joinDateTo, setJoinDateTo] = useState("");
  const [orderBy, setOrderBy] = useState("admissionNo");
  const [order, setOrder] = useState("asc");

  // Reset page marker back to 0 whenever the administrator filters records
  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
  };

  const handleChangePage = (event, newPage) => {
    onPageChange(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    onRowsPerPageChange(parseInt(event.target.value, 10));
  };

  // ==========================================
  // PIPELINE STAGE A: Search Query Filtering
  // ==========================================
  useEffect(() => {
    const timer = window.setTimeout(() => onQueryChange({ search: searchQuery.trim(), status: statusFilter, type: typeFilter,
      guardianId: guardianFilter, admittedFrom: joinDateFrom, admittedTo: joinDateTo, sort: `${orderBy},${order}` }), 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery, statusFilter, typeFilter, guardianFilter, joinDateFrom, joinDateTo, orderBy, order, onQueryChange]);

  const handleSort = (field) => {
    setOrder((current) => orderBy === field && current === "asc" ? "desc" : "asc");
    setOrderBy(field);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("");
    setTypeFilter("");
    setGuardianFilter("");
    setJoinDateFrom("");
    setJoinDateTo("");
  };

  // ==========================================
  // PIPELINE STAGE B: Mathematical Page Slicing
  // ==========================================
  const paginatedStudents = students;

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}>
      
      {/* TOOLBAR LAYER: Search Inputs */}
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5, mb: 1 }}>
        <TextField
          placeholder="Search by name, admission no, or guardian..."
          variant="outlined"
          size="small"
          value={searchQuery}
          onChange={handleSearchChange}
          sx={{
            width: { xs: "100%", sm: "360px" },
            "& .MuiOutlinedInput-root": {
              borderRadius: "10px",
              bgcolor: "#f8fafc",
              "& fieldset": { borderColor: "#e2e8f0" },
              "&:hover fieldset": { borderColor: "#cbd5e1" },
            },
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: "text.secondary", fontSize: 20 }} />
                </InputAdornment>
              ),
            },
          }}
        />
        <TextField select label="Status" size="small" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} sx={{ minWidth: 150 }}>
          <MenuItem value="">All statuses</MenuItem>
          {Object.entries(STATUS_CONFIG).map(([value, config]) => <MenuItem key={value} value={value}>{config.label}</MenuItem>)}
        </TextField>
        <TextField select label="Student type" size="small" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} sx={{ minWidth: 145 }}>
          <MenuItem value="">All types</MenuItem>
          {Object.entries(TYPE_CONFIG).map(([value, config]) => <MenuItem key={value} value={value}>{config.label}</MenuItem>)}
        </TextField>
        <TextField select label="Guardian" size="small" value={guardianFilter} onChange={(event) => setGuardianFilter(event.target.value)} sx={{ minWidth: 180 }}>
          <MenuItem value="">All guardians</MenuItem>
          {guardianOptions.map((guardian) => <MenuItem key={guardian.id} value={String(guardian.id)}>{guardian.fullName}</MenuItem>)}
        </TextField>
        <TextField label="Admission from" type="date" size="small" value={joinDateFrom} onChange={(event) => setJoinDateFrom(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField label="Admission to" type="date" size="small" value={joinDateTo} onChange={(event) => setJoinDateTo(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        <TextField select label="Sort by" size="small" value={orderBy} onChange={(event) => setOrderBy(event.target.value)} sx={{ minWidth: 155 }}>
          <MenuItem value="admissionNo">Admission number</MenuItem>
          <MenuItem value="fullName">Name</MenuItem>
          <MenuItem value="joinDate">Admission date</MenuItem>
          <MenuItem value="studentType">Student type</MenuItem>
          <MenuItem value="status">Status</MenuItem>
        </TextField>
        <TextField select label="Direction" size="small" value={order} onChange={(event) => setOrder(event.target.value)} sx={{ minWidth: 125 }}>
          <MenuItem value="asc">Ascending</MenuItem>
          <MenuItem value="desc">Descending</MenuItem>
        </TextField>
        <Button variant="text" onClick={clearFilters}>Clear filters</Button>
      </Box>

      {/* DATA LAYOUT FRAMEWORK */}
      <TableContainer>
        <Table sx={{ minWidth: 800 }} aria-label="paginated institutional student data grid">
          <TableHead sx={{ bgcolor: "#f8fafc" }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2, borderRadius: "8px 0 0 8px" }}>
                <TableSortLabel active={orderBy === "fullName"} direction={orderBy === "fullName" ? order : "asc"} onClick={() => handleSort("fullName")}>Student Details</TableSortLabel>
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                <TableSortLabel active={orderBy === "studentType"} direction={orderBy === "studentType" ? order : "asc"} onClick={() => handleSort("studentType")}>Student Type</TableSortLabel>
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Primary Guardian
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Guardian Contact
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                <TableSortLabel active={orderBy === "status"} direction={orderBy === "status" ? order : "asc"} onClick={() => handleSort("status")}>Status</TableSortLabel>
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, color: "text.primary", py: 2, pr: 3, borderRadius: "0 8px 8px 0" }}>
                Profile Actions
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paginatedStudents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary" variant="body2" sx={{ fontWeight: 500 }}>
                    No matching student records found.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedStudents.map((row) => {
                const currentStatus = STATUS_CONFIG[row.status] || {
                  label: row.status,
                  bg: "rgba(0,0,0,0.04)",
                  text: "#2d3748",
                };
                const currentType = TYPE_CONFIG[row.studentType] || {
                  label: row.studentType,
                  bg: "rgba(0,0,0,0.04)",
                  text: "#2d3748",
                };

                return (
                  <TableRow
                    key={row.id}
                    sx={{
                      "&:last-child td, &:last-child th": { border: 0 },
                      transition: "background-color 0.2s ease",
                      "&:hover": { bgcolor: "rgba(0, 0, 0, 0.01)" },
                    }}
                  >
                    {/* Identity Core */}
                    <TableCell sx={{ py: 2 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <Avatar src={getAssetUrl(row.profilePicture) || undefined} sx={{ width: 38, height: 38, bgcolor: "secondary.main", fontSize: 15 }}>
                          {(row.studentType === "MONK" ? row.ordinationName : row.fullName)?.charAt(0)?.toUpperCase() || "S"}
                        </Avatar>
                        <Box sx={{ display: "flex", flexDirection: "column" }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: "primary.main", textTransform: "capitalize" }}>
                          {row.studentType === "MONK" ? row.ordinationName || row.fullName : row.fullName}
                        </Typography>
                        {row.studentType === "MONK" && row.ordinationName && (
                          <Typography variant="caption" color="text.secondary" sx={{ textTransform: "capitalize" }}>
                            {row.fullName}
                          </Typography>
                        )}
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "monospace", letterSpacing: "0.3px", mt: 0.2 }}>
                          {row.admissionNo}
                        </Typography>
                        </Box>
                      </Box>
                    </TableCell>

                    {/* Monastic / Lay Designation Badge */}
                    <TableCell sx={{ py: 2 }}>
                      <Chip
                        label={currentType.label}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          fontSize: "11px",
                          borderRadius: "6px",
                          px: 0.5,
                          bgcolor: currentType.bg,
                          color: currentType.text,
                        }}
                      />
                    </TableCell>

                    {/* Guardian Information */}
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500, color: "text.primary" }}>
                        {row.guardian?.fullName ? (
                          `${row.guardian.title ? row.guardian.title + ". " : ""}${row.guardian.fullName}`
                        ) : (
                          <Typography variant="body2" component="span" color="text.secondary" sx={{ fontStyle: "italic" }}>
                            Unassigned
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>

                    {/* Secure Lines */}
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 500 }}>
                        {row.guardian?.phonePrimary || "—"}
                      </Typography>
                    </TableCell>

                    {/* Lifecycle Badge */}
                    <TableCell sx={{ py: 2 }}>
                      <Chip
                        label={currentStatus.label}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          fontSize: "11px",
                          borderRadius: "6px",
                          px: 0.5,
                          bgcolor: currentStatus.bg,
                          color: currentStatus.text,
                        }}
                      />
                    </TableCell>

                    {/* Action Execution Area */}
                    <TableCell align="right" sx={{ py: 2, pr: 2 }}>
                      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                        <Tooltip title="Open Full Inspection Profile">
                          <IconButton
                            size="small"
                            onClick={() => onViewClick(row)}
                            sx={{
                              color: "text.secondary",
                              "&:hover": {
                                color: "primary.main",
                                bgcolor: "rgba(0,0,0,0.03)",
                              },
                            }}
                          >
                            <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* FOOTER NAVIGATION LAYER */}
      <TablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={totalElements}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        sx={{
          borderTop: "1px solid #edf2f7",
          color: "text.secondary",
          "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
            fontSize: "13px",
            fontWeight: 500,
          },
        }}
      />
    </Box>
  );
}

export default StudentTable;
