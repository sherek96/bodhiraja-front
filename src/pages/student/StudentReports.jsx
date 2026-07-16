import { useMemo, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import PrintIcon from "@mui/icons-material/Print";
import { StudentService } from "../../services/api";

const reportNames = {
  active: "Active student register", distribution: "Monk / lay distribution", admissions: "New admissions by date",
  inactive: "Suspended and dropped-out students", ages: "Student age distribution", guardians: "Guardian contact list",
};
const age = (dob) => dob ? Math.floor((Date.now() - new Date(dob).getTime()) / 31557600000) : "";
const csvCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export default function StudentReports({ open, onClose, filters = {} }) {
  const [type, setType] = useState("active");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const columns = useMemo(() => type === "guardians"
    ? [["admissionNo", "Admission No"], ["name", "Student"], ["guardian", "Guardian"], ["primary", "Primary Phone"], ["secondary", "Secondary Phone"]]
    : type === "distribution" ? [["category", "Student Type"], ["count", "Count"]]
    : type === "ages" ? [["range", "Age Group"], ["count", "Count"]]
    : [["admissionNo", "Admission No"], ["name", "Student"], ["type", "Type"], ["status", "Status"], ["joinDate", "Admission Date"], ["age", "Age"]], [type]);

  const generate = async () => {
    setLoading(true); setError("");
    try {
      const params = { ...filters };
      if (type === "active") params.status = "ACTIVE";
      if (type === "inactive") delete params.status;
      const students = await StudentService.getReport(params);
      const selected = type === "inactive" ? students.filter((s) => ["SUSPENDED", "DROPPED_OUT"].includes(s.status)) : students;
      if (type === "distribution") setRows(["MONK", "LAY"].map((category) => ({ category, count: selected.filter((s) => s.studentType === category).length })));
      else if (type === "ages") {
        const groups = [{ range: "6–10", min: 6, max: 10 }, { range: "11–15", min: 11, max: 15 }, { range: "16–21", min: 16, max: 21 }, { range: "22+", min: 22, max: 200 }];
        setRows(groups.map((group) => ({ range: group.range, count: selected.filter((s) => age(s.dob) >= group.min && age(s.dob) <= group.max).length })));
      } else if (type === "guardians") setRows(selected.map((s) => ({ admissionNo: s.admissionNo, name: s.fullName, guardian: s.guardian?.fullName, primary: s.guardian?.phonePrimary, secondary: s.guardian?.phoneSecondary })));
      else setRows(selected.map((s) => ({ admissionNo: s.admissionNo, name: s.studentType === "MONK" ? s.ordinationName || s.fullName : s.fullName, type: s.studentType, status: s.status, joinDate: s.joinDate, age: age(s.dob) })));
    } catch (err) { setError(err?.message || String(err)); } finally { setLoading(false); }
  };
  const exportCsv = () => {
    const csv = [columns.map(([, label]) => csvCell(label)).join(","), ...rows.map((row) => columns.map(([key]) => csvCell(row[key])).join(","))].join("\n");
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `${type}-student-report.csv`; link.click(); URL.revokeObjectURL(link.href);
  };
  return <><style>{`@media print { body * { visibility: hidden !important; } #student-print-report, #student-print-report * { visibility: visible !important; } #student-print-report { position: absolute; inset: 0; width: 100%; padding: 24px; background: white; } }`}</style><Dialog open={open} onClose={onClose} fullWidth maxWidth="lg"><DialogTitle fontWeight={800}>Student Reports</DialogTitle><DialogContent>
    <Box className="report-controls" sx={{ display: "flex", gap: 2, mb: 3, pt: 1 }}><TextField select label="Report" value={type} onChange={(e) => { setType(e.target.value); setRows([]); }} sx={{ minWidth: 280 }}>{Object.entries(reportNames).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}</TextField><Button variant="contained" onClick={generate} disabled={loading}>{loading ? "Generating…" : "Generate report"}</Button></Box>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}<Box id="student-print-report"><Typography variant="h6" fontWeight={800} mb={2}>{reportNames[type]}</Typography>
    <Table size="small"><TableHead><TableRow>{columns.map(([key, label]) => <TableCell key={key} sx={{ fontWeight: 800 }}>{label}</TableCell>)}</TableRow></TableHead><TableBody>{rows.map((row, index) => <TableRow key={index}>{columns.map(([key]) => <TableCell key={key}>{row[key] ?? "—"}</TableCell>)}</TableRow>)}</TableBody></Table></Box>
  </DialogContent><DialogActions><Button onClick={onClose}>Close</Button><Button startIcon={<DownloadIcon />} disabled={!rows.length} onClick={exportCsv}>CSV</Button><Button startIcon={<PrintIcon />} disabled={!rows.length} onClick={() => window.print()}>Print / Save PDF</Button></DialogActions></Dialog></>;
}
