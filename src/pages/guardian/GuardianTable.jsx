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
import Avatar from "@mui/material/Avatar";
import { getAssetUrl } from "../../services/api";

// Premium Modern Icons
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import SearchIcon from "@mui/icons-material/Search";

// Status Configuration Dictionary Map
const STATUS_CONFIG = {
  ACTIVE: { label: "Active", bg: "rgba(46, 125, 50, 0.08)", text: "#2e7d32" },
  INACTIVE: { label: "Inactive", bg: "rgba(113, 128, 150, 0.12)", text: "#4a5568" },
};

function GuardianTable({ guardians = [], onViewClick }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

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
  const filteredGuardians = guardians.filter((guardian) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    const matchName = guardian.fullName?.toLowerCase().includes(query);
    const matchNic = guardian.nic?.toLowerCase().includes(query);
    const matchPhone = guardian.phonePrimary?.toLowerCase().includes(query);

    return matchName || matchNic || matchPhone;
  });

  // ==========================================
  // PIPELINE STAGE B: Mathematical Page Slicing
  // ==========================================
  const startIndex = page * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedGuardians = filteredGuardians.slice(startIndex, endIndex);

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}>
      
      {/* TOOLBAR LAYER: Search Inputs */}
      <Box sx={{ display: "flex", justifyContent: "flex-start", mb: 1 }}>
        <TextField
          placeholder="Search guardians by name, NIC, or phone..."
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
      </Box>

      {/* DATA LAYOUT FRAMEWORK */}
      <TableContainer>
        <Table sx={{ minWidth: 800 }} aria-label="paginated security guardian data grid">
          <TableHead sx={{ bgcolor: "#f8fafc" }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2, borderRadius: "8px 0 0 8px" }}>
                Guardian Details
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                National ID (NIC)
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Primary Contact
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                WhatsApp Number
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Status
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, color: "text.primary", py: 2, pr: 3, borderRadius: "0 8px 8px 0" }}>
                Profile Actions
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paginatedGuardians.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary" variant="body2" sx={{ fontWeight: 500 }}>
                    No matching guardian profiles found.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedGuardians.map((row) => {
                const currentStatus = STATUS_CONFIG[row.status] || {
                  label: row.status,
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
                          {row.fullName?.charAt(0)?.toUpperCase() || "G"}
                        </Avatar>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: "primary.main", textTransform: "capitalize" }}>
                          {row.title ? `${row.title}. ` : ""}{row.fullName}
                        </Typography>
                      </Box>
                    </TableCell>

                    {/* Identity Number */}
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2" sx={{ fontFamily: "monospace", color: "text.primary", fontWeight: 500 }}>
                        {row.nic || "—"}
                      </Typography>
                    </TableCell>

                    {/* Primary Secure Line */}
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 500 }}>
                        {row.phonePrimary}
                      </Typography>
                    </TableCell>

                    {/* Backup Secure Line */}
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2" sx={{ fontFamily: "monospace", color: row.phoneSecondary ? "text.primary" : "text.secondary" }}>
                        {row.phoneSecondary || "—"}
                      </Typography>
                    </TableCell>

                    {/* Operational Status */}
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

                    {/* Inspection Profile Opener */}
                    <TableCell align="right" sx={{ py: 2, pr: 2 }}>
                      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                        <Tooltip title="Open Full Inspection Profile">
                          <IconButton
                            size="small"
                            onClick={() => onViewClick(row)}
                            sx={{
                              color: "text.secondary",
                              "&:hover": { color: "primary.main", bgcolor: "rgba(0,0,0,0.03)" },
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
        count={filteredGuardians.length}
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

export default GuardianTable;
