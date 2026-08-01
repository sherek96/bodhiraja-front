import { useEffect, useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Drawer, IconButton, LinearProgress, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DownloadIcon from "@mui/icons-material/Download";
import PrintIcon from "@mui/icons-material/Print";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import { ClassroomService } from "../../services/api";

const csv = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export default function ClassroomRosterDrawer({ open, classroom, onClose, onStudentClick }) {
  const [roster, setRoster] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !classroom?.id) return;
    setRoster(null);
    setLoading(true);
    setError("");
    ClassroomService.getRoster(classroom.id).then(setRoster)
      .catch((err) => setError(err?.message || String(err) || "Unable to load classroom roster."))
      .finally(() => setLoading(false));
  }, [open, classroom]);

  const downloadCsv = () => {
    if (!roster) return;
    const headings = ["Student", "Admission Number", "Type", "Student Status", "Enrollment Status", "Enrollment Date", "Academic Year", "Attendance", "Subjects", "Recent Examination"];
    const rows = roster.students.map((student) => [student.fullName, student.admissionNo, student.studentType, student.studentStatus,
      student.enrollmentStatus || (student.enrollmentActive ? "Active" : "Completed"), student.enrollmentDate, roster.academicYear,
      student.attendancePercentage == null ? "No records" : `${student.attendancePercentage}%`,
      student.subjects.map((subject) => `${subject.code} ${subject.name}`).join("; "),
      student.latestTerm == null ? "No results" : `Term ${student.latestTerm}: ${student.recentExamAverage}%`]);
    const content = [headings, ...rows].map((row) => row.map(csv).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${roster.classroomName.replaceAll(" ", "-").toLowerCase()}-roster.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const capacity = roster?.capacity || classroom?.capacity || 40;
  const count = roster?.studentCount || 0;
  const usage = Math.min(100, capacity ? count * 100 / capacity : 0);

  return <>
    <style>{`@media print { body * { visibility: hidden !important; } #classroom-roster-print, #classroom-roster-print * { visibility: visible !important; } #classroom-roster-print { position: absolute; inset: 0; width: 100%; padding: 24px; background: white; } .roster-no-print { display: none !important; } }`}</style>
    <Drawer anchor="right" open={open} onClose={onClose} slotProps={{ paper: { sx: { width: { xs: "100%", lg: 1100 }, maxWidth: "100%" } } }}>
      <Box id="classroom-roster-print" sx={{ minHeight: "100%", bgcolor: "white" }}>
        <Box sx={{ px: 3, py: 2, borderBottom: "1px solid #edf2f7", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
          <Box><Typography variant="h6" fontWeight={800}>{roster?.classroomName || classroom?.name || "Classroom"}</Typography><Typography variant="body2" color="text.secondary">Classroom roster · {roster?.academicYear || classroom?.academicYear?.name || "Academic year unavailable"}</Typography></Box>
          <Box className="roster-no-print" sx={{ display: "flex", gap: 1 }}><Button startIcon={<DownloadIcon />} onClick={downloadCsv} disabled={!roster?.students?.length}>CSV</Button><Button startIcon={<PrintIcon />} onClick={() => window.print()} disabled={!roster}>Print / Save PDF</Button><IconButton onClick={onClose}><CloseIcon /></IconButton></Box>
        </Box>
        <Box sx={{ p: 3 }}>
          {loading && <Box sx={{ py: 10, display: "grid", placeItems: "center", gap: 2 }}><CircularProgress /><Typography color="text.secondary">Loading classroom roster…</Typography></Box>}
          {error && <Alert severity="error">{error}</Alert>}
          {!loading && roster && <>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 2, mb: 3 }}>
              <Box sx={{ p: 2, border: "1px solid #edf2f7", borderRadius: 2 }}><Typography variant="caption" color="text.secondary">ACTIVE STUDENTS</Typography><Typography variant="h4" fontWeight={800}>{count}</Typography></Box>
              <Box sx={{ p: 2, border: "1px solid #edf2f7", borderRadius: 2 }}><Typography variant="caption" color="text.secondary">CAPACITY</Typography><Typography variant="h4" fontWeight={800}>{capacity}</Typography><LinearProgress variant="determinate" value={usage} color={count > capacity ? "error" : "primary"} sx={{ mt: 1 }} /></Box>
              <Box sx={{ p: 2, border: "1px solid #edf2f7", borderRadius: 2 }}><Typography variant="caption" color="text.secondary">SUBJECTS</Typography><Typography variant="h4" fontWeight={800}>{roster.subjects.length}</Typography></Box>
            </Box>
            {count > capacity && <Alert severity="warning" sx={{ mb: 2 }}>This classroom is over capacity by {count - capacity} student{count - capacity === 1 ? "" : "s"}.</Alert>}
            <TableContainer sx={{ border: "1px solid #edf2f7", borderRadius: 2 }}><Table size="small" sx={{ minWidth: 1050 }}><TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow>{["Student", "Type / Status", "Enrollment Date", "Attendance", "Subject enrolments", "Recent examination", ""].map((label) => <TableCell key={label} align={label === "" ? "right" : "left"} sx={{ fontWeight: 800 }}>{label}</TableCell>)}</TableRow></TableHead><TableBody>
              {roster.students.length ? roster.students.map((student) => <TableRow key={student.enrollmentId} hover>
                <TableCell><Box sx={{ display: "flex", gap: 1, alignItems: "center" }}><SchoolOutlinedIcon color="primary" fontSize="small" /><Box><Typography variant="body2" fontWeight={700}>{student.fullName}</Typography><Typography variant="caption" color="text.secondary">{student.admissionNo}</Typography></Box></Box></TableCell>
                <TableCell><Typography variant="body2">{student.studentType?.replaceAll("_", " ")}</Typography><Chip size="small" label={student.studentStatus?.replaceAll("_", " ")} color={student.studentStatus === "ACTIVE" ? "success" : "default"} /></TableCell>
                <TableCell><Typography variant="body2" fontWeight={700}>{student.enrollmentDate ? new Date(`${student.enrollmentDate}T00:00:00`).toLocaleDateString() : "No enrollment date"}</Typography><Typography variant="caption" display="block" color="text.secondary">{roster.academicYear}</Typography><Chip size="small" label={student.enrollmentStatus || (student.enrollmentActive ? "ACTIVE" : "COMPLETED")} color={student.enrollmentStatus === "ACTIVE" || student.enrollmentActive ? "success" : "warning"} sx={{ mt: 0.5 }} /></TableCell>
                <TableCell>{student.attendancePercentage == null ? <Typography variant="caption" color="text.secondary">No records</Typography> : <Chip size="small" label={`${student.attendancePercentage}%`} color={student.attendancePercentage >= 80 ? "success" : student.attendancePercentage >= 60 ? "warning" : "error"} />}</TableCell>
                <TableCell><Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, maxWidth: 260 }}>{student.subjects.length ? student.subjects.map((subject) => <Chip key={subject.id} size="small" variant="outlined" label={`${subject.code} · ${subject.name}`} />) : <Typography variant="caption" color="text.secondary">No subjects assigned</Typography>}</Box></TableCell>
                <TableCell>{student.latestTerm == null ? <Typography variant="caption" color="text.secondary">No results</Typography> : <Box><Typography variant="body2" fontWeight={700}>{student.recentExamAverage}% average</Typography><Typography variant="caption" color="text.secondary">Term {student.latestTerm}</Typography></Box>}</TableCell>
                <TableCell align="right" className="roster-no-print"><Tooltip title="View student profile"><IconButton size="small" onClick={() => onStudentClick(student)}><VisibilityOutlinedIcon fontSize="small" /></IconButton></Tooltip></TableCell>
              </TableRow>) : <TableRow><TableCell colSpan={7} align="center" sx={{ py: 7 }}>No students are enrolled in this classroom.</TableCell></TableRow>}
            </TableBody></Table></TableContainer>
          </>}
        </Box>
      </Box>
    </Drawer>
  </>;
}
