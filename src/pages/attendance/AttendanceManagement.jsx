import React, { useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import SearchIcon from "@mui/icons-material/Search";

import {
  AttendanceService,
  ClassroomService,
  EnrollmentService,
} from "../../services/api";

const todayIso = () => new Date().toISOString().slice(0, 10);
const ATTENDANCE_STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED", "LEAVE"];
const STATUS_CONFIG = {
  PRESENT: { label: "Present", color: "success" },
  ABSENT: { label: "Absent", color: "error" },
  LATE: { label: "Late", color: "warning" },
  EXCUSED: { label: "Excused", color: "info" },
  LEAVE: { label: "Leave", color: "default" },
};

function AttendanceManagement() {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  const [classrooms, setClassrooms] = useState([]);
  const [selectedClassroom, setSelectedClassroom] = useState(null);
  const [attendanceDate, setAttendanceDate] = useState(todayIso());
  const [enrollments, setEnrollments] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingClassrooms, setLoadingClassrooms] = useState(true);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadClassrooms = async () => {
      setLoadingClassrooms(true);
      setError("");
      try {
        const data = await ClassroomService.getAll();
        setClassrooms((data || []).filter((classroom) => classroom.status === "ACTIVE"));
      } catch (err) {
        console.error("Attendance classroom hydration failed:", err);
        setError(err.message || err || "Unable to load classroom options.");
      } finally {
        setLoadingClassrooms(false);
      }
    };

    loadClassrooms();
  }, []);

  const loadAttendanceSheet = async () => {
    if (!selectedClassroom || !attendanceDate) {
      setError("Please select a classroom and attendance date.");
      return;
    }

    setLoadingSheet(true);
    setError("");
    setSuccess("");
    try {
      const [classroomEnrollments, savedAttendance] = await Promise.all([
        EnrollmentService.getByClassroom(selectedClassroom.id),
        AttendanceService.getByClassroomAndDate(selectedClassroom.id, attendanceDate),
      ]);

      const savedByEnrollmentId = {};
      (savedAttendance || []).forEach((record) => {
        if (record.enrollment?.id) {
          savedByEnrollmentId[record.enrollment.id] = record;
        }
      });

      const nextAttendanceMap = {};
      (classroomEnrollments || []).forEach((enrollment) => {
        if (enrollment.status !== "ACTIVE" || enrollment.isActive === false) return;
        const savedRecord = savedByEnrollmentId[enrollment.id];
        nextAttendanceMap[enrollment.id] = {
          id: savedRecord?.id,
          status: savedRecord?.status || (savedRecord?.isPresent === false ? "ABSENT" : "PRESENT"),
          note: savedRecord?.note || "",
        };
      });

      setEnrollments((classroomEnrollments || []).filter(
        (enrollment) => enrollment.status === "ACTIVE" && enrollment.isActive !== false
      ));
      setAttendanceMap(nextAttendanceMap);
    } catch (err) {
      console.error("Attendance sheet load failed:", err);
      setError(err.message || err || "Unable to load attendance sheet.");
    } finally {
      setLoadingSheet(false);
    }
  };

  useEffect(() => {
    if (selectedClassroom && attendanceDate) {
      loadAttendanceSheet();
    }
  }, [selectedClassroom, attendanceDate]);

  const filteredEnrollments = useMemo(() => {
    const query = searchTerm.toLowerCase().trim();
    if (!query) return enrollments;

    return enrollments.filter((enrollment) => (
      enrollment.student?.fullName?.toLowerCase().includes(query) ||
      enrollment.student?.admissionNo?.toLowerCase().includes(query)
    ));
  }, [enrollments, searchTerm]);

  const presentCount = enrollments.filter((enrollment) =>
    ["PRESENT", "LATE"].includes(attendanceMap[enrollment.id]?.status || "PRESENT")
  ).length;
  const absentCount = enrollments.filter((enrollment) =>
    attendanceMap[enrollment.id]?.status === "ABSENT"
  ).length;

  const setAttendanceValue = (enrollmentId, field, value) => {
    setAttendanceMap((current) => ({
      ...current,
      [enrollmentId]: {
        ...current[enrollmentId],
        [field]: value,
      },
    }));
  };

  const handleSaveSheet = async () => {
    if (!selectedClassroom || !attendanceDate) {
      setError("Please select a classroom and attendance date.");
      return;
    }

    if (enrollments.length === 0) {
      setError("No enrolled students are available for this classroom.");
      return;
    }
    const historicalEdit = attendanceDate < todayIso()
      && Object.values(attendanceMap).some((record) => Boolean(record.id));
    if (!(await confirmSave({
      title: historicalEdit ? "Confirm historical attendance edit" : "Confirm attendance sheet",
      severity: historicalEdit ? "warning" : "info",
      notice: historicalEdit
        ? "This sheet contains previously saved attendance from an older date."
        : "Review the attendance statuses before saving.",
      message: `Save attendance for ${enrollments.length} student${enrollments.length === 1 ? "" : "s"}?${historicalEdit ? " This explicitly authorizes changes to older attendance." : ""}`,
      confirmLabel: historicalEdit ? "Confirm historical edit" : "Save attendance",
    }))) return;

    const payload = enrollments.map((enrollment) => {
      const attendanceState = attendanceMap[enrollment.id] || { status: "PRESENT", note: "" };
      return {
        ...(attendanceState.id && { id: attendanceState.id }),
        attendanceDate,
        status: attendanceState.status,
        note: attendanceState.note?.trim() || null,
        enrollment: { id: enrollment.id },
      };
    });

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const savedSheet = await AttendanceService.saveSheet(
        selectedClassroom.id, payload, historicalEdit
      );
      const nextMap = {};
      (savedSheet || []).forEach((record) => {
        if (record.enrollment?.id) {
          nextMap[record.enrollment.id] = {
            id: record.id,
            status: record.status || (record.isPresent === false ? "ABSENT" : "PRESENT"),
            note: record.note || "",
          };
        }
      });
      setAttendanceMap((current) => ({ ...current, ...nextMap }));
      setSuccess("Attendance sheet saved successfully.");
      showSaveSuccess("Attendance sheet saved successfully.");
    } catch (err) {
      setError(err.message || err || "Unable to save attendance sheet.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Card
        elevation={0}
        sx={{
          p: 3,
          border: "1px solid #edf2f7",
          borderRadius: "16px",
          bgcolor: "white",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
          <EventAvailableOutlinedIcon sx={{ color: "secondary.main" }} />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              Daily Attendance Sheet
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Select a classroom and date to mark the enrolled student roster.
            </Typography>
          </Box>
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "minmax(260px, 1.4fr) 180px auto auto" },
            gap: 2,
            alignItems: "center",
          }}
        >
          <Autocomplete
            options={classrooms}
            loading={loadingClassrooms}
            value={selectedClassroom}
            onChange={(event, value) => setSelectedClassroom(value)}
            getOptionLabel={(option) => {
              if (!option) return "";
              const year = option.academicYear?.name ? ` (${option.academicYear.name})` : "";
              return `${option.name || "Unnamed Classroom"}${year}`;
            }}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Classroom"
                size="small"
                required
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
              />
            )}
          />

          <TextField
            label="Date"
            type="date"
            size="small"
            required
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: {
                min: selectedClassroom?.academicYear?.startDate,
                max: [todayIso(), selectedClassroom?.academicYear?.endDate].filter(Boolean).sort()[0],
              },
            }}
            sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}
          />

          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadAttendanceSheet}
            disabled={loadingSheet || !selectedClassroom}
            sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600, py: 1 }}
          >
            Reload
          </Button>

          <Button
            variant="contained"
            disableElevation
            startIcon={!saving && <SaveOutlinedIcon />}
            onClick={handleSaveSheet}
            disabled={saving || loadingSheet || enrollments.length === 0}
            sx={{
              bgcolor: "secondary.main",
              borderRadius: "10px",
              textTransform: "none",
              fontWeight: 700,
              py: 1,
              "&:hover": { bgcolor: "#e08534" },
            }}
          >
            {saving ? <CircularProgress size={20} sx={{ color: "white" }} /> : "Save Sheet"}
          </Button>
        </Box>
      </Card>

      <Card
        elevation={0}
        sx={{
          p: 4,
          minHeight: "350px",
          border: "1px solid #edf2f7",
          borderRadius: "16px",
          bgcolor: "white",
        }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, mb: 3, flexWrap: "wrap" }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Classroom Attendance Registry
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.5 }}>
              {selectedClassroom ? selectedClassroom.name : "Choose a classroom to load the roster."}
            </Typography>
          </Box>

          <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
            <Chip
              label={`Present ${presentCount}`}
              size="small"
              sx={{ borderRadius: "6px", fontWeight: 700, bgcolor: "rgba(46, 125, 50, 0.08)", color: "#2e7d32" }}
            />
            <Chip
              label={`Absent ${absentCount}`}
              size="small"
              sx={{ borderRadius: "6px", fontWeight: 700, bgcolor: "rgba(211, 47, 47, 0.08)", color: "#d32f2f" }}
            />
          </Box>
        </Box>

        {error && (
          <Alert severity="error" variant="filled" sx={{ borderRadius: "10px", mb: 3 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ borderRadius: "10px", mb: 3 }}>
            {success}
          </Alert>
        )}

        {loadingSheet ? (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", py: 8, gap: 2 }}>
            <CircularProgress color="secondary" />
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Loading attendance sheet...
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <TextField
              placeholder="Search student or admission no..."
              variant="outlined"
              size="small"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              sx={{
                width: { xs: "100%", sm: "380px" },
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

            <TableContainer sx={{ borderRadius: "12px", border: "1px solid #edf2f7", bgcolor: "white" }}>
              <Table sx={{ minWidth: 720 }} aria-label="daily attendance sheet">
                <TableHead sx={{ bgcolor: "#f8fafc" }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "45%" }}>
                      Student
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "25%" }}>
                      Admission No
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "18%" }}>
                      Status
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "27%" }}>
                      Absence reason / note
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {filteredEnrollments.length > 0 ? (
                    filteredEnrollments.map((enrollment) => {
                      const attendanceStatus = attendanceMap[enrollment.id]?.status || "PRESENT";
                      const statusConfig = STATUS_CONFIG[attendanceStatus] || STATUS_CONFIG.PRESENT;

                      return (
                        <TableRow key={enrollment.id} hover>
                          <TableCell>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                              <SchoolOutlinedIcon sx={{ color: "secondary.main", fontSize: 20 }} />
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {enrollment.student?.fullName || "Unnamed Student"}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 600, color: "text.secondary" }}>
                              {enrollment.student?.admissionNo || "N/A"}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <TextField
                              select
                              size="small"
                              value={attendanceStatus}
                              onChange={(event) => setAttendanceValue(enrollment.id, "status", event.target.value)}
                              sx={{ minWidth: 130 }}
                            >
                              {ATTENDANCE_STATUSES.map((status) => (
                                <MenuItem key={status} value={status}>
                                  <Chip label={STATUS_CONFIG[status].label} color={STATUS_CONFIG[status].color} size="small" />
                                </MenuItem>
                              ))}
                            </TextField>
                          </TableCell>
                          <TableCell>
                            <TextField
                              size="small"
                              fullWidth
                              value={attendanceMap[enrollment.id]?.note || ""}
                              onChange={(event) => setAttendanceValue(enrollment.id, "note", event.target.value)}
                              placeholder={attendanceStatus === "PRESENT" ? "Optional note" : "Reason or note"}
                              slotProps={{ htmlInput: { maxLength: 500 } }}
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 8 }}>
                        <MeetingRoomOutlinedIcon sx={{ color: "text.disabled", mb: 1 }} />
                        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                          No enrolled students found for this classroom and search filter.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </Card>
    </Box>
  );
}

export default AttendanceManagement;
