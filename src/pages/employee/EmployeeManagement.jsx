import { useState, useEffect, useCallback } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";

// Centralized service gateway connection
import { EmployeeService } from "../../services/api";

// Child Components
import EmployeeTable from "./EmployeeTable";
import EmployeeView from "./EmployeeView"; 
import EmployeeForm from "./EmployeeForm";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";

function EmployeeManagement() {
  const { user } = useAuth();
  const { confirmSave, showSaveSuccess, showError } = useSaveFeedback();
  const hasFullAccess = canManage(user?.roles, "Employees");
  // 1. Core Network Lifecycle States
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 2. Interactive Control States
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [reportEmployees, setReportEmployees] = useState([]);
  const handleFilteredChange = useCallback((rows) => setReportEmployees(rows), []);

  const printReport = () => {
    const report = window.open("", "_blank", "width=1100,height=750");
    if (!report) return;
    const safe = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
    const rows = reportEmployees.map((employee) => `<tr><td>${safe(employee.empNo)}</td><td>${safe(employee.fullName)}</td><td>${safe(employee.designation?.name)}</td><td>${safe(employee.phonePrimary)}</td><td>${safe(employee.status)}</td></tr>`).join("");
    report.document.write(`<html><head><title>Employee Report</title><style>body{font-family:Arial;padding:24px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:8px;text-align:left}h1{margin-bottom:4px}.meta{color:#555;margin-bottom:20px}</style></head><body><h1>Employee Registry Report</h1><div class="meta">Generated ${new Date().toLocaleString()} · ${reportEmployees.length} records</div><table><thead><tr><th>Employee No</th><th>Name</th><th>Designation</th><th>Phone</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table><script>window.onload=()=>window.print()</script></body></html>`);
    report.document.close();
  };

  // 3. Service Request: Pull down full registry list from central layer
  const fetchEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await EmployeeService.getAll();
      setEmployees(data);
    } catch (err) {
      console.error("Backend connection failure:", err);
      setError(
        err || "Unable to load employees.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEmployees();
  }, []);

  // 4. SOFT DELETE / DEACTIVATE Request: Handled cleanly via Service contract
  const handleSoftDelete = async (employee) => {
    const confirmDeactivation = await confirmSave({ title: "Deactivate employee", message: `${employee.fullName} will be marked inactive.`, severity: "warning", notice: "The linked login account will also be disabled.", confirmLabel: "Deactivate" });

    if (!confirmDeactivation) return;

    try {
      // Execute declarative abstraction rule
      await EmployeeService.delete(employee.id);

      // Success sequence:
      setIsDrawerOpen(false); 
      setSelectedEmployee(null); 
      await fetchEmployees(); // Trigger instant dashboard refresh loop
      showSaveSuccess(`${employee.fullName} was deactivated.`);
    } catch (err) {
      console.error("Soft-delete transmission error:", err);
      showError(err?.message || String(err) || "Unable to deactivate the employee.");
    }
  };

  // 5. Dynamic Summary KPI Metrics
  const totalStaff = employees.length;
  const activeStaff = employees.filter((emp) => emp.status === "ACTIVE").length;
  const monkCount = employees.filter((employee) =>
    String(employee.title || "").toUpperCase() === "VEN",
  ).length;
  const layCount = totalStaff - monkCount;

  // 6. Navigation Control Passers
  const handleViewProfile = (employee) => {
    setSelectedEmployee(employee);
    setIsDrawerOpen(true);
  };

  const handleEditProfile = (employee) => {
    setSelectedEmployee(employee);
    setIsDrawerOpen(false); 
    setIsFormOpen(true); 
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {/* Top Controls Bar */}
      <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
        <Button variant="outlined" startIcon={<PrintOutlinedIcon />} onClick={printReport} disabled={loading || reportEmployees.length === 0} sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600 }}>Print</Button>

        {hasFullAccess && <Button
          variant="contained"
          disableElevation
          startIcon={<AddIcon />}
          onClick={() => {
            setSelectedEmployee(null);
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
          Add Employee
        </Button>}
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
                Total Staff
              </Typography>
              <Typography
                variant="h3"
                sx={{ fontWeight: 800, mt: 1, color: "primary.main" }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  totalStaff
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
                Active On Duty
              </Typography>
              <Typography
                variant="h3"
                sx={{ fontWeight: 800, mt: 1, color: "success.main" }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  activeStaff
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
                Monk / Lay Split
              </Typography>
              <Typography
                variant="h3"
                sx={{ fontWeight: 800, mt: 1, color: "secondary.main" }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  `${monkCount} / ${layCount}`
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
          Employee Records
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
              Loading employees...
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
              {error}
            </Alert>
          </Box>
        )}

        {!loading && !error && (
          <EmployeeTable
            employees={employees}
            onViewClick={handleViewProfile}
            onFilteredChange={handleFilteredChange}
          /> 
        )}
      </Card>

      {/* MOUNTED SLIDE-OUT PROFILE INSPECTOR */}
      <EmployeeView
        open={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedEmployee(null);
        }}
        employee={selectedEmployee}
        onEditClick={handleEditProfile}
        onDeleteClick={handleSoftDelete}
        canManage={hasFullAccess}
      />

      {/* DUAL PURPOSE REGISTRATION MODAL */}
      <EmployeeForm
        open={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedEmployee(null);
        }}
        employee={selectedEmployee}
        onSaveSuccess={fetchEmployees}
      />
    </Box>
  );
}

export default EmployeeManagement;
