import { useEffect, useMemo, useState } from "react";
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
import MenuItem from "@mui/material/MenuItem";
import Avatar from "@mui/material/Avatar";
import { getAssetUrl } from "../../services/api";

// Premium Modern Icons
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import SearchIcon from "@mui/icons-material/Search";

// 1. Employee Status Configuration Dictionary
const STATUS_CONFIG = {
  ACTIVE: { label: "Active", bg: "rgba(46, 125, 50, 0.08)", text: "#2e7d32" },
  ON_LEAVE: {
    label: "On Leave",
    bg: "rgba(237, 108, 2, 0.08)",
    text: "#ed6c02",
  },
  RESIGNED: {
    label: "Resigned",
    bg: "rgba(113, 128, 150, 0.12)",
    text: "#4a5568",
  },
  RETIRED: { label: "Retired", bg: "rgba(2, 136, 209, 0.08)", text: "#0288d1" },
  TERMINATED: {
    label: "Terminated",
    bg: "rgba(211, 47, 47, 0.08)",
    text: "#d32f2f",
  },
  TRANSFERRED: {
    label: "Transferred",
    bg: "rgba(156, 39, 176, 0.08)",
    text: "#9c27b0",
  },
};

// 2. Teacher Grade Translation Dictionary
const TEACHER_GRADE_LABELS = {
  GRADE_1: "Grade 1",
  GRADE_2_I: "Grade 2-I",
  GRADE_2_II: "Grade 2-II",
  GRADE_3_I: "Grade 3-I",
  GRADE_3_II: "Grade 3-II",
};

function EmployeeTable({ employees = [], onViewClick, onFilteredChange }) { 
  // Linear Data Pipeline States
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [designationFilter, setDesignationFilter] = useState("ALL");
  const [sort, setSort] = useState({ key: "empNo", direction: "asc" });

  // Reset page marker back to 0 whenever the administrator filters records
  const handleSearchChange = (event) => {
    setSearchQuery(event.target.value);
    setPage(0);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // ==========================================
  // PIPELINE STAGE A: Search Query Filtering
  // ==========================================
  const designations = useMemo(() => [...new Map(employees.filter((employee) => employee.designation).map((employee) => [employee.designation.id, employee.designation])).values()].sort((a, b) => a.name.localeCompare(b.name)), [employees]);
  const filteredEmployees = useMemo(() => employees.filter((emp) => {
    const query = searchQuery.toLowerCase().trim();
    const matchesStatus = statusFilter === "ALL" || emp.status === statusFilter;
    const matchesDesignation = designationFilter === "ALL" || String(emp.designation?.id) === designationFilter;
    if (!query) return matchesStatus && matchesDesignation;

    const matchName = emp.fullName?.toLowerCase().includes(query);
    const matchEmpNo = emp.empNo?.toLowerCase().includes(query);
    const matchNic = emp.nic?.toLowerCase().includes(query);

    return (matchName || matchEmpNo || matchNic) && matchesStatus && matchesDesignation;
  }).sort((a, b) => {
    const read = (row) => sort.key === "designation" ? row.designation?.name : row[sort.key];
    const result = String(read(a) || "").localeCompare(String(read(b) || ""), undefined, { numeric: true, sensitivity: "base" });
    return sort.direction === "asc" ? result : -result;
  }), [employees, searchQuery, statusFilter, designationFilter, sort]);
  useEffect(() => { onFilteredChange?.(filteredEmployees); }, [filteredEmployees, onFilteredChange]);
  // ==========================================
  // PIPELINE STAGE B: Mathematical Page Slicing
  // ==========================================
  const startIndex = page * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedEmployees = filteredEmployees.slice(startIndex, endIndex);

  return (
    <Box
      sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}
    >
      {/* TOOLBAR LAYER: Search Inputs */}
      <Box sx={{ display: "flex", justifyContent: "flex-start", gap: 1.5, flexWrap: "wrap", mb: 1 }}>
        <TextField
          placeholder="Search by name, serial code, or NIC..."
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
          // Update this block right here:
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
        <TextField select label="Status" size="small" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(0); }} sx={{ minWidth: 160 }}><MenuItem value="ALL">All statuses</MenuItem>{Object.keys(STATUS_CONFIG).map((status) => <MenuItem key={status} value={status}>{STATUS_CONFIG[status].label}</MenuItem>)}</TextField>
        <TextField select label="Designation" size="small" value={designationFilter} onChange={(event) => { setDesignationFilter(event.target.value); setPage(0); }} sx={{ minWidth: 190 }}><MenuItem value="ALL">All designations</MenuItem>{designations.map((designation) => <MenuItem key={designation.id} value={String(designation.id)}>{designation.name}</MenuItem>)}</TextField>
        <TextField select label="Sort by" size="small" value={sort.key} onChange={(event) => { setSort((current) => ({ ...current, key: event.target.value })); setPage(0); }} sx={{ minWidth: 170 }}>
          <MenuItem value="empNo">Employee number</MenuItem>
          <MenuItem value="fullName">Employee name</MenuItem>
          <MenuItem value="nic">NIC</MenuItem>
        </TextField>
        <TextField select label="Direction" size="small" value={sort.direction} onChange={(event) => { setSort((current) => ({ ...current, direction: event.target.value })); setPage(0); }} sx={{ minWidth: 135 }}>
          <MenuItem value="asc">Ascending</MenuItem>
          <MenuItem value="desc">Descending</MenuItem>
        </TextField>
      </Box>

      {/* DATA LAYOUT FRAMEWORK */}
      <TableContainer>
        <Table
          sx={{ minWidth: 800 }}
          aria-label="paginated institutional data grid"
        >
          <TableHead sx={{ bgcolor: "#f8fafc" }}>
            <TableRow>
              <TableCell
                sx={{
                  fontWeight: 700,
                  color: "text.primary",
                  py: 2,
                  borderRadius: "8px 0 0 8px",
                }}
              >
                Employee Details
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                National ID (NIC)
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Designation & Rank
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Primary Contact
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Status
              </TableCell>
              <TableCell
                align="right"
                sx={{
                  fontWeight: 700,
                  color: "text.primary",
                  py: 2,
                  pr: 3,
                  borderRadius: "0 8px 8px 0",
                }}
              >
                Profile Actions
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paginatedEmployees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  <Typography
                    color="text.secondary"
                    variant="body2"
                    sx={{ fontWeight: 500 }}
                  >
                    No matching registry records found.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedEmployees.map((row) => {
                const currentStatus = STATUS_CONFIG[row.status] || {
                  label: row.status,
                  bg: "rgba(0,0,0,0.04)",
                  text: "#2d3748",
                };
                const displayGrade =
                  TEACHER_GRADE_LABELS[row.teacherGrade] || null;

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
                          {row.fullName?.charAt(0)?.toUpperCase() || "E"}
                        </Avatar>
                        <Box sx={{ display: "flex", flexDirection: "column" }}>
                        <Typography
                          variant="body2"
                          sx={{ fontWeight: 600, color: "primary.main" }}
                        >
                          {row.title ? `${row.title}. ` : ""}
                          {row.fullName}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ letterSpacing: "0.3px", mt: 0.2 }}
                        >
                          {row.empNo}
                        </Typography>
                        </Box>
                      </Box>
                    </TableCell>

                    {/* National ID */}
                    <TableCell sx={{ py: 2 }}>
                      <Typography
                        variant="body2"
                        sx={{
                          fontFamily: "monospace",
                          color: "text.primary",
                          fontWeight: 500,
                        }}
                      >
                        {row.nic}
                      </Typography>
                    </TableCell>

                    {/* Rank & Placement */}
                    <TableCell sx={{ py: 2 }}>
                      <Box sx={{ display: "flex", flexDirection: "column" }}>
                        <Typography
                          variant="body2"
                          sx={{ fontWeight: 500, color: "text.primary" }}
                        >
                          {row.designation?.name || "Unassigned"}
                        </Typography>
                        {displayGrade && (
                          <Typography
                            variant="caption"
                            color="secondary.main"
                            sx={{ fontWeight: 600, fontSize: "11px", mt: 0.2 }}
                          >
                            {displayGrade}
                          </Typography>
                        )}
                      </Box>
                    </TableCell>

                    {/* Secure Lines */}
                    <TableCell sx={{ py: 2 }}>
                      <Box sx={{ display: "flex", flexDirection: "column" }}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {row.phonePrimary}
                        </Typography>
                        {row.email && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ textTransform: "lowercase" }}
                          >
                            {row.email}
                          </Typography>
                        )}
                      </Box>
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

                    {/* Isolated Action Area */}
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
        count={filteredEmployees.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        sx={{
          borderTop: "1px solid #edf2f7",
          color: "text.secondary",
          "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows":
            {
              fontSize: "13px",
              fontWeight: 500,
            },
        }}
      />
    </Box>
  );
}

export default EmployeeTable;
