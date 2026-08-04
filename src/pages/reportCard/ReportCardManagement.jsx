import React, { useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";

import { ClassroomService, EnrollmentService, ReportCardService } from "../../services/api";
import { getStudentDisplayName } from "../../utils/studentNames";
import { formatDecimal } from "../../utils/formatters";

const formatNumber = (value) => formatDecimal(value);

function ReportCardManagement() {
  const [classrooms, setClassrooms] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedClassroom, setSelectedClassroom] = useState(null);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [termNumber, setTermNumber] = useState(1);
  const [reportCard, setReportCard] = useState(null);
  const [loadingClassrooms, setLoadingClassrooms] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadClassrooms = async () => {
      try {
        const assignedClassrooms = (await ClassroomService.getClassTeacherAssignments()) || [];
        setClassrooms(assignedClassrooms.filter((classroom) => (classroom.status || "ACTIVE") === "ACTIVE"
          && classroom.academicYear?.status === "CURRENT"));
      } catch (err) {
        setError(err.message || err || "Unable to load current-year classrooms.");
      } finally {
        setLoadingClassrooms(false);
      }
    };

    loadClassrooms();
  }, []);

  useEffect(() => {
    const loadStudents = async () => {
      setSelectedEnrollment(null);
      setReportCard(null);
      if (!selectedClassroom) {
        setEnrollments([]);
        return;
      }

      setLoadingStudents(true);
      setError("");
      try {
        setEnrollments((await EnrollmentService.getByClassroom(selectedClassroom.id)) || []);
      } catch (err) {
        setError(err.message || err || "Unable to load enrolled students.");
      } finally {
        setLoadingStudents(false);
      }
    };

    loadStudents();
  }, [selectedClassroom]);

  const selectedStudentLabel = useMemo(() => {
    if (!selectedEnrollment?.student) return "";
    const { admissionNo } = selectedEnrollment.student;
    return `${getStudentDisplayName(selectedEnrollment.student)}${admissionNo ? ` (${admissionNo})` : ""}`;
  }, [selectedEnrollment]);

  const generateReportCard = async () => {
    if (!selectedEnrollment) {
      setError("Please select a classroom and enrolled student.");
      return;
    }

    setGenerating(true);
    setError("");
    try {
      setReportCard(await ReportCardService.getByEnrollmentAndTerm(selectedEnrollment.id, termNumber));
    } catch (err) {
      setReportCard(null);
      setError(err.message || err || "Unable to generate this report card.");
    } finally {
      setGenerating(false);
    }
  };

  const passCount = reportCard?.subjectDetails?.filter((subject) => subject.status === "Pass").length || 0;
  const subjectCount = reportCard?.subjectDetails?.length || 0;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <style>{`
        @page { size: A4 portrait; margin: 12mm; }
        @media print {
          html, body { background: white !important; }
          body * { visibility: hidden !important; }
          #report-card, #report-card * { visibility: visible !important; }
          #report-card {
            position: absolute !important;
            inset: 0 auto auto 0 !important;
            width: 100% !important;
            border: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            overflow: visible !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          #report-card .report-card-no-print { display: none !important; }
          #report-card table { break-inside: avoid; }
        }
      `}</style>
      <Card elevation={0} sx={{ p: 3, border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
          <DescriptionOutlinedIcon sx={{ color: "secondary.main" }} />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>Student Report Cards</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Generate a term performance summary from the marks recorded for an enrolled student.
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(240px, 1.1fr) minmax(280px, 1.3fr) 130px auto" }, gap: 2, alignItems: "center" }}>
          <Autocomplete
            options={classrooms}
            loading={loadingClassrooms}
            value={selectedClassroom}
            onChange={(event, value) => setSelectedClassroom(value)}
            getOptionLabel={(option) => `${option?.name || "Unnamed Classroom"}${option?.academicYear?.name ? ` (${option.academicYear.name})` : ""}`}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => <TextField {...params} label="Classroom" size="small" required sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }} />}
          />
          <Autocomplete
            options={enrollments}
            loading={loadingStudents}
            disabled={!selectedClassroom}
            value={selectedEnrollment}
            onChange={(event, value) => { setSelectedEnrollment(value); setReportCard(null); }}
            getOptionLabel={(option) => {
              const student = option?.student;
              return `${getStudentDisplayName(student)}${student?.admissionNo ? ` (${student.admissionNo})` : ""}`;
            }}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => <TextField {...params} label="Student" size="small" required sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }} />}
          />
          <TextField select label="Term" size="small" value={termNumber} onChange={(event) => { setTermNumber(Number(event.target.value)); setReportCard(null); }} sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}>
            <MenuItem value={1}>Term 1</MenuItem>
            <MenuItem value={2}>Term 2</MenuItem>
            <MenuItem value={3}>Term 3</MenuItem>
          </TextField>
          <Button variant="contained" disableElevation startIcon={!generating && <DescriptionOutlinedIcon />} onClick={generateReportCard} disabled={generating || !selectedEnrollment} sx={{ bgcolor: "secondary.main", borderRadius: "10px", textTransform: "none", fontWeight: 700, py: 1, "&:hover": { bgcolor: "#e08534" } }}>
            {generating ? <CircularProgress size={20} sx={{ color: "white" }} /> : "Generate"}
          </Button>
        </Box>
      </Card>

      {error && <Alert severity="error" variant="filled" sx={{ borderRadius: "10px" }}>{error}</Alert>}

      {generating ? (
        <Card elevation={0} sx={{ minHeight: 360, display: "grid", placeItems: "center", border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
          <Box sx={{ textAlign: "center" }}><CircularProgress color="secondary" /><Typography variant="body2" color="text.secondary" sx={{ mt: 2, fontWeight: 500 }}>Compiling report card...</Typography></Box>
        </Card>
      ) : reportCard ? (
        <Card id="report-card" elevation={0} sx={{ overflow: "hidden", border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
          <Box sx={{ p: { xs: 3, md: 4 }, bgcolor: "primary.main", color: "white", display: "flex", justifyContent: "space-between", gap: 3, flexWrap: "wrap" }}>
            <Box>
              <Typography variant="overline" sx={{ color: "rgba(255,255,255,0.72)", fontWeight: 800, letterSpacing: 1 }}>Bodhiraja Pirivena</Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.25 }}>Academic Performance Report</Typography>
              <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.72)", mt: 0.5 }}>Term {reportCard.termNumber} student report card</Typography>
            </Box>
            <Button className="report-card-no-print" variant="outlined" startIcon={<PrintOutlinedIcon />} onClick={() => window.print()} sx={{ alignSelf: "center", borderColor: "rgba(255,255,255,0.45)", color: "white", borderRadius: "10px", textTransform: "none", fontWeight: 700, "&:hover": { borderColor: "white", bgcolor: "rgba(255,255,255,0.08)" } }}>Print</Button>
          </Box>

          <Box sx={{ p: { xs: 3, md: 4 } }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1.4fr 1fr 1fr" }, gap: 2, mb: 3 }}>
              <ReportIdentity icon={<SchoolOutlinedIcon />} label="Student" value={reportCard.studentName} subValue={reportCard.admissionNumber} />
              <ReportIdentity icon={<MeetingRoomOutlinedIcon />} label="Classroom" value={reportCard.classroomName} />
              <ReportIdentity icon={<DescriptionOutlinedIcon />} label="Assessment" value={`Term ${reportCard.termNumber}`} subValue={selectedStudentLabel ? "Generated from recorded marks" : ""} />
            </Box>

            <Divider sx={{ mb: 3 }} />

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 2, mb: 4 }}>
              <Metric label="Total Marks" value={formatNumber(reportCard.totalMarks)} />
              <Metric label="Average" value={`${formatNumber(reportCard.averagePercentage)}%`} accent />
              <Metric label="Class Rank" value={`${reportCard.classRank || "—"} / ${reportCard.totalStudentsInClass || "—"}`} />
              <Metric label="Subjects Passed" value={`${passCount} / ${subjectCount}`} success={passCount === subjectCount && subjectCount > 0} />
            </Box>

            <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1.5 }}>Subject Performance</Typography>
            <TableContainer sx={{ border: "1px solid #edf2f7", borderRadius: "12px" }}>
              <Table aria-label="report card marks"><TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow>
                <TableCell sx={{ fontWeight: 700, color: "text.secondary" }}>Subject</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: "text.secondary" }}>Mark</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: "text.secondary" }}>Result</TableCell>
              </TableRow></TableHead><TableBody>
                {(reportCard.subjectDetails || []).map((subject) => {
                  const passed = subject.status === "Pass";
                  return <TableRow key={subject.subjectName} hover><TableCell sx={{ fontWeight: 600 }}>{subject.subjectName}</TableCell><TableCell align="right" sx={{ fontFamily: "monospace", fontWeight: 700 }}>{formatNumber(subject.marksObtained)}</TableCell><TableCell align="right"><Chip label={subject.status} size="small" sx={{ minWidth: 58, borderRadius: "6px", fontWeight: 700, bgcolor: passed ? "rgba(46, 125, 50, 0.08)" : "rgba(211, 47, 47, 0.08)", color: passed ? "#2e7d32" : "#d32f2f" }} /></TableCell></TableRow>;
                })}
              </TableBody></Table>
            </TableContainer>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 3, color: "text.secondary" }}><WorkspacePremiumOutlinedIcon sx={{ fontSize: 18, color: "secondary.main" }} /><Typography variant="caption" sx={{ fontWeight: 600 }}>This report is generated from the marks currently recorded in the system.</Typography></Box>
          </Box>
        </Card>
      ) : (
        <Card elevation={0} sx={{ minHeight: 360, display: "grid", placeItems: "center", border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white", p: 4 }}>
          <Box sx={{ textAlign: "center", color: "text.secondary" }}><DescriptionOutlinedIcon sx={{ fontSize: 42, color: "#cbd5e0", mb: 1 }} /><Typography sx={{ fontWeight: 700 }}>Select a student to generate a report card</Typography><Typography variant="body2" sx={{ mt: 0.5 }}>The report will include recorded marks, average, and class rank for the selected term.</Typography></Box>
        </Card>
      )}
    </Box>
  );
}

function ReportIdentity({ icon, label, value, subValue }) {
  return <Box sx={{ display: "flex", gap: 1.25, alignItems: "center", p: 1.5, borderRadius: "10px", bgcolor: "#f8fafc" }}><Box sx={{ color: "secondary.main", display: "grid", placeItems: "center" }}>{icon}</Box><Box><Typography variant="caption" color="text.secondary" sx={{ display: "block", fontWeight: 800, textTransform: "uppercase", fontSize: "9px", letterSpacing: 0.6 }}>{label}</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>{value || "—"}</Typography>{subValue && <Typography variant="caption" color="text.secondary">{subValue}</Typography>}</Box></Box>;
}

function Metric({ label, value, accent, success }) {
  return <Box sx={{ p: 2, border: "1px solid #edf2f7", borderRadius: "12px", bgcolor: accent ? "rgba(242, 153, 74, 0.08)" : success ? "rgba(46, 125, 50, 0.06)" : "white" }}><Typography variant="caption" color="text.secondary" sx={{ display: "block", fontWeight: 800, textTransform: "uppercase", fontSize: "9px", letterSpacing: 0.6 }}>{label}</Typography><Typography variant="h6" sx={{ mt: 0.5, fontWeight: 800, color: accent ? "#b65f14" : success ? "#2e7d32" : "primary.main" }}>{value}</Typography></Box>;
}

export default ReportCardManagement;
