import React, { useState, useEffect } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";

// Centralized service gateway connection
import { AcademicYearService } from "../../services/api";

// Child Components (Sleek, downscaled implementations)
import AcademicYearTable from "./AcademicYearTable";
import AcademicYearForm from "./AcademicYearForm";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";

function AcademicYearManagement() {
  const { user } = useAuth();
  const hasFullAccess = canManage(user?.roles, "Academic Years");
  // 1. Core Network Lifecycle States
  const [timelines, setTimelines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 2. Drawer Navigation State Toggle
  const [isFormOpen, setIsFormOpen] = useState(false);

  // 3. Service Request: Pull down system timeline collections from secure gateway
  const fetchTimelines = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await AcademicYearService.getAll();
      setTimelines(data || []);
    } catch (err) {
      console.error("Backend timeline repository connection failure:", err);
      setError(
        err || "Failed to establish a secure connection to the Spring Boot timeline configuration provider."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimelines();
  }, []);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      
      {/* TOP CONTROLS BAR */}
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchTimelines}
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
          onClick={() => setIsFormOpen(true)}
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
          Add Academic Year
        </Button>
      </Box>

      {/* MAIN REGISTRY WORKPLACE CARD */}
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
          Academic Year Configuration Registry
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
              Streaming academic timeline partitions from secure gateway...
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
              {error} — Verify authorization tokens, serialization wrappers, or Spring Boot engine parameters.
            </Alert>
          </Box>
        )}

        {!loading && !error && (
          <AcademicYearTable timelines={timelines} />
        )}
      </Card>

      {/* PREMIUM DRAWER CONFIGURATION INPUT NODE */}
      <AcademicYearForm
        open={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSaveSuccess={fetchTimelines}
      />
    </Box>
  );
}

export default AcademicYearManagement;
