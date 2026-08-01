import React, { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import { AcademicYearService } from "../../services/api";
import AcademicYearTable from "./AcademicYearTable";
import AcademicYearForm from "./AcademicYearForm";
import AcademicYearRolloverDialog from "./AcademicYearRolloverDialog";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

function AcademicYearManagement() {
  const { user } = useAuth();
  const hasFullAccess = canManage(user?.roles, "Academic Years");
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  const [timelines, setTimelines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [copySource, setCopySource] = useState(null);
  const [copying, setCopying] = useState(false);

  const fetchTimelines = async () => {
    setLoading(true);
    setError("");
    try {
      setTimelines((await AcademicYearService.getSummaries()) || []);
    } catch (requestError) {
      setError(requestError?.message || String(requestError) || "Unable to load academic years.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTimelines(); }, []);

  const runAction = async (action, successMessage) => {
    try {
      await action();
      await fetchTimelines();
      showSaveSuccess(successMessage);
    } catch (actionError) {
      showError(actionError?.message || String(actionError) || "The academic-year action failed.");
    }
  };

  const handleActivate = async (year) => {
    const current = timelines.find((item) => item.status === "CURRENT");
    const confirmed = await confirmSave({
      title: "Switch current academic year",
      severity: "warning",
      notice: current ? `${current.name} is currently active.` : "There is currently no active academic year.",
      message: current
        ? `Make ${year.name} Current? ${current.name} will be marked Completed. The switch is blocked if ${current.name} still has unpromoted students.`
        : `Make ${year.name} the Current academic year? This affects classroom and academic workflows throughout the system.`,
      confirmLabel: "Switch current year",
    });
    if (confirmed) await runAction(() => AcademicYearService.activate(year.id), `${year.name} is now the current academic year.`);
  };

  const handleClose = async (year) => {
    const unpromoted = year.unpromotedStudentCount || 0;
    const confirmed = await confirmSave({
      title: `Close ${year.name}?`,
      severity: unpromoted ? "warning" : "info",
      notice: unpromoted
        ? `${unpromoted} active student${unpromoted === 1 ? " has" : "s have"} not been promoted into a later academic year.`
        : "All active students have a later active enrollment.",
      message: unpromoted
        ? "Closing will mark this year Completed even though these students remain unpromoted. Review promotions before continuing, or explicitly accept this warning."
        : "The year will become Completed and will no longer be the current academic year.",
      confirmLabel: unpromoted ? "Close with warning" : "Close academic year",
    });
    if (confirmed) await runAction(() => AcademicYearService.close(year.id, unpromoted > 0), `${year.name} was closed successfully.`);
  };

  const handleArchive = async (year) => {
    const confirmed = await confirmSave({
      title: `Archive ${year.name}?`, severity: "warning",
      notice: "Archived academic years become read-only.",
      message: "The historical data remains available, but the year name and date range can no longer be edited.",
      confirmLabel: "Archive year",
    });
    if (confirmed) await runAction(() => AcademicYearService.archive(year.id), `${year.name} was archived.`);
  };

  const handleCopy = async (targetId) => {
    const target = timelines.find((year) => year.id === targetId);
    const confirmed = await confirmSave({
      title: "Confirm next-year setup copy",
      message: `Copy classrooms and subject allocations from ${copySource.name} into ${target?.name}? Student enrollments will not be copied. The target must be empty.`,
      confirmLabel: "Copy setup",
    });
    if (!confirmed) return;
    setCopying(true);
    try {
      const result = await AcademicYearService.copyStructure(copySource.id, targetId);
      setCopySource(null);
      await fetchTimelines();
      showSaveSuccess(`Copied ${result.classroomsCopied} classrooms and ${result.subjectAllocationsCopied} subject allocations into ${target?.name}.`);
    } catch (copyError) {
      showError(copyError?.message || String(copyError) || "Unable to copy the academic-year setup.");
    } finally {
      setCopying(false);
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchTimelines} disabled={loading} sx={{ textTransform: "none" }}>Reload</Button>
        <Button variant="contained" startIcon={<AddIcon />} disabled={!hasFullAccess} onClick={() => { setSelected(null); setFormOpen(true); }} sx={{ textTransform: "none" }}>Add Academic Year</Button>
      </Box>
      <Card elevation={0} sx={{ p: 4, minHeight: 350, border: "1px solid #edf2f7", borderRadius: 4 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>Academic Year Lifecycle</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>Plan, activate, close, archive, and prepare the next academic year from one registry.</Typography>
        {loading && <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}><CircularProgress /></Box>}
        {error && <Alert severity="error">{error}</Alert>}
        {!loading && !error && <AcademicYearTable timelines={timelines} canEdit={hasFullAccess}
          onEdit={(year) => { setSelected(year); setFormOpen(true); }} onActivate={handleActivate}
          onCloseYear={handleClose} onArchive={handleArchive} onCopy={setCopySource} />}
      </Card>
      <AcademicYearForm open={formOpen} academicYear={selected} onClose={() => { setFormOpen(false); setSelected(null); }} onSaveSuccess={fetchTimelines} />
      <AcademicYearRolloverDialog open={Boolean(copySource)} source={copySource} years={timelines} onClose={() => setCopySource(null)} onConfirm={handleCopy} loading={copying} />
    </Box>
  );
}

export default AcademicYearManagement;
