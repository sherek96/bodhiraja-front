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
import MenuItem from "@mui/material/MenuItem";
import Button from "@mui/material/Button";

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

const PROFILE_STATUS_OPTIONS = ["ACTIVE", "INACTIVE", "SUSPENDED", "GRADUATED", "DROPPED_OUT", "RETIRED", "RESIGNED", "TERMINATED"];

function UserTable({ users = [], totalElements = 0, page = 0, rowsPerPage = 10, onQueryChange, onPageChange, onRowsPerPageChange, onViewClick }) {
  // Reactive Data Pipeline States
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [accountTypeFilter, setAccountTypeFilter] = useState("ALL");
  const [profileStatusFilter, setProfileStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("username");
  const [sortDirection, setSortDirection] = useState("asc");

  // Reset page index back to 0 whenever the administrator filters records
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
  // PIPELINE STAGE A: Polymorphic Data Search
  // ==========================================
  useEffect(() => {
    const timer = window.setTimeout(() => onQueryChange({
      search: searchQuery.trim(),
      active: activeFilter === "ALL" ? "" : activeFilter,
      role: roleFilter === "ALL" ? "" : roleFilter,
      accountType: accountTypeFilter === "ALL" ? "" : accountTypeFilter,
      profileStatus: profileStatusFilter === "ALL" ? "" : profileStatusFilter,
      sort: `${sortBy},${sortDirection}`,
    }), 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery, activeFilter, roleFilter, accountTypeFilter, profileStatusFilter, sortBy, sortDirection, onQueryChange]);

  const updateFilter = (setter) => (event) => {
    setter(event.target.value);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setActiveFilter("ALL");
    setRoleFilter("ALL");
    setAccountTypeFilter("ALL");
    setProfileStatusFilter("ALL");
    setSortBy("username");
    setSortDirection("asc");
  };

  // ==========================================
  // PIPELINE STAGE B: Window Slicing
  // ==========================================
  const paginatedUsers = users;

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}>
      
      {/* TOOLBAR LAYER: Administrative Filtering */}
      <Box sx={{ display: "flex", justifyContent: "flex-start", flexWrap: "wrap", gap: 1.25, mb: 1 }}>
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
        <TextField select label="Account status" size="small" value={activeFilter} onChange={updateFilter(setActiveFilter)} sx={{ minWidth: 155 }}>
          <MenuItem value="ALL">All statuses</MenuItem>
          <MenuItem value="true">Active</MenuItem>
          <MenuItem value="false">Inactive</MenuItem>
        </TextField>
        <TextField select label="Role" size="small" value={roleFilter} onChange={updateFilter(setRoleFilter)} sx={{ minWidth: 155 }}>
          <MenuItem value="ALL">All roles</MenuItem>
          {Object.keys(ROLE_CONFIG).map((role) => <MenuItem key={role} value={role}>{ROLE_CONFIG[role].label}</MenuItem>)}
        </TextField>
        <TextField select label="Account type" size="small" value={accountTypeFilter} onChange={updateFilter(setAccountTypeFilter)} sx={{ minWidth: 155 }}>
          <MenuItem value="ALL">All account types</MenuItem>
          <MenuItem value="EMPLOYEE">Employee</MenuItem>
          <MenuItem value="STUDENT">Student</MenuItem>
          <MenuItem value="UNLINKED">Unlinked</MenuItem>
        </TextField>
        <TextField select label="Linked profile status" size="small" value={profileStatusFilter} onChange={updateFilter(setProfileStatusFilter)} sx={{ minWidth: 190 }}>
          <MenuItem value="ALL">All profile statuses</MenuItem>
          {PROFILE_STATUS_OPTIONS.map((status) => <MenuItem key={status} value={status}>{status.replaceAll("_", " ")}</MenuItem>)}
        </TextField>
        <TextField select label="Sort by" size="small" value={sortBy} onChange={updateFilter(setSortBy)} sx={{ minWidth: 155 }}>
          <MenuItem value="username">Username</MenuItem>
          <MenuItem value="ownerName">Owner name</MenuItem>
          <MenuItem value="registryId">Registry ID</MenuItem>
          <MenuItem value="accountType">Account type</MenuItem>
          <MenuItem value="createdAt">Created date</MenuItem>
        </TextField>
        <TextField select label="Direction" size="small" value={sortDirection} onChange={updateFilter(setSortDirection)} sx={{ minWidth: 125 }}>
          <MenuItem value="asc">Ascending</MenuItem>
          <MenuItem value="desc">Descending</MenuItem>
        </TextField>
        <Button onClick={clearFilters}>Clear all filters</Button>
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

                const assignedRoles = row.roles || [];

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
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                          {assignedRoles.length ? assignedRoles.map((role) => {
                            const config = ROLE_CONFIG[role.name] || { label: role.name?.replace("ROLE_", "").replaceAll("_", " ") || "Unknown role", bg: "rgba(0,0,0,0.04)", text: "#4a5568" };
                            return <Chip key={role.id ?? role.name} label={config.label} size="small" sx={{ height: 20, fontSize: "10px", fontWeight: 800, textTransform: "uppercase", bgcolor: config.bg, color: config.text }} />;
                          }) : <Typography variant="caption" color="text.secondary">No roles assigned</Typography>}
                        </Box>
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

export default UserTable;
