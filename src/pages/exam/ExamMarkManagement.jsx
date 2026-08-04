import { useEffect, useMemo, useState } from "react";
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

import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import SearchIcon from "@mui/icons-material/Search";
import { getStudentDisplayName } from "../../utils/studentNames";

import {
  ClassroomService,
  ClassroomSubjectService,
  EnrollmentService,
  ExamMarkService,
} from "../../services/api";

const MARK_MIN = 0;
const MARK_MAX = 100;

function ExamMarkManagement() {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  const [classrooms, setClassrooms] = useState([]);
  const [classroomSubjects, setClassroomSubjects] = useState([]);
  const [selectedClassroom, setSelectedClassroom] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [termNumber, setTermNumber] = useState(1);
  const [enrollments, setEnrollments] = useState([]);
  const [marks, setMarks] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingClassrooms, setLoadingClassrooms] = useState(true);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadClassrooms = async () => {
      setLoadingClassrooms(true);
      try {
        const classroomData = (await ClassroomService.getAll()) || [];
        setClassrooms(classroomData.filter((classroom) => {
          const yearIsCurrent = classroom.academicYear?.status === "CURRENT"
            || classroom.academicYear?.isCurrent === true;
          const classroomIsActive = (classroom.status || "ACTIVE") === "ACTIVE";
          return yearIsCurrent && classroomIsActive;
        }));
      } catch (err) {
        setError(err.message || err || "Unable to load classroom options.");
      } finally {
        setLoadingClassrooms(false);
      }
    };

    loadClassrooms();
  }, []);

  useEffect(() => {
    const loadSubjects = async () => {
      if (!selectedClassroom) {
        setClassroomSubjects([]);
        setSelectedSubject(null);
        return;
      }

      setLoadingSubjects(true);
      setError("");
      setSelectedSubject(null);
      setEnrollments([]);
      setMarks({});
      try {
        setClassroomSubjects(
          (await ClassroomSubjectService.getByClassroom(selectedClassroom.id)) || []
        );
      } catch (err) {
        setError(err.message || err || "Unable to load subjects for this classroom.");
      } finally {
        setLoadingSubjects(false);
      }
    };

    loadSubjects();
  }, [selectedClassroom]);

  const loadMarkSheet = async () => {
    if (!selectedClassroom || !selectedSubject) {
      setError("Please select a classroom and subject.");
      return;
    }

    setLoadingSheet(true);
    setError("");
    setSuccess("");
    try {
      const [classroomEnrollments, savedMarks] = await Promise.all([
        EnrollmentService.getByClassroom(selectedClassroom.id),
        ExamMarkService.getGrid(selectedClassroom.id, selectedSubject.id, termNumber),
      ]);

      const savedByEnrollmentId = {};
      (savedMarks || []).forEach((record) => {
        if (record.enrollment?.id) savedByEnrollmentId[record.enrollment.id] = record;
      });

      const nextMarks = {};
      (classroomEnrollments || []).forEach((enrollment) => {
        const savedMark = savedByEnrollmentId[enrollment.id];
        nextMarks[enrollment.id] = {
          id: savedMark?.id,
          value: savedMark?.marksObtained ?? "",
        };
      });

      setEnrollments(classroomEnrollments || []);
      setMarks(nextMarks);
    } catch (err) {
      setError(err.message || err || "Unable to load the exam mark sheet.");
    } finally {
      setLoadingSheet(false);
    }
  };

  useEffect(() => {
    if (selectedClassroom && selectedSubject) loadMarkSheet();
  }, [selectedClassroom, selectedSubject, termNumber]);

  const filteredEnrollments = useMemo(() => {
    const query = searchTerm.toLowerCase().trim();
    if (!query) return enrollments;
    return enrollments.filter((enrollment) => (
      enrollment.student?.fullName?.toLowerCase().includes(query) ||
      enrollment.student?.admissionNo?.toLowerCase().includes(query)
    ));
  }, [enrollments, searchTerm]);

  const enteredMarks = enrollments
    .map((enrollment) => Number(marks[enrollment.id]?.value))
    .filter((value) => Number.isFinite(value));
  const average = enteredMarks.length
    ? (enteredMarks.reduce((sum, value) => sum + value, 0) / enteredMarks.length).toFixed(1)
    : null;
  const passCount = enteredMarks.filter((value) => value >= 40).length;

  const updateMark = (enrollmentId, value) => {
    if (value !== "" && (!/^\d{0,3}(\.\d{0,2})?$/.test(value) || Number(value) > MARK_MAX)) return;
    setMarks((current) => ({
      ...current,
      [enrollmentId]: { ...current[enrollmentId], value },
    }));
  };

  const handleSaveSheet = async () => {
    if (!selectedClassroom || !selectedSubject) {
      setError("Please select a classroom and subject.");
      return;
    }

    if (!enrollments.length) {
      setError("No enrolled students are available for this classroom.");
      return;
    }

    const incomplete = enrollments.some((enrollment) => marks[enrollment.id]?.value === "");
    if (incomplete) {
      setError("Enter a mark for every student before saving.");
      return;
    }
    if (!(await confirmSave({ title: "Confirm exam marks", message: `Save marks for ${enrollments.length} student${enrollments.length === 1 ? "" : "s"}?` }))) return;

    const payload = enrollments.map((enrollment) => {
      const mark = marks[enrollment.id];
      return {
        ...(mark.id && { id: mark.id }),
        termNumber,
        marksObtained: Number(mark.value),
        enrollment: { id: enrollment.id },
        subject: { id: selectedSubject.id },
      };
    });

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const savedSheet = await ExamMarkService.saveSheet(payload);
      const nextMarks = {};
      (savedSheet || []).forEach((record) => {
        if (record.enrollment?.id) {
          nextMarks[record.enrollment.id] = { id: record.id, value: record.marksObtained };
        }
      });
      setMarks((current) => ({ ...current, ...nextMarks }));
      setSuccess("Exam mark sheet saved successfully.");
      showSaveSuccess("Exam mark sheet saved successfully.");
    } catch (err) {
      setError(err.message || err || "Unable to save the exam mark sheet.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Card elevation={0} sx={{ p: 3, border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
          <FactCheckOutlinedIcon sx={{ color: "secondary.main" }} />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>Exam Mark Sheet</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Record term marks for enrolled students by classroom and subject.
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(220px, 1.2fr) minmax(220px, 1.2fr) 130px auto auto" }, gap: 2, alignItems: "center" }}>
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
            options={classroomSubjects.map((item) => item.subject).filter(Boolean)}
            loading={loadingSubjects}
            disabled={!selectedClassroom}
            value={selectedSubject}
            onChange={(event, value) => setSelectedSubject(value)}
            getOptionLabel={(option) => option?.name || "Unnamed Subject"}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => <TextField {...params} label="Subject" size="small" required sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }} />}
          />
          <TextField select label="Term" size="small" value={termNumber} onChange={(event) => setTermNumber(Number(event.target.value))} sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }}>
            <MenuItem value={1}>Term 1</MenuItem>
            <MenuItem value={2}>Term 2</MenuItem>
            <MenuItem value={3}>Term 3</MenuItem>
          </TextField>
          <Button variant="contained" disableElevation startIcon={!saving && <SaveOutlinedIcon />} onClick={handleSaveSheet} disabled={saving || loadingSheet || !enrollments.length} sx={{ bgcolor: "secondary.main", borderRadius: "10px", textTransform: "none", fontWeight: 700, py: 1, "&:hover": { bgcolor: "#e08534" } }}>
            {saving ? <CircularProgress size={20} sx={{ color: "white" }} /> : "Save Sheet"}
          </Button>
        </Box>
      </Card>

      <Card elevation={0} sx={{ p: 4, minHeight: "350px", border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, mb: 3, flexWrap: "wrap" }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Classroom Mark Registry</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.5 }}>
              {selectedClassroom && selectedSubject ? `${selectedClassroom.name} · ${selectedSubject.name} · Term ${termNumber}` : "Choose a classroom and subject to load the roster."}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
            <Chip label={`Entered ${enteredMarks.length}/${enrollments.length}`} size="small" sx={{ borderRadius: "6px", fontWeight: 700, bgcolor: "rgba(45, 55, 72, 0.08)", color: "primary.main" }} />
            <Chip label={`Pass ${passCount}`} size="small" sx={{ borderRadius: "6px", fontWeight: 700, bgcolor: "rgba(46, 125, 50, 0.08)", color: "#2e7d32" }} />
            <Chip label={`Average ${average ?? "—"}`} size="small" sx={{ borderRadius: "6px", fontWeight: 700, bgcolor: "rgba(242, 153, 74, 0.12)", color: "#b65f14" }} />
          </Box>
        </Box>

        {error && <Alert severity="error" variant="filled" sx={{ borderRadius: "10px", mb: 3 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ borderRadius: "10px", mb: 3 }}>{success}</Alert>}

        {loadingSheet ? (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", py: 8, gap: 2 }}>
            <CircularProgress color="secondary" />
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>Loading exam mark sheet...</Typography>
          </Box>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <TextField placeholder="Search student or admission no..." size="small" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} sx={{ width: { xs: "100%", sm: "380px" }, "& .MuiOutlinedInput-root": { borderRadius: "10px", bgcolor: "#f8fafc", "& fieldset": { borderColor: "#e2e8f0" } } }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: "text.secondary", fontSize: 20 }} /></InputAdornment> } }} />
            <TableContainer sx={{ borderRadius: "12px", border: "1px solid #edf2f7", bgcolor: "white" }}>
              <Table sx={{ minWidth: 720 }} aria-label="exam mark sheet">
                <TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow>
                  <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "45%" }}>Student</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: "text.secondary", width: "25%" }}>Admission No</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: "text.secondary", width: "30%", pr: 3 }}>Mark / 100</TableCell>
                </TableRow></TableHead>
                <TableBody>
                  {filteredEnrollments.length ? filteredEnrollments.map((enrollment) => (
                    <TableRow key={enrollment.id} hover>
                      <TableCell><Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}><SchoolOutlinedIcon sx={{ color: "secondary.main", fontSize: 20 }} /><Typography variant="body2" sx={{ fontWeight: 600 }}>{getStudentDisplayName(enrollment.student)}</Typography></Box></TableCell>
                      <TableCell><Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 600, color: "text.secondary" }}>{enrollment.student?.admissionNo || "N/A"}</Typography></TableCell>
                      <TableCell align="right" sx={{ pr: 3 }}><TextField value={marks[enrollment.id]?.value ?? ""} onChange={(event) => updateMark(enrollment.id, event.target.value)} placeholder="0.00" size="small" slotProps={{ htmlInput: { inputMode: "decimal", min: MARK_MIN, max: MARK_MAX, "aria-label": `Mark for ${getStudentDisplayName(enrollment.student, "student")}` } }} sx={{ width: 130, "& .MuiOutlinedInput-root": { borderRadius: "10px" } }} /></TableCell>
                    </TableRow>
                  )) : <TableRow><TableCell colSpan={3} align="center" sx={{ py: 8 }}><MeetingRoomOutlinedIcon sx={{ color: "text.disabled", mb: 1 }} /><Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>No enrolled students found for this classroom and search filter.</Typography></TableCell></TableRow>}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </Card>
    </Box>
  );
}

export default ExamMarkManagement;
