import { useState } from "react";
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
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ChipMui from "@mui/material/Chip";

// Icon Imports — Corrected suffix nomenclature to prevent compilation errors
import SearchIcon from "@mui/icons-material/Search";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined"; 
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

function ClassroomTable({ classrooms, onViewClick, onEditClick, onDeleteClick, canManage = true }) {
  const [searchTerm, setSearchTerm] = useState("");

  // Safety filter fallback check protects against missing or null array inputs
  const filteredClassrooms = (classrooms || []).filter((classroom) =>
    classroom?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    classroom?.classTeacher?.fullName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      
      {/* FILTER SEARCH UTILITY */}
      <Box sx={{ display: "flex", justifyContent: "flex-start" }}>
        <TextField
          placeholder="Search classrooms or teachers..."
          variant="outlined"
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{
            width: "360px",
            "& .MuiOutlinedInput-root": {
              borderRadius: "10px",
              bgcolor: "#fafafa",
            },
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: "text.disabled", fontSize: 20 }} />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      {/* RENDER DATA MATRIX */}
      <TableContainer sx={{ borderRadius: "12px", border: "1px solid #edf2f7", bgcolor: "white" }}>
        <Table sx={{ minWidth: 600 }} aria-label="classroom data ledger">
          <TableHead sx={{ bgcolor: "#f8fafc" }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "15%" }}>
                Tracking ID
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "40%" }}>
                Classroom Designation Name
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "30%" }}>
                Assigned Class Teacher
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "15%" }}>
                Status
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, color: "text.secondary", width: "15%", pr: 3 }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          
          <TableBody>
            {filteredClassrooms.length > 0 ? (
              filteredClassrooms.map((classroom) => (
                <TableRow key={classroom.id} hover>
                  
                  {/* ID COLUMN */}
                  <TableCell sx={{ fontWeight: 600, color: "text.secondary" }}>
                    #{classroom.id}
                  </TableCell>

                  {/* CLASS CONTAINER NAME COLUMN */}
                  <TableCell>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <MeetingRoomOutlinedIcon sx={{ color: "secondary.main", fontSize: 20 }} />
                      <Typography variant="body2" sx={{ fontWeight: 600, color: "text.primary" }}>
                        {classroom.name}
                      </Typography>
                    </Box>
                  </TableCell>

                  {/* RELATION-MAPPED TEACHER DATA COLUMN */}
                  <TableCell>
                    {classroom.classTeacher && classroom.classTeacher.fullName ? (
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <AccountCircleOutlinedIcon sx={{ color: "text.disabled", fontSize: 18 }} />
                        <Typography variant="body2" sx={{ fontWeight: 500, color: "text.primary" }}>
                          {classroom.classTeacher.fullName}
                        </Typography>
                      </Box>
                    ) : (
                      <ChipMui 
                        label="Unassigned" 
                        size="small" 
                        variant="outlined" 
                        sx={{ borderRadius: "6px", color: "text.disabled", borderStyle: "dashed" }} 
                      />
                    )}
                  </TableCell>

                  <TableCell>
                    <ChipMui
                      label={classroom.status || "PLANNED"}
                      size="small"
                      color={classroom.status === "ACTIVE" ? "success" : classroom.status === "ARCHIVED" ? "warning" : "default"}
                      sx={{ fontWeight: 700 }}
                    />
                  </TableCell>

                  {/* MODIFICATION CONTROLS */}
                  <TableCell align="right" sx={{ pr: 2 }}>
                    <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                      <Tooltip title="View Classroom Roster" arrow>
                        <IconButton size="small" onClick={() => onViewClick(classroom)} sx={{ color: "text.secondary", "&:hover": { color: "secondary.main" } }}>
                          <VisibilityOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Modify Classroom Configuration" arrow>
                        <span>
                        <IconButton
                          size="small"
                          disabled={!canManage || classroom.status !== "PLANNED"}
                          onClick={() => onEditClick(classroom)}
                          sx={{ color: "text.secondary", "&:hover": { color: "primary.main" } }}
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip title={classroom.status === "PLANNED" ? "Archive Classroom" : "Only planned classrooms can be archived manually"} arrow>
                        <span>
                        <IconButton
                          size="small"
                          disabled={!canManage || classroom.status !== "PLANNED"}
                          onClick={() => onDeleteClick(classroom)}
                          sx={{ color: "text.secondary", "&:hover": { color: "error.main" } }}
                        >
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                        </span>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                    No classroom records match the active search criteria.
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

export default ClassroomTable;
