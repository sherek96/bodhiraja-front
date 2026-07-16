import React, { useState } from "react";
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

// Premium Modern Icons
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import SearchIcon from "@mui/icons-material/Search";

// 1. Authorization Role Mapping Dictionary
const ROLE_CONFIG = {
  ROLE_ADMIN: { label: "Admin", bg: "rgba(30, 41, 59, 0.08)", text: "#1e293b" },
  ROLE_LIBRARIAN: { label: "Librarian", bg: "rgba(137, 39, 159, 0.08)", text: "#89279f" },
  ROLE_PRINCIPAL: { label: "Principal", bg: "rgba(237, 108, 2, 0.08)", text: "#ed6c02" },
  ROLE_STUDENT: { label: "Student", bg: "rgba(98, 126, 173, 0.08)", text: "#627ead" },
  ROLE_TEACHER: { label: "Teacher", bg: "rgba(46, 125, 50, 0.08)", text: "#2e7d32" },
  ROLE_VICEPRINCIPAL: { label: "Vice-Principal", bg: "rgba(176, 39, 73, 0.08)", text: "#b02749" },
};

// 2. Boolean Lifecycle Status Dictionary
const STATUS_CONFIG = {
  true: { label: "Active", bg: "rgba(46, 125, 50, 0.08)", text: "#2e7d32" },
  false: { label: "Inactive", bg: "rgba(211, 47, 47, 0.08)", text: "#d32f2f" },
};

function UserTable({ users = [], onViewClick }) {
  // Reactive Data Pipeline States
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Reset page index back to 0 whenever the administrator filters records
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
  // PIPELINE STAGE A: Polymorphic Data Search
  // ==========================================
  const filteredUsers = users.filter((user) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    const matchUsername = user.username?.toLowerCase().includes(query);
    const matchEmpName = user.employee?.fullName?.toLowerCase().includes(query);
    const matchEmpNo = user.employee?.empNo?.toLowerCase().includes(query);
    const matchStuName = user.student?.fullName?.toLowerCase().includes(query);
    const matchStuNo = user.student?.admissionNo?.toLowerCase().includes(query);

    return matchUsername || matchEmpName || matchEmpNo || matchStuName || matchStuNo;
  });

  // ==========================================
  // PIPELINE STAGE B: Window Slicing
  // ==========================================
  const startIndex = page * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}>
      
      {/* TOOLBAR LAYER: Administrative Filtering */}
      <Box sx={{ display: "flex", justifyContent: "flex-start", mb: 1 }}>
        <TextField
          placeholder="Search accounts by user, owner name, or code..."
          variant="outlined"
          size="small"
          value={searchQuery}
          onChange={handleSearchChange}
          sx={{
            width: { xs: "100%", sm: "380px" },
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
      </Box>

      {/* DATA GRID LAYER */}
      <TableContainer>
        <Table sx={{ minWidth: 800 }} aria-label="institutional credential authorization log">
          <TableHead sx={{ bgcolor: "#f8fafc" }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2, borderRadius: "8px 0 0 8px" }}>
                System Account
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Account Owner
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Registry ID
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Login Status
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, color: "text.primary", py: 2, pr: 3, borderRadius: "0 8px 8px 0" }}>
                Security Actions
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paginatedUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary" variant="body2" sx={{ fontWeight: 500 }}>
                    No matching credential records found in this domain.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedUsers.map((row) => {
                // Parse boolean active flag directly from Spring Boot object mapping safely
                const currentStatus = STATUS_CONFIG[String(row.isActive)] || {
                  label: "Unknown",
                  bg: "rgba(0,0,0,0.04)",
                  text: "#2d3748",
                };

                // Safely query authorization roles array collection
                const primaryRole = row.roles?.[0]?.name;
                const currentRole = ROLE_CONFIG[primaryRole] || {
                  label: primaryRole || "No Role Assigned",
                  bg: "rgba(0,0,0,0.04)",
                  text: "#4a5568",
                };

                // Domain Separation Router: Compute real identity mapping profile metrics
                let ownerName = "Orphaned Account";
                let accountType = "Unlinked";
                let primaryCode = "—";

                if (row.employee) {
                  ownerName = row.employee.title 
                    ? `${row.employee.title}. ${row.employee.fullName}` 
                    : row.employee.fullName;
                  accountType = "Staff Profile";
                  primaryCode = row.employee.empNo || "—";
                } else if (row.student) {
                  ownerName = row.student.fullName;
                  accountType = "Student Profile";
                  primaryCode = row.student.admissionNo || "—";
                }

                return (
                  <TableRow
                    key={row.id}
                    sx={{
                      "&:last-child td, &:last-child th": { border: 0 },
                      transition: "background-color 0.2s ease",
                      "&:hover": { bgcolor: "rgba(0, 0, 0, 0.01)" },
                    }}
                  >
                    {/* System Account Column (Username + Access Privilege Tag) */}
                    <TableCell sx={{ py: 2 }}>
                      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: "text.primary" }}>
                          {row.username}
                        </Typography>
                        {primaryRole && (
                          <Box sx={{ display: "flex" }}>
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 800,
                                textTransform: "uppercase",
                                backgroundColor: currentRole.bg,
                                color: currentRole.text,
                                padding: "1px 6px",
                                borderRadius: "4px",
                                letterSpacing: "0.2px"
                              }}
                            >
                              {currentRole.label}
                            </span>
                          </Box>
                        )}
                      </Box>
                    </TableCell>

                    {/* Account Owner Column (Physical Identity + Subtext Classification) */}
                    <TableCell sx={{ py: 2 }}>
                      <Box sx={{ display: "flex", flexDirection: "column" }}>
                        <Typography variant="body2" sx={{ fontWeight: 500, color: "primary.main" }}>
                          {ownerName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: "11px" }}>
                          {accountType}
                        </Typography>
                      </Box>
                    </TableCell>

                    {/* Registry ID Column */}
                    <TableCell sx={{ py: 2 }}>
                      <Typography
                        variant="body2"
                        sx={{ fontFamily: "monospace", color: "text.primary", fontWeight: 500 }}
                      >
                        {primaryCode}
                      </Typography>
                    </TableCell>

                    {/* Login Access Status Column */}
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

                    {/* Action Execution Triggers Area */}
                    <TableCell align="right" sx={{ py: 2, pr: 2 }}>
                      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                        <Tooltip title="Manage Rights & Inspect Profile">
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

      {/* FOOTER PAGINATION LAYER */}
      <TablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={filteredUsers.length}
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

export default UserTable;