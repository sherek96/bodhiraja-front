import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import ArrowOutwardRoundedIcon from "@mui/icons-material/ArrowOutwardRounded";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import { AcademicYearService, AttendanceService, ClassroomService, EnrollmentService, EventService, FinanceService, LibraryService, PromotionService, StudentService } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { canAccess, canManage, hasRole } from "../../security/accessControl";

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
  const [data, setData] = useState({ students: [], events: [], incomes: [], expenses: [], pools: [], attendance: null, lendings: [], enrollments: [], pendingPromotions: 0, academicYears: [], books: [], classTeacherAssignments: [], subjectTeacherAssignments: [], academicYearsLoaded: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const requests = [
        canAccess(user?.roles, "Students") ? StudentService.getAll() : Promise.resolve([]),
        canAccess(user?.roles, "Events") ? EventService.getAll() : Promise.resolve([]),
        canAccess(user?.roles, "Finance") ? FinanceService.getIncomes() : Promise.resolve([]),
        canAccess(user?.roles, "Finance") ? FinanceService.getExpenses() : Promise.resolve([]),
        canAccess(user?.roles, "Finance") ? FinanceService.getPools() : Promise.resolve([]),
        canAccess(user?.roles, "Attendance")
          ? AttendanceService.getDashboardSummary(currentWeek().from, currentWeek().to)
          : Promise.resolve(null),
        canManage(user?.roles, "Library") ? LibraryService.getLendings() : Promise.resolve([]),
        canAccess(user?.roles, "Enrollments") ? EnrollmentService.getAll() : Promise.resolve([]),
        canAccess(user?.roles, "Promotions") ? PromotionService.getPendingCount() : Promise.resolve(0),
        canAccess(user?.roles, "Academic Years") ? AcademicYearService.getAll() : Promise.resolve([]),
        canAccess(user?.roles, "Library") ? LibraryService.getBooks() : Promise.resolve([]),
        hasRole(user?.roles, "TEACHER") && !["ADMIN", "PRINCIPAL", "VICEPRINCIPAL", "LIBRARIAN"].some((role) => hasRole(user?.roles, role))
          ? ClassroomService.getClassTeacherAssignments()
          : Promise.resolve([]),
        hasRole(user?.roles, "TEACHER") && !["ADMIN", "PRINCIPAL", "VICEPRINCIPAL", "LIBRARIAN"].some((role) => hasRole(user?.roles, role))
          ? ClassroomService.getSubjectTeacherAssignments()
          : Promise.resolve([]),
      ];
      const results = await Promise.allSettled(requests);
      if (!active) return;
      const value = (index) => results[index].status === "fulfilled" && Array.isArray(results[index].value) ? results[index].value : [];
      const attendance = results[5].status === "fulfilled" ? results[5].value : null;
      const pendingPromotions = results[8].status === "fulfilled" ? Number(results[8].value || 0) : 0;
      setData({ students: value(0), events: value(1), incomes: value(2), expenses: value(3), pools: value(4), attendance, lendings: value(6), enrollments: value(7), pendingPromotions, academicYears: value(9), books: value(10), classTeacherAssignments: value(11), subjectTeacherAssignments: value(12), academicYearsLoaded: results[9].status === "fulfilled" && canAccess(user?.roles, "Academic Years") });
      setLoading(false);
    };
    load();
    return () => { active = false; };
  }, [user?.roles]);

  const metrics = useMemo(() => {
    const income = data.incomes.reduce((total, item) => total + Number(item.amount || 0), 0);
    const expenses = data.expenses.reduce((total, item) => total + Number(item.amount || 0), 0);
    const balance = data.pools.reduce((total, pool) => total + Number(pool.currentBalance || 0), 0);
    return { income, expenses, balance };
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
      const enrolledStudentIds = new Set(data.enrollments.filter((enrollment) => enrollment.status === "ACTIVE").map((enrollment) => enrollment.student?.id));
      const withoutEnrollment = data.students.filter((student) => student.status === "ACTIVE" && !enrolledStudentIds.has(student.id)).length;
      if (withoutEnrollment > 0) items.push({ severity: "warning", module: "Enrollments", text: `${withoutEnrollment} active student${withoutEnrollment === 1 ? " has" : "s have"} no active enrollment` });
    }

    if (data.pendingPromotions > 0) items.push({ severity: "warning", module: "Promotions", text: `${data.pendingPromotions} student${data.pendingPromotions === 1 ? " is" : "s are"} awaiting a promotion decision` });

    const depletedPools = data.pools.filter((pool) => Number(pool.currentBalance || 0) <= 0).length;
    if (depletedPools > 0) items.push({ severity: "warning", module: "Finance", text: `${depletedPools} funding pool${depletedPools === 1 ? " has" : "s have"} no remaining balance` });

    if (data.academicYearsLoaded && !data.academicYears.some((year) => year.status === "CURRENT")) items.push({ severity: "error", module: "Academic Years", text: "No current academic year has been established" });
    return items;
  }, [data, user?.roles]);

  const summaryItems = useMemo(() => {
    const nextEvent = upcomingEvents[0];
    const nextEventItem = {
      label: "Next event",
      value: nextEvent ? shortDate(nextEvent.startDate) : "None scheduled",
      detail: nextEvent?.name || "No upcoming events",
      module: "Events",
    };
    const availableCopies = data.books.reduce((total, book) => total + Number(book.availableCopies || 0), 0);

    if (hasRole(user?.roles, "STUDENT")) {
      return [
        { label: "Student", value: user?.student?.ordinationName || user?.student?.fullName || user?.username, detail: user?.student?.status || "Active profile" },
        { label: "Admission number", value: user?.student?.admissionNo || "—", detail: "Student profile" },
        { label: "Available books", value: availableCopies, detail: "Copies ready to borrow", module: "Library" },
        nextEventItem,
      ];
    }

    if (hasRole(user?.roles, "LIBRARIAN")) {
      const overdue = data.lendings.filter((loan) => loan.status === "OVERDUE").length;
      return [
        { label: "Available books", value: availableCopies, detail: "Copies ready to issue", module: "Library" },
        { label: "Overdue loans", value: overdue, detail: overdue ? "Needs follow-up" : "All loans on time", module: "Library", warning: overdue > 0 },
        { label: "Active loans", value: data.lendings.filter((loan) => loan.status === "ISSUED").length, detail: "Currently issued", module: "Library" },
        nextEventItem,
      ];
    }

    const isManagement = ["ADMIN", "PRINCIPAL", "VICEPRINCIPAL"].some((role) => hasRole(user?.roles, role));
    if (hasRole(user?.roles, "TEACHER") && !isManagement) {
      const currentClasses = data.classTeacherAssignments.filter((item) => item.status === "ACTIVE" && item.academicYear?.status === "CURRENT");
      const teachingClasses = data.subjectTeacherAssignments.filter((item) => item.status === "ACTIVE" && item.academicYear?.status === "CURRENT");
      return [
        { label: "My classroom", value: currentClasses[0]?.name || "Not assigned", detail: currentClasses[0]?.academicYear?.name || "Current year", module: "Classrooms" },
        { label: "Teaching classrooms", value: teachingClasses.length, detail: "Current subject assignments", module: "Exam Marks" },
        { label: "Attendance today", value: data.attendance ? `${data.attendance.submittedClassrooms} of ${data.attendance.expectedClassrooms}` : "Unavailable", detail: "Classrooms submitted", module: "Attendance", warning: (data.attendance?.missingClassrooms?.length || 0) > 0 },
        nextEventItem,
      ];
    }

    const currentYear = data.academicYears.find((year) => year.status === "CURRENT");
    return [
      { label: "Academic year", value: currentYear?.name || "Not established", detail: currentYear ? "Current" : "Action required", module: "Academic Years", warning: !currentYear },
      { label: "Attendance today", value: data.attendance ? `${data.attendance.submittedClassrooms} of ${data.attendance.expectedClassrooms}` : "Unavailable", detail: "Classrooms submitted", module: "Attendance", warning: (data.attendance?.missingClassrooms?.length || 0) > 0 },
      { label: "Action required", value: actionItems.length, detail: actionItems.length ? "Items need attention" : "All monitored areas clear", warning: actionItems.length > 0 },
      nextEventItem,
    ].filter((item) => !item.module || canAccess(user?.roles, item.module));
  }, [actionItems, data, upcomingEvents, user]);

  return (
    <Box sx={{ maxWidth: 1500, mx: "auto" }}>
     

      {loading ? <Box sx={{ height: 360, display: "grid", placeItems: "center" }}><CircularProgress /></Box> : (
        <Grid container spacing={2.5}>
          <Grid size={12}><CompactSummary items={summaryItems} onNavigate={onNavigate} /></Grid>
          <Grid size={{ xs: 12, lg: 9 }}>
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, md: 4 }}><StudentSplit students={data.students} /></Grid>
              <Grid size={{ xs: 12, md: 8 }}><FinanceTrend income={metrics.income} expenses={metrics.expenses} balance={metrics.balance} /></Grid>
              <Grid size={{ xs: 12, md: 5 }}><AttendancePreview summary={data.attendance} onOpen={canAccess(user?.roles, "Attendance") ? () => onNavigate?.("Attendance") : null} /></Grid>
              <Grid size={{ xs: 12, md: 7 }}><UpcomingEvents events={upcomingEvents} /></Grid>
            </Grid>
          </Grid>

          <Grid size={{ xs: 12, lg: 3 }}>
            <CalendarCard />
          </Grid>
        </Grid>
      )}
    </Box>
  );
}

function CompactSummary({ items, onNavigate }) {
  return <Card sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: `repeat(${Math.max(items.length, 1)}, 1fr)` }, overflow: "hidden" }}>
    {items.map((item, index) => <Box component={item.module ? "button" : "div"} type={item.module ? "button" : undefined} key={item.label} onClick={item.module ? () => onNavigate?.(item.module) : undefined} sx={{ minWidth: 0, minHeight: 78, px: { xs: 1.5, sm: 2.25 }, py: 1.5, border: 0, borderRight: { md: index < items.length - 1 ? "1px solid #e7edf5" : 0 }, borderBottom: { xs: index < items.length - 2 ? "1px solid #e7edf5" : 0, md: 0 }, bgcolor: item.warning ? "#fff8e6" : "background.paper", textAlign: "left", cursor: item.module ? "pointer" : "default", "&:hover": item.module ? { bgcolor: item.warning ? "#fff2cc" : "#f7faff" } : undefined }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", fontWeight: 700 }}>{item.label}</Typography>
      <Box sx={{ display: "flex", alignItems: "center", gap: .75, minWidth: 0 }}><Typography variant="h6" noWrap sx={{ color: item.warning ? "warning.dark" : "text.primary" }}>{item.value}</Typography>{item.module && <ArrowOutwardRoundedIcon sx={{ fontSize: 16, color: "text.secondary", flexShrink: 0 }} />}</Box>
      <Typography variant="caption" color={item.warning ? "warning.dark" : "text.secondary"} noWrap sx={{ display: "block" }}>{item.detail}</Typography>
    </Box>)}
  </Card>;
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

function CalendarCard() {
  const today = new Date();
  const month = today.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const days = Array.from({ length: 30 }, (_, index) => index + 1);
  return <Card sx={{ p: 2.5 }}><Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}><CalendarMonthOutlinedIcon color="primary" /><Typography variant="h6">{month}</Typography></Box><Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: .7, textAlign: "center" }}>{["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => <Typography key={day} variant="caption" color="text.secondary" sx={{ fontWeight: 800 }}>{day}</Typography>)}{days.map((day) => <Box key={day} sx={{ width: 28, height: 28, mx: "auto", borderRadius: "8px", display: "grid", placeItems: "center", bgcolor: day === today.getDate() ? "primary.main" : "transparent", color: day === today.getDate() ? "#fff" : "text.primary", fontSize: 12, fontWeight: day === today.getDate() ? 800 : 600 }}>{day}</Box>)}</Box></Card>;
}

function UpcomingEvents({ events }) {
  return <Card sx={{ p: 2.5, height: "100%" }}><PanelTitle title="Upcoming events" action="" />{events.length ? <Box sx={{ mt: 1.5, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.25 }}>{events.map((event) => <Box key={event.id} sx={{ p: 1.5, bgcolor: "#eef4ff", borderRadius: "12px" }}><Typography variant="caption" sx={{ display: "inline-block", px: .8, py: .25, borderRadius: "5px", bgcolor: "secondary.main", fontWeight: 800 }}>{shortDate(event.startDate)}</Typography><Typography variant="body2" sx={{ fontWeight: 800, mt: .8 }}>{event.name}</Typography><Typography variant="caption" color="primary.main" sx={{ fontWeight: 700 }}>{event.eventCategory?.name || "Event"}</Typography></Box>)}</Box> : <Typography color="text.secondary" sx={{ textAlign: "center", py: 4 }}>No upcoming events.</Typography>}</Card>;
}

function PanelTitle({ title, action }) { return <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}><Typography variant="subtitle1">{title}</Typography>{action && <Typography variant="caption" sx={{ px: 1, py: .5, borderRadius: "7px", bgcolor: "#f4f7fc", color: "text.secondary", fontWeight: 800 }}>{action}</Typography>}</Box>; }
function Legend({ label, value, color }) { return <Box><Box sx={{ display: "flex", alignItems: "center", gap: .65 }}><Box sx={{ width: 9, height: 9, borderRadius: "3px", bgcolor: color }} /><Typography variant="caption" color="text.secondary">{label}</Typography></Box><Typography variant="body2" sx={{ fontWeight: 800, mt: .25 }}>{value}</Typography></Box>; }

export default Dashboard;
