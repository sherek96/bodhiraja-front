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
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import TablePagination from "@mui/material/TablePagination";

// Premium Modern Icons
import SearchIcon from "@mui/icons-material/Search";

// 1. Boolean Lifecycle Status Dictionary
const STATUS_CONFIG = {
  true: { label: "Current Active Context", bg: "rgba(46, 125, 50, 0.08)", text: "#2e7d32" },
  false: { label: "Archived State", bg: "rgba(0, 0, 0, 0.04)", text: "#718096" },
};

function AcademicYearTable({ timelines = [] }) {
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
  const filteredTimelines = timelines.filter((timeline) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    // Matches against your Spring Boot "name" string attribute (e.g., "2026")
    return timeline.name?.toLowerCase().includes(query);
  });

  // ==========================================
  // PIPELINE STAGE B: Window Slicing
  // ==========================================
  const startIndex = page * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedTimelines = filteredTimelines.slice(startIndex, endIndex);

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}>
      
      {/* TOOLBAR LAYER: Administrative Filtering */}
      <Box sx={{ display: "flex", justifyContent: "flex-start", mb: 1 }}>
        <TextField
          placeholder="Search calendar windows by year..."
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
        <Table sx={{ minWidth: 760 }} aria-label="institutional academic timeline logs">
          <TableHead sx={{ bgcolor: "#f8fafc" }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2, borderRadius: "8px 0 0 8px" }}>
                Track ID
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Academic Calendar Window
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Date Range
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2, borderRadius: "0 8px 8px 0" }}>
                Operational Lifecycle Status
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paginatedTimelines.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary" variant="body2" sx={{ fontWeight: 500 }}>
                    No matching timeline records found in this domain.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedTimelines.map((row) => {
                // Parse boolean active flag directly from Spring Boot object mapping safely
                const currentStatus = STATUS_CONFIG[String(row.isCurrent)] || {
                  label: "Unknown Status",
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
                    {/* System Track ID Column */}
                    <TableCell sx={{ py: 2 }}>
                      <Typography
                        variant="body2"
                        sx={{ fontFamily: "monospace", color: "text.secondary", fontWeight: 500 }}
                      >
                        #{row.id}
                      </Typography>
                    </TableCell>

                    {/* Academic Calendar Window Column */}
                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: "primary.main" }}>
                        {row.name} Year Term
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ py: 2 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: "text.secondary" }}>
                        {row.startDate || "—"} <Box component="span" sx={{ color: "#a0aec0", px: 0.5 }}>to</Box> {row.endDate || "—"}
                      </Typography>
                    </TableCell>

                    {/* Operational Lifecycle Status Column */}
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
        count={filteredTimelines.length}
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

export default AcademicYearTable;
