import React, { useState } from "react";
import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import Chip from "@mui/material/Chip";

import SearchIcon from "@mui/icons-material/Search";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";

function ClassroomSubjectTable({ allocations = [], onEditClick, onDeleteClick }) {
  const [searchTerm, setSearchTerm] = useState("");

  const query = searchTerm.toLowerCase().trim();
  const filteredAllocations = allocations.filter((allocation) => {
    if (!query) return true;

    return (
      allocation.classroom?.name?.toLowerCase().includes(query) ||
      allocation.subject?.name?.toLowerCase().includes(query) ||
      allocation.subject?.code?.toLowerCase().includes(query) ||
      allocation.teacher?.fullName?.toLowerCase().includes(query) ||
      allocation.teacher?.empNo?.toLowerCase().includes(query)
    );
  });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Box sx={{ display: "flex", justifyContent: "flex-start" }}>
        <TextField
          placeholder="Search classroom, subject, or teacher..."
          variant="outlined"
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{
            width: { xs: "100%", sm: "420px" },
            "& .MuiOutlinedInput-root": {
              borderRadius: "10px",
              bgcolor: "#f8fafc",
              "& fieldset": { borderColor: "#e2e8f0" },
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

      <TableContainer sx={{ borderRadius: "12px", border: "1px solid #edf2f7", bgcolor: "white" }}>
        <Table sx={{ minWidth: 780 }} aria-label="classroom subject allocation table">
          <TableHead sx={{ bgcolor: "#f8fafc" }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "12%" }}>
                Track ID
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "25%" }}>
                Classroom
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "28%" }}>
                Subject
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "25%" }}>
                Assigned Teacher
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, color: "text.secondary", width: "10%", pr: 3 }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {filteredAllocations.length > 0 ? (
              filteredAllocations.map((allocation) => (
                <TableRow key={allocation.id} hover>
                  <TableCell sx={{ fontWeight: 600, color: "text.secondary" }}>
                    #{allocation.id}
                  </TableCell>

                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <MeetingRoomOutlinedIcon sx={{ color: "secondary.main", fontSize: 20 }} />
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {allocation.classroom?.name || "Unassigned Classroom"}
                      </Typography>
                    </Box>
                  </TableCell>

                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <MenuBookOutlinedIcon sx={{ color: "primary.main", fontSize: 20 }} />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {allocation.subject?.name || "Unassigned Subject"}
                        </Typography>
                        {allocation.subject?.code && (
                          <Chip
                            label={allocation.subject.code}
                            size="small"
                            sx={{
                              mt: 0.5,
                              height: 20,
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 700,
                              color: "secondary.main",
                              bgcolor: "rgba(242, 153, 74, 0.08)",
                            }}
                          />
                        )}
                      </Box>
                    </Box>
                  </TableCell>

                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <AccountCircleOutlinedIcon sx={{ color: "text.disabled", fontSize: 18 }} />
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {allocation.teacher?.fullName || "No Teacher Bound"}
                      </Typography>
                    </Box>
                  </TableCell>

                  <TableCell align="right" sx={{ pr: 2 }}>
                    <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                      <Tooltip title="Modify Allocation" arrow>
                        <IconButton
                          size="small"
                          onClick={() => onEditClick(allocation)}
                          sx={{ color: "text.secondary", "&:hover": { color: "primary.main" } }}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Remove Allocation" arrow>
                        <IconButton
                          size="small"
                          onClick={() => onDeleteClick(allocation)}
                          sx={{ color: "text.secondary", "&:hover": { color: "error.main" } }}
                        >
                          <DeleteOutlineOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                    No classroom subject assignments match the active search criteria.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export default ClassroomSubjectTable;
