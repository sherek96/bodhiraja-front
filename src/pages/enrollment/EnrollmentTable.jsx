import { useState } from "react";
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
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import { getStudentDisplayName } from "../../utils/studentNames";

const STUDENT_TYPE_CONFIG = {
  MONK: { label: "Monk", bg: "rgba(230, 126, 34, 0.12)", text: "#d35400" },
  LAY: { label: "Lay Student", bg: "rgba(113, 128, 150, 0.12)", text: "#4a5568" },
};

const ENROLLMENT_STATUS_CONFIG = {
  ACTIVE: { label: "Active", bg: "rgba(46, 125, 50, 0.08)", text: "#2e7d32" },
  PROMOTED: { label: "Promoted", bg: "rgba(25, 118, 210, 0.08)", text: "#1976d2" },
  WITHDRAWN: { label: "Withdrawn", bg: "rgba(211, 47, 47, 0.08)", text: "#d32f2f" },
  COMPLETED: { label: "Completed", bg: "rgba(113, 128, 150, 0.12)", text: "#4a5568" },
};

function EnrollmentTable({ enrollments = [], onEditClick, onDeleteClick, canManage = true }) {
  const [searchTerm, setSearchTerm] = useState("");

  const query = searchTerm.toLowerCase().trim();
  const filteredEnrollments = enrollments.filter((enrollment) => {
    if (!query) return true;

    return (
      enrollment.student?.fullName?.toLowerCase().includes(query) ||
      enrollment.student?.ordinationName?.toLowerCase().includes(query) ||
      enrollment.student?.admissionNo?.toLowerCase().includes(query) ||
      enrollment.classroom?.name?.toLowerCase().includes(query) ||
      enrollment.classroom?.academicYear?.name?.toLowerCase().includes(query)
    );
  });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      <Box sx={{ display: "flex", justifyContent: "flex-start" }}>
        <TextField
          placeholder="Search student, admission no, classroom, or year..."
          variant="outlined"
          size="small"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{
            width: { xs: "100%", sm: "460px" },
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
        <Table sx={{ minWidth: 940 }} aria-label="student enrollment registry table">
          <TableHead sx={{ bgcolor: "#f8fafc" }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "12%" }}>
                Track ID
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "34%" }}>
                Student
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "28%" }}>
                Classroom
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "16%" }}>
                Academic Year
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "14%" }}>
                Enrollment
              </TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, color: "text.secondary", width: "10%", pr: 3 }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {filteredEnrollments.length > 0 ? (
              filteredEnrollments.map((enrollment) => {
                const enrollmentStatus = enrollment.status || (enrollment.isActive === false ? "COMPLETED" : "ACTIVE");
                const statusConfig = ENROLLMENT_STATUS_CONFIG[enrollmentStatus] || ENROLLMENT_STATUS_CONFIG.COMPLETED;
                const typeConfig =
                  STUDENT_TYPE_CONFIG[enrollment.student?.studentType] || {
                    label: enrollment.student?.studentType || "Student",
                    bg: "rgba(0,0,0,0.04)",
                    text: "#2d3748",
                  };

                return (
                  <TableRow key={enrollment.id} hover>
                    <TableCell sx={{ fontWeight: 600, color: "text.secondary" }}>
                      #{enrollment.id}
                    </TableCell>

                    <TableCell>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <SchoolOutlinedIcon sx={{ color: "secondary.main", fontSize: 20 }} />
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {getStudentDisplayName(enrollment.student, "Unassigned Student")}
                          </Typography>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.5 }}>
                            {enrollment.student?.admissionNo && (
                              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "monospace" }}>
                                {enrollment.student.admissionNo}
                              </Typography>
                            )}
                            <Chip
                              label={typeConfig.label}
                              size="small"
                              sx={{
                                height: 20,
                                borderRadius: "6px",
                                fontSize: "11px",
                                fontWeight: 700,
                                bgcolor: typeConfig.bg,
                                color: typeConfig.text,
                              }}
                            />
                          </Box>
                        </Box>
                      </Box>
                    </TableCell>

                    <TableCell>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                        <MeetingRoomOutlinedIcon sx={{ color: "primary.main", fontSize: 20 }} />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {enrollment.classroom?.name || "Unassigned Classroom"}
                        </Typography>
                      </Box>
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: "text.secondary" }}>
                        {enrollment.classroom?.academicYear?.name || "N/A"}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                          <EventOutlinedIcon sx={{ color: "text.secondary", fontSize: 16 }} />
                          <Typography variant="caption" sx={{ fontWeight: 600, color: "text.secondary" }}>
                            {enrollment.enrollmentDate || "—"}
                          </Typography>
                        </Box>
                        <Chip label={statusConfig.label} size="small" sx={{ alignSelf: "flex-start", height: 20, borderRadius: "6px", fontSize: "11px", fontWeight: 700, bgcolor: statusConfig.bg, color: statusConfig.text }} />
                      </Box>
                    </TableCell>

                    <TableCell align="right" sx={{ pr: 2 }}>
                      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1 }}>
                        <Tooltip title="Modify Enrollment" arrow>
                          <span>
                          <IconButton
                            size="small"
                            disabled={!canManage || enrollmentStatus !== "ACTIVE"}
                            onClick={() => onEditClick(enrollment)}
                            sx={{ color: "text.secondary", "&:hover": { color: "primary.main" } }}
                          >
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                          </span>
                        </Tooltip>

                        <Tooltip title="Cancel Enrollment" arrow>
                          <span>
                          <IconButton
                            size="small"
                            disabled={!canManage || enrollmentStatus !== "ACTIVE"}
                            onClick={() => onDeleteClick(enrollment)}
                            sx={{ color: "text.secondary", "&:hover": { color: "error.main" } }}
                          >
                            <DeleteOutlineOutlinedIcon fontSize="small" />
                          </IconButton>
                          </span>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                    No enrollment records match the active search criteria.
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

export default EnrollmentTable;
