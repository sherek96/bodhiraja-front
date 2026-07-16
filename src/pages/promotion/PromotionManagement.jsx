import React, { useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import FormControlLabel from "@mui/material/FormControlLabel";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";

import { ClassroomService, EnrollmentService, PromotionService } from "../../services/api";

function PromotionManagement() {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  const [classrooms, setClassrooms] = useState([]);
  const [sourceClassroom, setSourceClassroom] = useState(null);
  const [destinationClassroom, setDestinationClassroom] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [loadingClassrooms, setLoadingClassrooms] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadClassrooms = async () => {
      try {
        setClassrooms((await ClassroomService.getAll()) || []);
      } catch (err) {
        setError(err.message || err || "Unable to load classroom options.");
      } finally {
        setLoadingClassrooms(false);
      }
    };
    loadClassrooms();
  }, []);

  useEffect(() => {
    const loadRoster = async () => {
      setEnrollments([]);
      setSelectedStudentIds([]);
      setSuccess("");
      if (!sourceClassroom) return;

      setLoadingRoster(true);
      setError("");
      try {
        const data = await EnrollmentService.getByClassroom(sourceClassroom.id);
        setEnrollments(data || []);
      } catch (err) {
        setError(err.message || err || "Unable to load the source classroom roster.");
      } finally {
        setLoadingRoster(false);
      }
    };
    loadRoster();
  }, [sourceClassroom]);

  const destinationOptions = useMemo(() => classrooms.filter((classroom) => classroom.id !== sourceClassroom?.id), [classrooms, sourceClassroom]);
  const selectedCount = selectedStudentIds.length;
  const destinationIsLater = sourceClassroom && destinationClassroom
    ? new Date(destinationClassroom.academicYear?.startDate) > new Date(sourceClassroom.academicYear?.startDate)
    : true;

  const classroomLabel = (classroom) => {
    if (!classroom) return "";
    const year = classroom.academicYear?.name ? ` (${classroom.academicYear.name})` : "";
    return `${classroom.name || "Unnamed Classroom"}${year}`;
  };

  const toggleStudent = (studentId) => {
    setSelectedStudentIds((current) => current.includes(studentId)
      ? current.filter((id) => id !== studentId)
      : [...current, studentId]);
  };

  const toggleAll = (checked) => setSelectedStudentIds(checked ? enrollments.map((enrollment) => enrollment.student?.id).filter(Boolean) : []);

  const handlePromote = async () => {
    if (!sourceClassroom || !destinationClassroom) {
      setError("Please select both source and destination classrooms.");
      return;
    }
    if (!destinationIsLater) {
      setError("The destination classroom must belong to a later academic year.");
      return;
    }
    if (!selectedStudentIds.length) {
      setError("Select at least one student to promote.");
      return;
    }

    const confirmed = await confirmSave({ title: "Confirm student promotion", message: `Promote ${selectedStudentIds.length} selected student${selectedStudentIds.length === 1 ? "" : "s"} from ${sourceClassroom.name} to ${destinationClassroom.name}?` });
    if (!confirmed) return;

    setPromoting(true);
    setError("");
    setSuccess("");
    try {
      const response = await PromotionService.promoteBatch({
        sourceClassroomId: sourceClassroom.id,
        destinationClassroomId: destinationClassroom.id,
        studentIds: selectedStudentIds,
      });
      setSuccess(response || "Roster promotion completed successfully.");
      showSaveSuccess("Student promotion completed successfully.");
      setSelectedStudentIds([]);
    } catch (err) {
      setError(err.message || err || "Unable to complete roster promotion.");
    } finally {
      setPromoting(false);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Card elevation={0} sx={{ p: 3, border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
          <TrendingUpOutlinedIcon sx={{ color: "secondary.main" }} />
          <Box><Typography variant="h6" sx={{ fontWeight: 800 }}>Student Promotion</Typography><Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>Move selected students from one classroom roster into a classroom in a later academic year.</Typography></Box>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
          <Autocomplete options={classrooms} loading={loadingClassrooms} value={sourceClassroom} onChange={(event, value) => { setSourceClassroom(value); setDestinationClassroom(null); }} getOptionLabel={classroomLabel} isOptionEqualToValue={(option, value) => option.id === value.id} renderInput={(params) => <TextField {...params} label="Source Classroom" size="small" required sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }} />} />
          <Autocomplete options={destinationOptions} loading={loadingClassrooms} disabled={!sourceClassroom} value={destinationClassroom} onChange={(event, value) => setDestinationClassroom(value)} getOptionLabel={classroomLabel} isOptionEqualToValue={(option, value) => option.id === value.id} renderInput={(params) => <TextField {...params} label="Destination Classroom" size="small" required sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }} />} />
        </Box>

        {sourceClassroom && destinationClassroom && !destinationIsLater && <Alert severity="warning" sx={{ mt: 2, borderRadius: "10px" }}>Choose a destination classroom in a later academic year. The backend will reject this promotion otherwise.</Alert>}
      </Card>

      <Card elevation={0} sx={{ p: 4, minHeight: 350, border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, flexWrap: "wrap", mb: 3 }}>
          <Box><Typography variant="h6" sx={{ fontWeight: 700 }}>Promotion Roster</Typography><Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.5 }}>{sourceClassroom ? `${sourceClassroom.name} registered student roster` : "Select a source classroom to load registered students."}</Typography></Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}><Chip label={`Selected ${selectedCount}`} size="small" sx={{ borderRadius: "6px", fontWeight: 700, bgcolor: "rgba(242, 153, 74, 0.12)", color: "#b65f14" }} /><Button variant="contained" disableElevation startIcon={!promoting && <TrendingUpOutlinedIcon />} onClick={handlePromote} disabled={promoting || !selectedCount || !destinationClassroom || !destinationIsLater} sx={{ bgcolor: "secondary.main", borderRadius: "10px", textTransform: "none", fontWeight: 700, "&:hover": { bgcolor: "#e08534" } }}>{promoting ? <CircularProgress size={20} sx={{ color: "white" }} /> : "Promote Selected"}</Button></Box>
        </Box>

        {error && <Alert severity="error" variant="filled" sx={{ borderRadius: "10px", mb: 3 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ borderRadius: "10px", mb: 3 }}>{success}</Alert>}

        {loadingRoster ? <Box sx={{ py: 8, display: "grid", placeItems: "center", gap: 2 }}><CircularProgress color="secondary" /><Typography variant="body2" color="text.secondary">Loading source roster...</Typography></Box> : (
          <TableContainer sx={{ border: "1px solid #edf2f7", borderRadius: "12px" }}><Table sx={{ minWidth: 650 }} aria-label="student promotion roster"><TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow><TableCell padding="checkbox"><Checkbox checked={enrollments.length > 0 && selectedCount === enrollments.length} indeterminate={selectedCount > 0 && selectedCount < enrollments.length} onChange={(event) => toggleAll(event.target.checked)} /></TableCell><TableCell sx={{ fontWeight: 700, color: "text.secondary" }}>Student</TableCell><TableCell sx={{ fontWeight: 700, color: "text.secondary" }}>Admission No</TableCell><TableCell align="right" sx={{ fontWeight: 700, color: "text.secondary", pr: 3 }}>Current Status</TableCell></TableRow></TableHead><TableBody>
            {enrollments.length ? enrollments.map((enrollment) => { const isActive = enrollment.isActive !== false; return <TableRow key={enrollment.id} hover selected={selectedStudentIds.includes(enrollment.student?.id)} onClick={() => enrollment.student?.id && toggleStudent(enrollment.student.id)} sx={{ cursor: "pointer" }}><TableCell padding="checkbox"><Checkbox checked={selectedStudentIds.includes(enrollment.student?.id)} /></TableCell><TableCell><Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}><SchoolOutlinedIcon sx={{ color: "secondary.main", fontSize: 20 }} /><Typography variant="body2" sx={{ fontWeight: 600 }}>{enrollment.student?.fullName || "Unnamed Student"}</Typography></Box></TableCell><TableCell><Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 600, color: "text.secondary" }}>{enrollment.student?.admissionNo || "N/A"}</Typography></TableCell><TableCell align="right" sx={{ pr: 3 }}><Chip label={isActive ? "Active" : "Inactive"} size="small" sx={{ borderRadius: "6px", fontWeight: 700, bgcolor: isActive ? "rgba(46, 125, 50, 0.08)" : "rgba(113, 128, 150, 0.12)", color: isActive ? "#2e7d32" : "#4a5568" }} /></TableCell></TableRow>; }) : <TableRow><TableCell colSpan={4} align="center" sx={{ py: 8 }}><MeetingRoomOutlinedIcon sx={{ color: "text.disabled", mb: 1 }} /><Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>No registered students are available in this classroom.</Typography></TableCell></TableRow>}
          </TableBody></Table></TableContainer>
        )}
      </Card>
    </Box>
  );
}

export default PromotionManagement;
