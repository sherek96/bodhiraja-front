import { useState, useEffect, useCallback } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import Grid from "@mui/material/Grid";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import AddIcon from "@mui/icons-material/Add";
import RefreshIcon from "@mui/icons-material/Refresh";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";

// Centralized service gateway connection
import { EmployeeService } from "../../services/api";

// Child Components
import EmployeeTable from "./EmployeeTable";
import EmployeeView from "./EmployeeView"; 
import EmployeeForm from "./EmployeeForm";
import { useAuth } from "../../context/AuthContext";
import { canManage } from "../../security/accessControl";

function EmployeeManagement() {
  const { user } = useAuth();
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

  const exportCsv = () => {
    const escape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const header = ["Employee No", "Name", "NIC", "Designation", "Teacher Grade", "Phone", "Email", "Status", "Appointment Date"];
    const rows = reportEmployees.map((employee) => [employee.empNo, employee.fullName, employee.nic, employee.designation?.name, employee.teacherGrade, employee.phonePrimary, employee.email, employee.status, employee.joinDate]);
    const blob = new Blob([[header, ...rows].map((row) => row.map(escape).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const link = document.createElement("a");
    link.href = url; link.download = `employee-report-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(url);
  };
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
        err || "Failed to establish connection to Spring Boot server.",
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
    const confirmDeactivation = window.confirm(
      `Are you sure you want to deactivate the institutional profile for ${employee.fullName}?`,
    );

    if (!confirmDeactivation) return;

    try {
      // Execute declarative abstraction rule
      await EmployeeService.delete(employee.id);

      // Success sequence:
      setIsDrawerOpen(false); 
      setSelectedEmployee(null); 
      await fetchEmployees(); // Trigger instant dashboard refresh loop
    } catch (err) {
      console.error("Soft-delete transmission error:", err);
      alert(`System Error: ${err}`);
    }
  };

  // 5. Dynamic Summary KPI Metrics
  const totalStaff = employees.length;
  const activeStaff = employees.filter((emp) => emp.status === "ACTIVE").length;
  const teacherCount = employees.filter(
    (emp) => emp.designation?.name === "Teacher",
  ).length;
  const nonTeacherCount = totalStaff - teacherCount;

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
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchEmployees}
          disabled={loading}
          sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600 }}
        >
          Reload
        </Button>
        <Button variant="outlined" startIcon={<DownloadOutlinedIcon />} onClick={exportCsv} disabled={loading || reportEmployees.length === 0} sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600 }}>CSV Report</Button>
        <Button variant="outlined" startIcon={<PrintOutlinedIcon />} onClick={printReport} disabled={loading || reportEmployees.length === 0} sx={{ borderRadius: "10px", textTransform: "none", fontWeight: 600 }}>Print</Button>

        <Button
          variant="contained"
          disableElevation
          startIcon={<AddIcon />}
          disabled={!hasFullAccess}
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
                Total Registered Staff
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
                Teachers / Other Staff Split
              </Typography>
              <Typography
                variant="h3"
                sx={{ fontWeight: 800, mt: 1, color: "secondary.main" }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  `${teacherCount} / ${nonTeacherCount}`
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
          Institutional Registry Records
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
