import { useState } from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import TablePagination from "@mui/material/TablePagination";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";

// Premium Modern Icons
import SearchIcon from "@mui/icons-material/Search";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";

function SubjectTable({ subjects = [], onEditClick, onDeleteClick, canManage = true }) {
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
  // PIPELINE STAGE A: Polymorphic Multi-Field Search
  // ==========================================
  const filteredSubjects = subjects.filter((subject) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    // Checks both curriculum schema targets simultaneously
    const matchesName = subject.name?.toLowerCase().includes(query);
    const matchesCode = subject.code?.toLowerCase().includes(query);

    return matchesName || matchesCode;
  });

  // ==========================================
  // PIPELINE STAGE B: Window Slicing (Pagination)
  // ==========================================
  const startIndex = page * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedSubjects = filteredSubjects.slice(startIndex, endIndex);

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}>
      
      {/* TOOLBAR LAYER: Multi-Property Search Filtering */}
      <Box sx={{ display: "flex", justifyContent: "flex-start", mb: 1 }}>
        <TextField
          placeholder="Search by subject name or catalog code..."
          variant="outlined"
          size="small"
          value={searchQuery}
          onChange={handleSearchChange}
          sx={{
            width: { xs: "100%", sm: "400px" },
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
        <Table sx={{ minWidth: 650 }} aria-label="curriculum master catalog registry table">
          <TableHead sx={{ bgcolor: "#f8fafc" }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2, borderRadius: "8px 0 0 8px" }}>
                Track ID
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Catalog Code
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Subject Specification Title
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.primary", py: 2 }}>
                Status
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, color: "text.primary", py: 2, pr: 3, borderRadius: "0 8px 8px 0" }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paginatedSubjects.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary" variant="body2" sx={{ fontWeight: 500 }}>
                    No matching curriculum profiles found in this inventory domain.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              paginatedSubjects.map((row) => (
                <TableRow
                  key={row.id}
                  sx={{
                    "&:last-child td, &:last-child th": { border: 0 },
                    transition: "background-color 0.2s ease",
                    "&:hover": { bgcolor: "rgba(0, 0, 0, 0.01)" },
                  }}
                >
                  {/* Track ID Column */}
                  <TableCell sx={{ py: 2 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontFamily: "monospace", color: "text.secondary", fontWeight: 500 }}
                    >
                      #{row.id}
                    </Typography>
                  </TableCell>

                  {/* Catalog Code Column */}
                  <TableCell sx={{ py: 2 }}>
                    <Typography
                      variant="body2"
                      sx={{ fontFamily: "monospace", fontWeight: 700, color: "secondary.main" }}
                    >
                      {row.code}
                    </Typography>
                  </TableCell>

                  {/* Subject Title Column */}
                  <TableCell sx={{ py: 2 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: "primary.main" }}>
                      {row.name}
                    </Typography>
                  </TableCell>

                  <TableCell sx={{ py: 2 }}>
                    <Chip
                      label={row.status || "ACTIVE"}
                      size="small"
                      color={row.status === "ACTIVE" ? "success" : row.status === "INACTIVE" ? "default" : "warning"}
                      sx={{ fontWeight: 700 }}
                    />
                  </TableCell>

                  {/* Row Management Action Tools */}
                  <TableCell align="right" sx={{ py: 2, pr: 2 }}>
                    <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                      <Tooltip title="Modify Specification" arrow>
                        <span>
                        <IconButton
                          size="small"
                          disabled={!canManage || row.status === "ARCHIVED"}
                          onClick={() => onEditClick(row)}
                          sx={{
                            color: "text.secondary",
                            "&:hover": { color: "primary.main", bgcolor: "rgba(26, 32, 44, 0.04)" },
                          }}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip title={row.status === "ARCHIVED" ? "Already archived" : "Archive Subject"} arrow>
                        <span>
                        <IconButton
                          size="small"
                          disabled={!canManage || row.status === "ARCHIVED"}
                          onClick={() => onDeleteClick(row)}
                          sx={{
                            color: "text.secondary",
                            "&:hover": { color: "error.main", bgcolor: "rgba(211, 47, 47, 0.04)" },
                          }}
                        >
                          <DeleteOutlineOutlinedIcon fontSize="small" />
                        </IconButton>
                        </span>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* FOOTER PAGINATION LAYER */}
      <TablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={filteredSubjects.length}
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

export default SubjectTable;
