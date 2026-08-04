import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import ArrowOutwardRoundedIcon from "@mui/icons-material/ArrowOutwardRounded";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import TaskAltRoundedIcon from "@mui/icons-material/TaskAltRounded";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import { AcademicYearService, AttendanceService, EmployeeService, EnrollmentService, EventService, FinanceService, LibraryService, PromotionService, StudentService } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { canAccess } from "../../security/accessControl";

const money = (value) => `LKR ${Number(value || 0).toLocaleString()}`;
const toDate = (value) => value ? new Date(value) : null;
const shortDate = (value) => {
  const date = toDate(value);
  return date && !Number.isNaN(date) ? date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "Date pending";
};

const isoDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const currentWeek = () => {
  const today = new Date();
  const monday = new Date(today);
  monday.setDate(today.getDate() - (today.getDay() === 0 ? 6 : today.getDay() - 1));
  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);
  return { from: isoDate(monday), to: isoDate(friday) };
};

function Dashboard({ onNavigate }) {
  const { user } = useAuth();
  const [data, setData] = useState({ students: [], employees: [], events: [], incomes: [], expenses: [], pools: [], attendance: null, lendings: [], enrollments: [], pendingPromotions: 0, academicYears: [], academicYearsLoaded: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const requests = [
        canAccess(user?.roles, "Students") ? StudentService.getAll() : Promise.resolve([]),
        canAccess(user?.roles, "Employees") ? EmployeeService.getAll() : Promise.resolve([]),
        canAccess(user?.roles, "Events") ? EventService.getAll() : Promise.resolve([]),
        canAccess(user?.roles, "Finance") ? FinanceService.getIncomes() : Promise.resolve([]),
        canAccess(user?.roles, "Finance") ? FinanceService.getExpenses() : Promise.resolve([]),
        canAccess(user?.roles, "Finance") ? FinanceService.getPools() : Promise.resolve([]),
        canAccess(user?.roles, "Attendance")
          ? AttendanceService.getDashboardSummary(currentWeek().from, currentWeek().to)
          : Promise.resolve(null),
        canAccess(user?.roles, "Library") ? LibraryService.getLendings() : Promise.resolve([]),
        canAccess(user?.roles, "Enrollments") ? EnrollmentService.getAll() : Promise.resolve([]),
        canAccess(user?.roles, "Promotions") ? PromotionService.getPendingCount() : Promise.resolve(0),
        canAccess(user?.roles, "Academic Years") ? AcademicYearService.getAll() : Promise.resolve([]),
      ];
      const results = await Promise.allSettled(requests);
      if (!active) return;
      const value = (index) => results[index].status === "fulfilled" && Array.isArray(results[index].value) ? results[index].value : [];
      const attendance = results[6].status === "fulfilled" ? results[6].value : null;
      const pendingPromotions = results[9].status === "fulfilled" ? Number(results[9].value || 0) : 0;
      setData({ students: value(0), employees: value(1), events: value(2), incomes: value(3), expenses: value(4), pools: value(5), attendance, lendings: value(7), enrollments: value(8), pendingPromotions, academicYears: value(10), academicYearsLoaded: results[10].status === "fulfilled" && canAccess(user?.roles, "Academic Years") });
      setLoading(false);
    };
    load();
    return () => { active = false; };
  }, [user?.roles]);

  const metrics = useMemo(() => {
    const activeStudents = data.students.filter((student) => student.status === "ACTIVE").length;
    const teachers = data.employees.filter((employee) => /teacher/i.test(employee.designation?.name || "")).length;
    const income = data.incomes.reduce((total, item) => total + Number(item.amount || 0), 0);
    const expenses = data.expenses.reduce((total, item) => total + Number(item.amount || 0), 0);
    const balance = data.pools.reduce((total, pool) => total + Number(pool.currentBalance || 0), 0);
    return { activeStudents, teachers, staff: data.employees.length, income, expenses, balance };
  }, [data]);

  const upcomingEvents = useMemo(() => [...data.events]
    .filter((event) => !event.startDate || toDate(event.startDate) >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort((a, b) => toDate(a.startDate) - toDate(b.startDate)).slice(0, 4), [data.events]);

  const actionItems = useMemo(() => {
    const items = [];
    const missingAttendance = data.attendance?.missingClassrooms?.length || 0;
    if (missingAttendance > 0) items.push({ severity: "error", module: "Attendance", text: `${missingAttendance} classroom${missingAttendance === 1 ? " has" : "s have"} not submitted today's attendance` });

    const overdueLoans = data.lendings.filter((loan) => loan.status === "OVERDUE").length;
    if (overdueLoans > 0) items.push({ severity: "error", module: "Library", text: `${overdueLoans} library loan${overdueLoans === 1 ? " is" : "s are"} overdue` });

    if (canAccess(user?.roles, "Enrollments")) {
      const enrolledStudentIds = new Set(data.enrollments.filter((enrollment) => enrollment.status === "ACTIVE" && enrollment.isActive !== false).map((enrollment) => enrollment.student?.id));
      const withoutEnrollment = data.students.filter((student) => student.status === "ACTIVE" && !enrolledStudentIds.has(student.id)).length;
      if (withoutEnrollment > 0) items.push({ severity: "warning", module: "Enrollments", text: `${withoutEnrollment} active student${withoutEnrollment === 1 ? " has" : "s have"} no active enrollment` });
    }

    if (data.pendingPromotions > 0) items.push({ severity: "warning", module: "Promotions", text: `${data.pendingPromotions} student${data.pendingPromotions === 1 ? " is" : "s are"} awaiting a promotion decision` });

    const depletedPools = data.pools.filter((pool) => Number(pool.currentBalance || 0) <= 0).length;
    if (depletedPools > 0) items.push({ severity: "warning", module: "Finance", text: `${depletedPools} funding pool${depletedPools === 1 ? " has" : "s have"} no remaining balance` });

    if (data.academicYearsLoaded && !data.academicYears.some((year) => year.status === "CURRENT" || year.isCurrent === true)) items.push({ severity: "error", module: "Academic Years", text: "No current academic year has been established" });
    return items;
  }, [data, user?.roles]);

  return (
    <Box sx={{ maxWidth: 1500, mx: "auto" }}>
     

      {loading ? <Box sx={{ height: 360, display: "grid", placeItems: "center" }}><CircularProgress /></Box> : (
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, lg: 9 }}>
            <Grid container spacing={2.5}>
              <MetricCard label="Students" value={metrics.activeStudents} icon={<SchoolOutlinedIcon />} tone="gold" />
              <MetricCard label="Teachers" value={metrics.teachers} icon={<GroupsOutlinedIcon />} tone="gold" />
              <MetricCard label="Staff" value={metrics.staff} icon={<GroupsOutlinedIcon />} tone="gold" />
              <MetricCard label="Upcoming events" value={data.events.length} icon={<EventOutlinedIcon />} tone="blue" />

              <Grid size={{ xs: 12, md: 4 }}><StudentSplit students={data.students} /></Grid>
              <Grid size={{ xs: 12, md: 8 }}><FinanceTrend income={metrics.income} expenses={metrics.expenses} balance={metrics.balance} /></Grid>
              <Grid size={{ xs: 12, md: 5 }}><AttendancePreview summary={data.attendance} onOpen={canAccess(user?.roles, "Attendance") ? () => onNavigate?.("Attendance") : null} /></Grid>
              <Grid size={{ xs: 12, md: 7 }}><ActionRequiredPanel items={actionItems} onNavigate={onNavigate} /></Grid>
            </Grid>
          </Grid>

          <Grid size={{ xs: 12, lg: 3 }}>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5, height: "100%" }}>
              <CalendarCard />
              <UpcomingEvents events={upcomingEvents} />
            </Box>
          </Grid>
        </Grid>
      )}
    </Box>
  );
}

function MetricCard({ label, value, icon, tone }) {
  const blue = tone === "blue";
  return <Grid size={{ xs: 12, sm: 6, xl: 3 }}><Card sx={{ p: 2.5, bgcolor: blue ? "primary.main" : "secondary.main", color: blue ? "#fff" : "text.primary", minHeight: 124, border: "none", boxShadow: "none" }}>
    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}><Typography variant="h4">{value}</Typography><Box sx={{ border: `1px solid ${blue ? "rgba(255,255,255,.6)" : "rgba(30,41,59,.5)"}`, borderRadius: "50%", width: 31, height: 31, display: "grid", placeItems: "center" }}><ArrowOutwardRoundedIcon fontSize="small" /></Box></Box>
    <Box sx={{ display: "flex", alignItems: "center", gap: .75, mt: 1.4, opacity: .92 }}>{icon}<Typography variant="body2" sx={{ fontWeight: 750 }}>{label}</Typography></Box>
  </Card></Grid>;
}

function StudentSplit({ students }) {
  const monks = students.filter((student) => student.studentType === "MONK").length;
  const lay = students.filter((student) => student.studentType === "LAY").length;
  const total = monks + lay;
  const monkPercent = total ? Math.round((monks / total) * 100) : 50;
  return <Card sx={{ p: 2.5, height: "100%" }}><PanelTitle title="Students" action="Current" />
    <Box sx={{ display: "grid", placeItems: "center", pt: 2, pb: 2.5 }}><Box sx={{ width: 148, height: 148, borderRadius: "50%", background: `conic-gradient(#1267e8 0 ${monkPercent}%, #ffc857 ${monkPercent}% 100%)`, display: "grid", placeItems: "center" }}><Box sx={{ width: 99, height: 99, borderRadius: "50%", bgcolor: "#fff", display: "grid", placeItems: "center", textAlign: "center" }}><Typography variant="caption" color="text.secondary">Total</Typography><Typography variant="h5">{total}</Typography></Box></Box></Box>
    <Box sx={{ display: "flex", justifyContent: "space-around" }}><Legend label="Monks" value={monks} color="primary.main" /><Legend label="Lay students" value={lay} color="secondary.main" /></Box>
  </Card>;
}

function FinanceTrend({ income, expenses, balance }) {
  const values = [
    { label: "Income", value: income, color: "#ffc857" },
    { label: "Expenses", value: expenses, color: "#1267e8" },
    { label: "Remaining", value: balance, color: "#2e7d32" },
  ];
  const maximum = Math.max(...values.map((item) => item.value), 1);
  return <Card sx={{ p: 2.5, height: "100%" }}><PanelTitle title="Finance overview" action="Current totals" />
    <Box sx={{ display: "flex", gap: { xs: 1.5, sm: 3 }, mt: 1.5, flexWrap: "wrap" }}>{values.map((item) => <Legend key={item.label} label={item.label} value={money(item.value)} color={item.color} />)}</Box>
    <Box sx={{ height: 152, mt: 1.5, display: "flex", alignItems: "flex-end", justifyContent: "space-around", gap: 2, borderBottom: "1px solid #dce5f2", backgroundImage: "linear-gradient(to bottom, transparent 24%, #edf2fb 25%, transparent 26%, transparent 49%, #edf2fb 50%, transparent 51%, transparent 74%, #edf2fb 75%, transparent 76%)" }} aria-label="Current income, expenses, and remaining balance chart">
      {values.map((item) => <Box key={item.label} sx={{ width: "25%", maxWidth: 92, textAlign: "center" }}><Typography variant="caption" sx={{ fontWeight: 800, color: "text.secondary" }}>{money(item.value)}</Typography><Box sx={{ height: item.value > 0 ? Math.max(6, Math.round((item.value / maximum) * 112)) : 2, bgcolor: item.color, borderRadius: "8px 8px 2px 2px", mt: 0.5, transition: "height .3s ease" }} /><Typography variant="caption" color="text.secondary">{item.label}</Typography></Box>)}
    </Box>
  </Card>;
}

function AttendancePreview({ summary, onOpen }) {
  const days = summary?.days || [];
  const hasRecords = days.some((day) => day.recorded);
  return <Card sx={{ p: 2.5, height: "100%", display: "flex", flexDirection: "column" }}>
    <PanelTitle title="Attendance this week" action={hasRecords ? `${summary.weeklyPercentage}%` : "No records"} />
    <Box sx={{ display: "flex", height: 126, mt: 1.5, gap: 1.2, alignItems: "end", justifyContent: "space-around" }}>
      {days.map((day) => {
        const total = day.present + day.absent;
        const presentHeight = total ? (day.present / total) * 100 : 0;
        return <Box key={day.date} sx={{ textAlign: "center", flex: 1, minWidth: 0 }}>
          <Typography variant="caption" sx={{ fontWeight: 800 }}>{day.recorded ? `${day.percentage}%` : "—"}</Typography>
          <Box title={day.recorded ? `${day.present} present, ${day.absent} absent` : "Attendance not recorded"} sx={{ height: 82, bgcolor: "#edf1f5", borderRadius: 2.5, display: "flex", flexDirection: "column", justifyContent: "flex-end", overflow: "hidden", mt: .35 }}>
            {day.recorded && <><Box sx={{ height: `${100 - presentHeight}%`, bgcolor: "#e75a5a" }} /><Box sx={{ height: `${presentHeight}%`, bgcolor: "#39a96b" }} /></>}
          </Box>
          <Typography variant="caption" color="text.secondary">{new Date(`${day.date}T00:00:00`).toLocaleDateString("en-US", { weekday: "short" })}</Typography>
        </Box>;
      })}
    </Box>
    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1.5, mt: 1.5, pt: 1.25, borderTop: "1px solid #edf2f7" }}>
      <Box><Typography variant="caption" color="text.secondary">Today</Typography><Typography variant="body2" fontWeight={800}>{summary ? `${summary.todayPresent} present · ${summary.todayAbsent} absent` : "Unavailable"}</Typography></Box>
      <Box sx={{ textAlign: "right" }}><Typography variant="caption" color="text.secondary">Classrooms recorded</Typography><Typography variant="body2" fontWeight={800}>{summary ? `${summary.submittedClassrooms} of ${summary.expectedClassrooms}` : "—"}</Typography></Box>
    </Box>
    {summary?.missingClassrooms?.length > 0 && <Typography variant="caption" color="error.main" sx={{ mt: 1 }} title={summary.missingClassrooms.join(", ")}>{summary.missingClassrooms.length} classroom{summary.missingClassrooms.length === 1 ? " has" : "s have"} not submitted attendance today.</Typography>}
    {onOpen && <Button size="small" onClick={onOpen} sx={{ alignSelf: "flex-start", mt: "auto", px: 0 }}>Open attendance</Button>}
  </Card>;
}

function ActionRequiredPanel({ items, onNavigate }) {
  return <Card sx={{ p: 2.5, height: "100%" }}><PanelTitle title="Action required" action={items.length ? `${items.length} item${items.length === 1 ? "" : "s"}` : "All clear"} />
    {items.length ? <Box sx={{ mt: 1.25 }}>{items.map((item, index) => {
      const error = item.severity === "error";
      return <Box component="button" type="button" key={`${item.module}-${item.text}`} onClick={() => onNavigate?.(item.module)} sx={{ width: "100%", border: 0, bgcolor: "transparent", display: "flex", alignItems: "center", gap: 1.25, px: .5, py: 1.1, borderBottom: index === items.length - 1 ? "none" : "1px solid #edf2f7", textAlign: "left", cursor: "pointer", borderRadius: 1.5, "&:hover": { bgcolor: "#f8fafc" } }}>
        <Box sx={{ width: 34, height: 34, borderRadius: "10px", display: "grid", placeItems: "center", flexShrink: 0, bgcolor: error ? "#ffebee" : "#fff7df", color: error ? "#d32f2f" : "#9a6700" }}><ErrorOutlineRoundedIcon fontSize="small" /></Box>
        <Typography variant="body2" sx={{ fontWeight: 750, flexGrow: 1, color: "text.primary" }}>{item.text}</Typography><ArrowOutwardRoundedIcon sx={{ fontSize: 18, color: "text.secondary" }} />
      </Box>;
    })}</Box> : <Box sx={{ minHeight: 160, display: "grid", placeItems: "center", textAlign: "center" }}><Box><TaskAltRoundedIcon sx={{ fontSize: 42, color: "success.main" }} /><Typography fontWeight={800}>Nothing needs attention</Typography><Typography variant="caption" color="text.secondary">All monitored areas are clear.</Typography></Box></Box>}
  </Card>;
}

function CalendarCard() {
  const today = new Date();
  const month = today.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const days = Array.from({ length: 30 }, (_, index) => index + 1);
  return <Card sx={{ p: 2.5 }}><Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}><CalendarMonthOutlinedIcon color="primary" /><Typography variant="h6">{month}</Typography></Box><Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: .7, textAlign: "center" }}>{["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <Typography key={day} variant="caption" color="text.secondary" sx={{ fontWeight: 800 }}>{day}</Typography>)}{days.map((day) => <Box key={day} sx={{ width: 28, height: 28, mx: "auto", borderRadius: "8px", display: "grid", placeItems: "center", bgcolor: day === today.getDate() ? "primary.main" : "transparent", color: day === today.getDate() ? "#fff" : "text.primary", fontSize: 12, fontWeight: day === today.getDate() ? 800 : 600 }}>{day}</Box>)}</Box></Card>;
}

function UpcomingEvents({ events }) {
  return <Card sx={{ p: 2.5, flexGrow: 1 }}><PanelTitle title="Upcoming events" action="" />{events.length ? <Box sx={{ mt: 1.5, display: "flex", flexDirection: "column", gap: 1.25 }}>{events.map((event) => <Box key={event.id} sx={{ p: 1.5, bgcolor: "#eef4ff", borderRadius: "12px" }}><Typography variant="caption" sx={{ display: "inline-block", px: .8, py: .25, borderRadius: "5px", bgcolor: "secondary.main", fontWeight: 800 }}>{shortDate(event.startDate)}</Typography><Typography variant="body2" sx={{ fontWeight: 800, mt: .8 }}>{event.name}</Typography><Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>{event.eventCategory?.name || "Event"}</Typography></Box>)}</Box> : <Typography color="text.secondary" sx={{ textAlign: "center", py: 4 }}>No upcoming events.</Typography>}</Card>;
}

function PanelTitle({ title, action }) { return <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}><Typography variant="subtitle1">{title}</Typography>{action && <Typography variant="caption" sx={{ px: 1, py: .5, borderRadius: "7px", bgcolor: "#f4f7fc", color: "text.secondary", fontWeight: 800 }}>{action}</Typography>}</Box>; }
function Legend({ label, value, color }) { return <Box><Box sx={{ display: "flex", alignItems: "center", gap: .65 }}><Box sx={{ width: 9, height: 9, borderRadius: "3px", bgcolor: color }} /><Typography variant="caption" color="text.secondary">{label}</Typography></Box><Typography variant="body2" sx={{ fontWeight: 800, mt: .25 }}>{value}</Typography></Box>; }

export default Dashboard;
