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
import { UserService } from "../../services/api";

// Child Components
import UserTable from "./UserTable";
import UserView from "./UserView"; 
import UserForm from "./UserForm";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

function UserManagement() {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  // 1. Core Network Lifecycle States
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 2. Interactive Access Control States
  const [selectedUser, setSelectedUser] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // 3. Service Request: Pull down full credential list from central security gateway
  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await UserService.getAll();
      setUsers(data);
    } catch (err) {
      console.error("Backend security pipeline connection failure:", err);
      setError(
        err || "Failed to establish a secure connection to the Spring Boot identity provider."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // 4. ACCOUNT DEACTIVATION / LOCKOUT Request: Handled via security endpoints
  const handleAccountDeactivation = async (user) => {
    const confirmDeactivation = window.confirm(
      `Are you sure you want to revoke system login access for account "${user.username}"?`
    );

    if (!confirmDeactivation) return;

    try {
      // Execute declarative abstraction rule on user credentials resource
      await UserService.delete(user.id);

      // Success sequence: Clear local view cache and trigger data reload pipeline
      setIsDrawerOpen(false); 
      setSelectedUser(null); 
      await fetchUsers(); 
    } catch (err) {
      console.error("Account suspension transmission error:", err);
      alert(`System Security Error: ${err}`);
    }
  };

  // 5. Dynamic Summary KPI Security Metrics
  const totalAccounts = users.length;
  const activeAccounts = users.filter((u) => u.isActive === true).length;
  
  // Polymorphic profile classification counts
  const staffAccountsCount = users.filter((u) => u.employee !== null).length;
  const studentAccountsCount = users.filter((u) => u.student !== null).length;

  // 6. Navigation Control Passers
  const handleViewProfile = (user) => {
    setSelectedUser(user);
    setIsDrawerOpen(true);
  };

  const handleEditProfile = (user) => {
    setSelectedUser(user);
    setIsDrawerOpen(false); 
    setIsFormOpen(true); 
  };

  const handleResetCredentials = async (user) => {
    const confirmed = await confirmSave({
      title: "Reset login credentials",
      message: `Reset this account to the linked profile’s first name and password “1234”? A number will be added if the username already exists.`,
    });
    if (!confirmed) return;

    try {
      const resetUser = await UserService.resetCredentials(user.id);
      setIsDrawerOpen(false);
      setSelectedUser(null);
      await fetchUsers();
      showSaveSuccess(`Credentials reset. Username: ${resetUser.username}, password: 1234.`);
    } catch (err) {
      setError(err.message || err || "Unable to reset user credentials.");
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {/* Top Controls Bar */}
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchUsers}
          disabled={loading}
          sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600 }}
        >
          Reload
        </Button>

        <Button
          variant="contained"
          disableElevation
          startIcon={<AddIcon />}
          onClick={() => {
            setSelectedUser(null);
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
          Add User Account
        </Button>
      </Box>

      {/* KPI Security Monitor Matrix */}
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
                Total Stored Credentials
              </Typography>
              <Typography
                variant="h3"
                sx={{ fontWeight: 800, mt: 1, color: "primary.main" }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  totalAccounts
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
                Active Access Clearances
              </Typography>
              <Typography
                variant="h3"
                sx={{ fontWeight: 800, mt: 1, color: "success.main" }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  activeAccounts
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
                Staff / Student Distribution
              </Typography>
              <Typography
                variant="h3"
                sx={{ fontWeight: 800, mt: 1, color: "secondary.main" }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  `${staffAccountsCount} / ${studentAccountsCount}`
                )}
              </Typography>
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Main Credentials Workplace Card */}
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
          Identity & Access Management Registry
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
              Streaming identity data partitions from secure gateway...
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
              {error} — Verify authorization tokens, CORS configurations, or Spring Boot service status.
            </Alert>
          </Box>
        )}

        {!loading && !error && (
          <UserTable
            users={users}
            onViewClick={handleViewProfile}
          /> 
        )}
      </Card>

      {/* MOUNTED SLIDE-OUT PROFILE INSPECTOR */}
      <UserView
        open={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
        onEditClick={handleEditProfile}
        onDeleteClick={handleAccountDeactivation}
        onResetCredentials={handleResetCredentials}
      />

      {/* DUAL PURPOSE CREDENTIAL CONFIGURATION MODAL */}
      <UserForm
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
        onSaveSuccess={fetchUsers}
      />
    </Box>
  );
}

export default UserManagement;
