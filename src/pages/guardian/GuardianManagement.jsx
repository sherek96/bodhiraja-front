import React, { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";

// Centralized service gateway connection
import { GuardianService } from "../../services/api";

// Child Components
import GuardianTable from "./GuardianTable";
import GuardianView from "./GuardianView"; 
import GuardianForm from "./GuardianForm";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";

function GuardianManagement() {
  const { user } = useAuth();
  const hasFullAccess = canManage(user?.roles, "Guardians");
  // 1. Core Network Lifecycle States
  const [guardians, setGuardians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 2. Interactive Control States
  const [selectedGuardian, setSelectedGuardian] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // 3. Service Request: Pull down full registry list from central layer
  const fetchGuardians = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await GuardianService.getAll();
      setGuardians(data);
    } catch (err) {
      console.error("Backend connection failure:", err);
      setError(
        err || "Failed to establish connection to Spring Boot server.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuardians();
  }, []);

  // 4. SOFT DELETE / DEACTIVATE Request: Handled cleanly via Service contract
  const handleSoftDelete = async (guardian) => {
    const confirmDeactivation = window.confirm(
      `Are you sure you want to deactivate the institutional profile for ${guardian.fullName}?`,
    );

    if (!confirmDeactivation) return;

    try {
      // Execute declarative abstraction rule
      await GuardianService.delete(guardian.id);

      // Success sequence:
      setIsDrawerOpen(false); 
      setSelectedGuardian(null); 
      await fetchGuardians(); // Trigger instant dashboard refresh loop
    } catch (err) {
      console.error("Soft-delete transmission error:", err);
      alert(`System Error: ${err}`);
    }
  };

  // 5. Dynamic Summary KPI Metrics
  const totalGuardians = guardians.length;
  const activeGuardians = guardians.filter((g) => g.status === "ACTIVE").length;
  
  // Checking for primary parental relationship split (Father/Mother vs. Extended Relatives/Guardians)
  const primaryParentsCount = guardians.filter(
    (g) => g.relationship === "Father" || g.relationship === "Mother",
  ).length;
  const otherGuardiansCount = totalGuardians - primaryParentsCount;

  // 6. Navigation Control Passers
  const handleViewProfile = (guardian) => {
    setSelectedGuardian(guardian);
    setIsDrawerOpen(true);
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
                Parents / Other Family Split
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

        {loading && (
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

        {!loading && !error && (
          <GuardianTable
            guardians={guardians}
            onViewClick={handleViewProfile}
            onEditClick={handleEditProfile}
          />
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
      />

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
    </Box>
  );
}

export default GuardianManagement;
