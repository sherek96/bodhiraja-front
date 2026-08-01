import React, { useState, useEffect, useCallback } from "react";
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
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  // 1. Core Network Lifecycle States
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalElements, setTotalElements] = useState(0);
  const [summary, setSummary] = useState({ total: 0, active: 0, inactive: 0, employees: 0, students: 0, unlinked: 0 });
  const [query, setQuery] = useState({ sort: "username,asc" });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // 2. Interactive Access Control States
  const [selectedUser, setSelectedUser] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // 3. Service Request: Pull down full credential list from central security gateway
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await UserService.getPage({ ...query, page, size: rowsPerPage });
      setUsers(data.content || []);
      setTotalElements(data.totalElements || 0);
      setSummary(data.summary || { total: 0, active: 0, inactive: 0, employees: 0, students: 0, unlinked: 0 });
    } catch (err) {
      console.error("Backend security pipeline connection failure:", err);
      setError(
        err || "Failed to establish a secure connection to the Spring Boot identity provider."
      );
    } finally {
      setLoading(false);
    }
  }, [query, page, rowsPerPage]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleQueryChange = useCallback((nextQuery) => {
    setQuery((currentQuery) => {
      const keys = new Set([...Object.keys(currentQuery), ...Object.keys(nextQuery)]);
      return [...keys].some((key) => (currentQuery[key] || "") !== (nextQuery[key] || "")) ? nextQuery : currentQuery;
    });
    setPage(0);
  }, []);

  // 4. ACCOUNT DEACTIVATION / LOCKOUT Request: Handled via security endpoints
  const handleAccountDeactivation = async (user) => {
    const disabling = user.isActive === true;
    const linkedProfile = user.employee
      ? `${user.employee.fullName} (${user.employee.empNo || "employee"})`
      : user.student
        ? `${user.student.fullName} (${user.student.admissionNo || "student"})`
        : "No linked employee or student profile";
    const assignedRoles = user.roles?.length
      ? user.roles.map((role) => role.name?.replace("ROLE_", "").replaceAll("_", " ") || "Unknown role").join(", ")
      : "No roles assigned";
    const confirmDeactivation = await confirmSave({
      title: disabling ? "Disable user account" : "Restore user account",
      severity: disabling ? "warning" : "info",
      notice: disabling
        ? "This action immediately revokes system access."
        : "Access will only be restored when the linked profile is active and role rules allow it.",
      message: [
        `Username: ${user.username}`,
        `Linked profile: ${linkedProfile}`,
        `Assigned roles: ${assignedRoles}`,
        `Status change: ${disabling ? "Active → Inactive" : "Inactive → Active"}`,
        disabling
          ? "Login effect: This user will no longer be able to sign in until the account is restored."
          : "Login effect: This user will be able to sign in again using their existing credentials.",
      ].join("\n"),
      confirmLabel: disabling ? "Disable access" : "Restore access",
    });

    if (!confirmDeactivation) return;

    try {
      // Execute declarative abstraction rule on user credentials resource
      await UserService.delete(user.id);

      // Success sequence: Clear local view cache and trigger data reload pipeline
      setIsDrawerOpen(false); 
      setSelectedUser(null); 
      await fetchUsers();
      showSaveSuccess(disabling ? `Login access disabled for ${user.username}.` : `Login access restored for ${user.username}.`);
    } catch (err) {
      console.error("Account suspension transmission error:", err);
      showError(err?.message || String(err) || `Unable to ${disabling ? "disable" : "restore"} this user account.`);
    }
  };

  // 5. Dynamic Summary KPI Security Metrics
  const totalAccounts = summary.total;
  const activeAccounts = summary.active;
  
  // Polymorphic profile classification counts
  const staffAccountsCount = summary.employees;
  const studentAccountsCount = summary.students;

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
            totalElements={totalElements}
            page={page}
            rowsPerPage={rowsPerPage}
            onQueryChange={handleQueryChange}
            onPageChange={setPage}
            onRowsPerPageChange={(size) => { setRowsPerPage(size); setPage(0); }}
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
