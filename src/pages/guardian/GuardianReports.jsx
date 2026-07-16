import { useMemo, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import PrintIcon from "@mui/icons-material/Print";
import { GuardianService, StudentService } from "../../services/api";

const names = { active: "Active guardian directory", contacts: "Guardian contact list", noActiveGuardian: "Students without an active guardian", multiple: "Guardians responsible for multiple students", distribution: "Relationship distribution", inactiveLinked: "Inactive guardians linked to active students" };
const csv = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

export default function GuardianReports({ open, onClose, filters = {} }) {
  const [type, setType] = useState("active"), [rows, setRows] = useState([]), [loading, setLoading] = useState(false), [error, setError] = useState("");
  const columns = useMemo(() => type === "distribution" ? [["relationship", "Relationship"], ["count", "Count"]]
    : type === "noActiveGuardian" ? [["student", "Student"], ["admissionNo", "Admission No"], ["status", "Student Status"]]
    : type === "inactiveLinked" ? [["guardian", "Guardian"], ["student", "Active Student"], ["admissionNo", "Admission No"]]
    : [["name", "Guardian"], ["nic", "NIC"], ["primary", "Primary Mobile"], ["whatsapp", "WhatsApp"], ["email", "Email"], ["students", "Students"], ["status", "Status"]], [type]);
  const generate = async () => { setLoading(true); setError(""); try {
    const params = { ...filters }; if (type === "active") params.status = "ACTIVE"; else delete params.status;
    const [guardians, students] = await Promise.all([GuardianService.getReport(params), StudentService.getReport({ sort: "fullName,asc" })]);
    if (type === "distribution") { const counts = {}; students.forEach((s) => { const key = s.guardianRelationship || "UNASSIGNED"; counts[key] = (counts[key] || 0) + 1; }); setRows(Object.entries(counts).map(([relationship, count]) => ({ relationship: relationship.replaceAll("_", " "), count }))); }
    else if (type === "noActiveGuardian") setRows(students.filter((s) => !s.guardian || s.guardian.status !== "ACTIVE").map((s) => ({ student: s.fullName, admissionNo: s.admissionNo, status: s.status })));
    else if (type === "inactiveLinked") { const inactive = new Map(guardians.filter((g) => g.status === "INACTIVE").map((g) => [g.id, g])); setRows(students.filter((s) => s.status === "ACTIVE" && inactive.has(s.guardian?.id)).map((s) => ({ guardian: inactive.get(s.guardian.id).fullName, student: s.fullName, admissionNo: s.admissionNo }))); }
    else { let selected = guardians; if (type === "multiple") selected = selected.filter((g) => g.linkedStudentCount > 1); setRows(selected.map((g) => ({ name: g.fullName, nic: g.nic, primary: g.phonePrimary, whatsapp: g.whatsappNumber, email: g.email, students: g.linkedStudentCount, status: g.status }))); }
  } catch (err) { setError(err?.message || String(err)); } finally { setLoading(false); } };
  const download = () => { const content = [columns.map(([, label]) => csv(label)).join(","), ...rows.map((row) => columns.map(([key]) => csv(row[key])).join(","))].join("\n"); const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([content], { type: "text/csv" })); link.download = `${type}-guardian-report.csv`; link.click(); URL.revokeObjectURL(link.href); };
  return <><style>{`@media print { body * { visibility:hidden!important } #guardian-print-report,#guardian-print-report * { visibility:visible!important } #guardian-print-report { position:absolute;inset:0;padding:24px;background:white } }`}</style><Dialog open={open} onClose={onClose} fullWidth maxWidth="lg"><DialogTitle fontWeight={800}>Guardian Reports</DialogTitle><DialogContent><Box sx={{ display: "flex", gap: 2, py: 1, mb: 2 }}><TextField select label="Report" value={type} onChange={(e) => { setType(e.target.value); setRows([]); }} sx={{ minWidth: 340 }}>{Object.entries(names).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}</TextField><Button variant="contained" onClick={generate} disabled={loading}>{loading ? "Generating…" : "Generate"}</Button></Box>{error && <Alert severity="error">{error}</Alert>}<Box id="guardian-print-report"><Typography variant="h6" fontWeight={800} mb={2}>{names[type]}</Typography><Table size="small"><TableHead><TableRow>{columns.map(([key, label]) => <TableCell key={key} sx={{ fontWeight: 800 }}>{label}</TableCell>)}</TableRow></TableHead><TableBody>{rows.map((row, index) => <TableRow key={index}>{columns.map(([key]) => <TableCell key={key}>{row[key] ?? "—"}</TableCell>)}</TableRow>)}</TableBody></Table></Box></DialogContent><DialogActions><Button onClick={onClose}>Close</Button><Button startIcon={<DownloadIcon />} disabled={!rows.length} onClick={download}>CSV</Button><Button startIcon={<PrintIcon />} disabled={!rows.length} onClick={() => window.print()}>Print / Save PDF</Button></DialogActions></Dialog></>;
}
