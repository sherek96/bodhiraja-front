import { useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import MenuItem from "@mui/material/MenuItem";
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
import { getStudentDisplayName } from "../../utils/studentNames";

function PromotionManagement() {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  const [classrooms, setClassrooms] = useState([]);
  const [sourceClassroom, setSourceClassroom] = useState(null);
  const [destinationClassroom, setDestinationClassroom] = useState(null);
  const [outcome, setOutcome] = useState("PROMOTED");
  const [decisionDate, setDecisionDate] = useState(new Date().toISOString().slice(0, 10));
  const [decisionReason, setDecisionReason] = useState("");
  const [remarks, setRemarks] = useState("");
  const [enrollments, setEnrollments] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [loadingClassrooms, setLoadingClassrooms] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const [undoingId, setUndoingId] = useState(null);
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
      setDecisions([]);
      setSelectedStudentIds([]);
      setSuccess("");
      if (!sourceClassroom) return;

      setLoadingRoster(true);
      setError("");
      try {
        const [roster, history] = await Promise.all([
          EnrollmentService.getByClassroom(sourceClassroom.id),
          PromotionService.getClassroomHistory(sourceClassroom.id),
        ]);
        setEnrollments((roster || []).filter((enrollment) =>
          enrollment.status === "ACTIVE"));
        setDecisions(history || []);
      } catch (err) {
        setError(err.message || err || "Unable to load the source classroom roster.");
      } finally {
        setLoadingRoster(false);
      }
    };
    loadRoster();
  }, [sourceClassroom]);

  const sourceOptions = useMemo(() => classrooms.filter((classroom) =>
    classroom.academicYear?.status === "CURRENT"
    && (classroom.status || "ACTIVE") === "ACTIVE"), [classrooms]);
  const destinationOptions = useMemo(() => classrooms.filter((classroom) =>
    classroom.id !== sourceClassroom?.id
    && (classroom.academicYear?.status || "") === "PLANNED"
    && (classroom.status || "PLANNED") === "PLANNED"), [classrooms, sourceClassroom]);
  const requiresDestination = outcome === "PROMOTED" || outcome === "REPEATING";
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
    if (!sourceClassroom || (requiresDestination && !destinationClassroom)) {
      setError(requiresDestination
        ? "Please select both source and destination classrooms."
        : "Please select a source classroom.");
      return;
    }
    if (requiresDestination && !destinationIsLater) {
      setError("The destination classroom must belong to a later academic year.");
      return;
    }
    if (!selectedStudentIds.length) {
      setError("Select at least one student.");
      return;
    }
    if (!decisionDate || !decisionReason.trim()) {
      setError("Decision date and reason are required.");
      return;
    }

    const outcomeLabel = outcome.replaceAll("_", " ").toLowerCase();
    const destinationText = requiresDestination ? ` into ${destinationClassroom.name}` : "";
    const confirmed = await confirmSave({
      title: "Confirm promotion decisions",
      message: `Record ${outcomeLabel} for ${selectedStudentIds.length} selected student${selectedStudentIds.length === 1 ? "" : "s"} from ${sourceClassroom.name}${destinationText}?`,
    });
    if (!confirmed) return;

    setPromoting(true);
    setError("");
    setSuccess("");
    try {
      const response = await PromotionService.promoteBatch({
        sourceClassroomId: sourceClassroom.id,
        destinationClassroomId: requiresDestination ? destinationClassroom.id : null,
        studentIds: selectedStudentIds,
        outcome,
        decisionDate,
        decisionReason: decisionReason.trim(),
        remarks: remarks.trim() || null,
      });
      const count = Array.isArray(response) ? response.length : selectedStudentIds.length;
      setSuccess(`${count} promotion decision${count === 1 ? "" : "s"} recorded successfully.`);
      showSaveSuccess("Promotion decisions recorded successfully.");
      setSelectedStudentIds([]);
      const data = await EnrollmentService.getByClassroom(sourceClassroom.id);
      setEnrollments((data || []).filter((enrollment) =>
        enrollment.status === "ACTIVE"));
      setDecisions((await PromotionService.getClassroomHistory(sourceClassroom.id)) || []);
    } catch (err) {
      setError(err.message || err || "Unable to complete roster promotion.");
    } finally {
      setPromoting(false);
    }
  };

  const handleUndo = async (decision) => {
    const confirmed = await confirmSave({
      title: "Undo promotion",
      message: `Return ${getStudentDisplayName(decision.student)} to ${decision.sourceClassroom?.name} and remove the ${decision.destinationClassroom?.name} enrollment?`,
    });
    if (!confirmed) return;

    setUndoingId(decision.id);
    setError("");
    try {
      await PromotionService.undo(decision.id);
      const [roster, history] = await Promise.all([
        EnrollmentService.getByClassroom(sourceClassroom.id),
        PromotionService.getClassroomHistory(sourceClassroom.id),
      ]);
      setEnrollments((roster || []).filter((enrollment) => enrollment.status === "ACTIVE"));
      setDecisions(history || []);
      showSaveSuccess("Promotion undone successfully.");
    } catch (err) {
      setError(err.message || err || "Unable to undo the promotion.");
    } finally {
      setUndoingId(null);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Card elevation={0} sx={{ p: 3, border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
          <TrendingUpOutlinedIcon sx={{ color: "secondary.main" }} />
          <Box><Typography variant="h6" sx={{ fontWeight: 800 }}>Promotion Decisions</Typography><Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>Record promoted, repeating, graduated, transferred, dropped-out, or pending outcomes with a permanent academic summary.</Typography></Box>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
          <Autocomplete options={sourceOptions} loading={loadingClassrooms} value={sourceClassroom} onChange={(event, value) => { setSourceClassroom(value); setDestinationClassroom(null); }} getOptionLabel={classroomLabel} isOptionEqualToValue={(option, value) => option.id === value.id} renderInput={(params) => <TextField {...params} label="Source Classroom" size="small" required sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }} />} />
          <TextField select label="Outcome" size="small" value={outcome} onChange={(event) => { setOutcome(event.target.value); setDestinationClassroom(null); }} required>
            <MenuItem value="PROMOTED">Promoted</MenuItem>
            <MenuItem value="REPEATING">Repeating</MenuItem>
            <MenuItem value="GRADUATED">Graduated</MenuItem>
            <MenuItem value="TRANSFERRED">Transferred</MenuItem>
            <MenuItem value="DROPPED_OUT">Dropped out</MenuItem>
            <MenuItem value="PENDING_DECISION">Pending decision</MenuItem>
          </TextField>
          <Autocomplete options={destinationOptions} loading={loadingClassrooms} disabled={!sourceClassroom || !requiresDestination} value={destinationClassroom} onChange={(event, value) => setDestinationClassroom(value)} getOptionLabel={classroomLabel} isOptionEqualToValue={(option, value) => option.id === value.id} renderInput={(params) => <TextField {...params} label={requiresDestination ? "Destination Classroom" : "Destination not required"} size="small" required={requiresDestination} helperText={requiresDestination && !loadingClassrooms && !destinationOptions.length ? "No planned destination classrooms are available." : ""} sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px" } }} />} />
          <TextField label="Decision Date" type="date" size="small" value={decisionDate} onChange={(event) => setDecisionDate(event.target.value)} required slotProps={{ htmlInput: { max: new Date().toISOString().slice(0, 10) }, inputLabel: { shrink: true } }} />
          <TextField label="Decision Reason" size="small" value={decisionReason} onChange={(event) => setDecisionReason(event.target.value)} required inputProps={{ maxLength: 500 }} />
          <TextField label="Remarks (optional)" size="small" value={remarks} onChange={(event) => setRemarks(event.target.value)} inputProps={{ maxLength: 1000 }} />
        </Box>

        {requiresDestination && sourceClassroom && destinationClassroom && !destinationIsLater && <Alert severity="warning" sx={{ mt: 2, borderRadius: "10px" }}>Choose a planned destination classroom in a later academic year.</Alert>}
        {requiresDestination && sourceClassroom && !loadingClassrooms && !destinationOptions.length && <Alert severity="info" sx={{ mt: 2, borderRadius: "10px" }}>The planned academic year has no classrooms. Create the destination classrooms manually in Classroom Management before recording promotions.</Alert>}
      </Card>

      <Card elevation={0} sx={{ p: 4, minHeight: 350, border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, flexWrap: "wrap", mb: 3 }}>
          <Box><Typography variant="h6" sx={{ fontWeight: 700 }}>Promotion Roster</Typography><Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.5 }}>{sourceClassroom ? `${sourceClassroom.name} registered student roster` : "Select a source classroom to load registered students."}</Typography></Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}><Chip label={`Selected ${selectedCount}`} size="small" sx={{ borderRadius: "6px", fontWeight: 700, bgcolor: "rgba(242, 153, 74, 0.12)", color: "#b65f14" }} /><Button variant="contained" disableElevation startIcon={!promoting && <TrendingUpOutlinedIcon />} onClick={handlePromote} disabled={promoting || !selectedCount || (requiresDestination && (!destinationClassroom || !destinationIsLater)) || !decisionReason.trim()} sx={{ bgcolor: "secondary.main", borderRadius: "10px", textTransform: "none", fontWeight: 700, "&:hover": { bgcolor: "#e08534" } }}>{promoting ? <CircularProgress size={20} sx={{ color: "white" }} /> : "Record Decisions"}</Button></Box>
        </Box>

        {error && <Alert severity="error" variant="filled" sx={{ borderRadius: "10px", mb: 3 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ borderRadius: "10px", mb: 3 }}>{success}</Alert>}

        {loadingRoster ? <Box sx={{ py: 8, display: "grid", placeItems: "center", gap: 2 }}><CircularProgress color="secondary" /><Typography variant="body2" color="text.secondary">Loading source roster...</Typography></Box> : (
          <TableContainer sx={{ border: "1px solid #edf2f7", borderRadius: "12px" }}><Table sx={{ minWidth: 650 }} aria-label="student promotion roster"><TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow><TableCell padding="checkbox"><Checkbox checked={enrollments.length > 0 && selectedCount === enrollments.length} indeterminate={selectedCount > 0 && selectedCount < enrollments.length} onChange={(event) => toggleAll(event.target.checked)} /></TableCell><TableCell sx={{ fontWeight: 700, color: "text.secondary" }}>Student</TableCell><TableCell sx={{ fontWeight: 700, color: "text.secondary" }}>Admission No</TableCell><TableCell align="right" sx={{ fontWeight: 700, color: "text.secondary", pr: 3 }}>Current Status</TableCell></TableRow></TableHead><TableBody>
            {enrollments.length ? enrollments.map((enrollment) => <TableRow key={enrollment.id} hover selected={selectedStudentIds.includes(enrollment.student?.id)} onClick={() => enrollment.student?.id && toggleStudent(enrollment.student.id)} sx={{ cursor: "pointer" }}><TableCell padding="checkbox"><Checkbox checked={selectedStudentIds.includes(enrollment.student?.id)} /></TableCell><TableCell><Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}><SchoolOutlinedIcon sx={{ color: "secondary.main", fontSize: 20 }} /><Typography variant="body2" sx={{ fontWeight: 600 }}>{getStudentDisplayName(enrollment.student)}</Typography></Box></TableCell><TableCell><Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 600, color: "text.secondary" }}>{enrollment.student?.admissionNo || "N/A"}</Typography></TableCell><TableCell align="right" sx={{ pr: 3 }}><Chip label="Active" size="small" sx={{ borderRadius: "6px", fontWeight: 700, bgcolor: "rgba(46, 125, 50, 0.08)", color: "#2e7d32" }} /></TableCell></TableRow>) : <TableRow><TableCell colSpan={4} align="center" sx={{ py: 8 }}><MeetingRoomOutlinedIcon sx={{ color: "text.disabled", mb: 1 }} /><Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>No registered students are available in this classroom.</Typography></TableCell></TableRow>}
          </TableBody></Table></TableContainer>
        )}
      </Card>

      {sourceClassroom && decisions.length > 0 && <Card elevation={0} sx={{ p: 3, border: "1px solid #edf2f7", borderRadius: "16px", bgcolor: "white" }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>Recorded Decisions</Typography>
        <TableContainer sx={{ border: "1px solid #edf2f7", borderRadius: "12px" }}><Table><TableHead sx={{ bgcolor: "#f8fafc" }}><TableRow><TableCell>Student</TableCell><TableCell>Outcome</TableCell><TableCell>Destination</TableCell><TableCell>Date</TableCell><TableCell align="right">Action</TableCell></TableRow></TableHead><TableBody>
          {decisions.map((decision) => {
            const reversible = ["PROMOTED", "REPEATING"].includes(decision.outcome) && decision.nextAcademicYear?.status === "PLANNED";
            return <TableRow key={decision.id}><TableCell>{getStudentDisplayName(decision.student)}</TableCell><TableCell><Chip size="small" label={decision.outcome?.replaceAll("_", " ")} /></TableCell><TableCell>{decision.destinationClassroom?.name || "—"}</TableCell><TableCell>{decision.decisionDate}</TableCell><TableCell align="right">{reversible && <Button color="error" size="small" onClick={() => handleUndo(decision)} disabled={undoingId === decision.id}>{undoingId === decision.id ? "Undoing..." : "Undo"}</Button>}</TableCell></TableRow>;
          })}
        </TableBody></Table></TableContainer>
      </Card>}
    </Box>
  );
}

export default PromotionManagement;
