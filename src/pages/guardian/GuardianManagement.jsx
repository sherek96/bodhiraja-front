import React, { useState, useEffect, useCallback } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
import CircularProgress from "@mui/material/CircularProgress";
import LinearProgress from "@mui/material/LinearProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";

// Centralized service gateway connection
import { GuardianService, StudentService } from "../../services/api";

// Child Components
import GuardianTable from "./GuardianTable";
import GuardianView from "./GuardianView"; 
import GuardianForm from "./GuardianForm";
import StudentView from "../student/StudentView";
import GuardianDeactivationDialog from "./GuardianDeactivationDialog";
import GuardianReports from "./GuardianReports";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

function GuardianManagement() {
  const { user } = useAuth();
  const { showSaveSuccess, showError } = useSaveFeedback();
  const hasFullAccess = canManage(user?.roles, "Guardians");
  // 1. Core Network Lifecycle States
  const [guardians, setGuardians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [relationshipSummary, setRelationshipSummary] = useState({ parents: 0, other: 0, relationships: 0 });
  const [studentProfile, setStudentProfile] = useState(null);
  const [deactivation, setDeactivation] = useState(null);
  const [deactivating, setDeactivating] = useState(false);
  const [replacementGuardians, setReplacementGuardians] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [pageSummary, setPageSummary] = useState({ active: 0, inactive: 0 });
  const [query, setQuery] = useState({ sort: "fullName,asc" });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);

  // 2. Interactive Control States
  const [selectedGuardian, setSelectedGuardian] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // 3. Service Request: Pull down full registry list from central layer
  const fetchGuardians = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, summary] = await Promise.all([GuardianService.getPage({ ...query, page, size: rowsPerPage }), GuardianService.getRelationshipSummary()]);
      setGuardians(data.content || []);
      setTotalElements(data.totalElements || 0);
      setPageSummary(data.summary || { active: 0, inactive: 0 });
      setRelationshipSummary(summary || { parents: 0, other: 0, relationships: 0 });
    } catch (err) {
      console.error("Backend connection failure:", err);
      setError(
        err || "Failed to establish connection to Spring Boot server.",
      );
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, [query, page, rowsPerPage]);

  useEffect(() => {
    fetchGuardians();
  }, [fetchGuardians]);

  const handleQueryChange = useCallback((nextQuery) => {
    setQuery((current) => Object.keys({ ...current, ...nextQuery }).some((key) => (current[key] || "") !== (nextQuery[key] || "")) ? nextQuery : current);
    setPage(0);
  }, []);

  // 4. SOFT DELETE / DEACTIVATE Request: Handled cleanly via Service contract
  const handleSoftDelete = async (guardian) => {
    try {
      const linkedStudents = await GuardianService.getLinkedStudents(guardian.id);
      const activeOptions = await GuardianService.getReport({ status: "ACTIVE", sort: "fullName,asc" });
      setReplacementGuardians(activeOptions || []);
      setDeactivation({ guardian, affectedStudents: (linkedStudents || []).filter((student) => student.status === "ACTIVE") });
    } catch (err) {
      showError(err?.message || String(err) || "Unable to inspect linked students.");
    }
  };

  const confirmDeactivation = async (payload) => {
    setDeactivating(true);
    try {
      await GuardianService.deactivate(deactivation.guardian.id, payload);
      const affectedCount = deactivation.affectedStudents.length;
      setDeactivation(null); setIsDrawerOpen(false); setSelectedGuardian(null);
      await fetchGuardians();
      showSaveSuccess(`Guardian deactivated successfully.${affectedCount ? ` ${affectedCount} active student${affectedCount === 1 ? " was" : "s were"} reassigned.` : ""}`);
    } catch (err) {
      showError(err?.message || String(err) || "Unable to deactivate the guardian.");
    } finally {
      setDeactivating(false);
    }
  };

  // 5. Dynamic Summary KPI Metrics
  const totalGuardians = totalElements;
  const activeGuardians = pageSummary.active;
  
  // Checking for primary parental relationship split (Father/Mother vs. Extended Relatives/Guardians)
  const primaryParentsCount = relationshipSummary.parents;
  const otherGuardiansCount = relationshipSummary.other;

  // 6. Navigation Control Passers
  const handleViewProfile = async (guardian) => {
    try {
      setSelectedGuardian(await GuardianService.getById(guardian.id));
      setIsDrawerOpen(true);
    } catch (err) { showError(err?.message || String(err)); }
  };

  const handleEditProfile = (guardian) => {
    setSelectedGuardian(guardian);
    setIsDrawerOpen(false); 
    setIsFormOpen(true); 
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {/* Top Controls Bar */}
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        <Button variant="outlined" startIcon={<AssessmentOutlinedIcon />} onClick={() => setReportsOpen(true)} sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600 }}>Reports</Button>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchGuardians}
          disabled={loading}
          sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600 }}
        >
          Reload
        </Button>

        <Button
          variant="contained"
          disableElevation
          startIcon={<AddIcon />}
          disabled={!hasFullAccess}
          onClick={() => {
            setSelectedGuardian(null);
            setIsFormOpen(true);
          }}
          sx={{
            bgcolor: "secondary.main",
            color: "white",
            borderRadius: "10px",
            px: 3,
            py: 1.2,
            fontSize: "14px",
            fontWeight: 600,
            textTransform: "none",
            "&:hover": { bgcolor: "#e08534" },
          }}
        >
          Add Guardian
        </Button>
      </Box>

      {/* KPI Monitor Matrix */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card
            elevation={0}
            sx={{
              border: "1px solid #edf2f7",
              borderRadius: "14px",
              bgcolor: "white",
            }}
          >
            <Box sx={{ p: 3 }}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Total Registered Guardians
              </Typography>
              <Typography
                variant="h3"
                sx={{ fontWeight: 800, mt: 1, color: "primary.main" }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  totalGuardians
                )}
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card
            elevation={0}
            sx={{
              border: "1px solid #edf2f7",
              borderRadius: "14px",
              bgcolor: "white",
            }}
          >
            <Box sx={{ p: 3 }}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Active Status Profiles
              </Typography>
              <Typography
                variant="h3"
                sx={{ fontWeight: 800, mt: 1, color: "success.main" }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  activeGuardians
                )}
              </Typography>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 4 }}>
          <Card
            elevation={0}
            sx={{
              border: "1px solid #edf2f7",
              borderRadius: "14px",
              bgcolor: "white",
            }}
          >
            <Box sx={{ p: 3 }}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Parent / Other Relationships
              </Typography>
              <Typography
                variant="h3"
                sx={{ fontWeight: 800, mt: 1, color: "secondary.main" }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  `${primaryParentsCount} / ${otherGuardiansCount}`
                )}
              </Typography>
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Main Table Card Workplace */}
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
        <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
          Guardian Registry Records
        </Typography>

        {loading && !hasLoaded && (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              py: 8,
              gap: 2,
            }}
          >
            <CircularProgress color="secondary" />
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ fontWeight: 500 }}
            >
              Fetching real-time dataset from secure API...
            </Typography>
          </Box>
        )}

        {error && (
          <Box sx={{ py: 2 }}>
            <Alert
              severity="error"
              variant="filled"
              sx={{ borderRadius: "10px" }}
            >
              {error} — Verify Spring Boot status and CORS rules.
            </Alert>
          </Box>
        )}

        {hasLoaded && !error && (
          <Box sx={{ position: "relative" }}>{loading && <LinearProgress color="secondary" sx={{ position: "absolute", inset: "0 0 auto", zIndex: 1 }} />}
          <GuardianTable
            guardians={guardians}
            totalElements={totalElements} page={page} rowsPerPage={rowsPerPage}
            onQueryChange={handleQueryChange} onPageChange={setPage}
            onRowsPerPageChange={(size) => { setRowsPerPage(size); setPage(0); }}
            onViewClick={handleViewProfile}
          />
          </Box>
        )}
      </Card>

      {/* MOUNTED SLIDE-OUT PROFILE INSPECTOR */}
      <GuardianView
        open={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedGuardian(null);
        }}
        guardian={selectedGuardian}
        onEditClick={handleEditProfile}
        onDeleteClick={handleSoftDelete}
        canManage={hasFullAccess}
        onStudentClick={async (linkedStudent) => {
          try {
            const fullStudent = await StudentService.getById(linkedStudent.id);
            setIsDrawerOpen(false);
            setStudentProfile(fullStudent);
          } catch (err) {
            setError(err?.message || String(err));
          }
        }}
      />

      <StudentView open={Boolean(studentProfile)} onClose={() => setStudentProfile(null)} student={studentProfile}
        onEditClick={() => {}} onDeleteClick={() => {}} canManage={false} />

      {/* DUAL PURPOSE REGISTRATION MODAL */}
      <GuardianForm
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedGuardian(null);
        }}
        guardian={selectedGuardian}
        onSaveSuccess={fetchGuardians}
      />
      <GuardianDeactivationDialog guardian={deactivation?.guardian} affectedStudents={deactivation?.affectedStudents}
        guardians={replacementGuardians} saving={deactivating} onClose={() => setDeactivation(null)} onConfirm={confirmDeactivation} />
      <GuardianReports open={reportsOpen} onClose={() => setReportsOpen(false)} filters={query} />
    </Box>
  );
}

export default GuardianManagement;
