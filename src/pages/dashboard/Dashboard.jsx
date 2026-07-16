import { useEffect, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import ArrowOutwardRoundedIcon from "@mui/icons-material/ArrowOutwardRounded";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import { EmployeeService, EventService, FinanceService, StudentService } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { canAccess } from "../../security/accessControl";

const money = (value) => `LKR ${Number(value || 0).toLocaleString()}`;
const toDate = (value) => value ? new Date(value) : null;
const shortDate = (value) => {
  const date = toDate(value);
  return date && !Number.isNaN(date) ? date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "Date pending";
};

function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ students: [], employees: [], events: [], incomes: [], expenses: [] });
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
      ];
      const results = await Promise.allSettled(requests);
      if (!active) return;
      const value = (index) => results[index].status === "fulfilled" && Array.isArray(results[index].value) ? results[index].value : [];
      setData({ students: value(0), employees: value(1), events: value(2), incomes: value(3), expenses: value(4) });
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
    return { activeStudents, teachers, staff: data.employees.length, income, expenses };
  }, [data]);

  const upcomingEvents = useMemo(() => [...data.events]
    .filter((event) => !event.startDate || toDate(event.startDate) >= new Date(new Date().setHours(0, 0, 0, 0)))
    .sort((a, b) => toDate(a.startDate) - toDate(b.startDate)).slice(0, 4), [data.events]);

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
              <Grid size={{ xs: 12, md: 8 }}><FinanceTrend income={metrics.income} expenses={metrics.expenses} /></Grid>
              <Grid size={{ xs: 12, md: 5 }}><AttendancePreview /></Grid>
              <Grid size={{ xs: 12, md: 7 }}><ActivityPanel events={upcomingEvents} /></Grid>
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

function FinanceTrend({ income, expenses }) {
  return <Card sx={{ p: 2.5, height: "100%" }}><PanelTitle title="Finance overview" action="This year" />
    <Box sx={{ display: "flex", gap: 2, mt: 1.5 }}><Legend label="Income" value={money(income)} color="secondary.main" /><Legend label="Expenses" value={money(expenses)} color="primary.main" /></Box>
    <Box sx={{ height: 152, mt: 1.5, position: "relative", overflow: "hidden" }}>
      {[25, 50, 75].map((top) => <Box key={top} sx={{ position: "absolute", top: `${top}%`, left: 0, right: 0, borderTop: "1px solid #edf2fb" }} />)}
      <svg viewBox="0 0 600 160" preserveAspectRatio="none" width="100%" height="100%" aria-label="Income and expense trend"><defs><linearGradient id="incomeFill" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#ffc857" stopOpacity=".28"/><stop offset="1" stopColor="#ffc857" stopOpacity="0"/></linearGradient></defs><path d="M0 128 C55 84 90 95 140 110 S225 62 280 92 S366 42 420 79 S515 74 600 18 L600 160 L0 160Z" fill="url(#incomeFill)"/><path d="M0 128 C55 84 90 95 140 110 S225 62 280 92 S366 42 420 79 S515 74 600 18" fill="none" stroke="#ffc857" strokeWidth="4"/><path d="M0 140 C55 120 90 90 140 123 S225 80 280 111 S366 65 420 103 S515 122 600 59" fill="none" stroke="#1267e8" strokeWidth="4"/></svg>
    </Box>
  </Card>;
}

function AttendancePreview() {
  const values = [72, 64, 70, 58, 74];
  return <Card sx={{ p: 2.5, height: "100%" }}><PanelTitle title="Attendance" action="Weekly" /><Box sx={{ display: "flex", height: 158, mt: 2, gap: 2, alignItems: "end", justifyContent: "space-around" }}>{values.map((value, index) => <Box key={value} sx={{ textAlign: "center", flex: 1 }}><Box sx={{ height: 118, bgcolor: "#edf3ff", borderRadius: 4, display: "flex", alignItems: "end", overflow: "hidden" }}><Box sx={{ height: `${value}%`, width: "100%", background: "linear-gradient(#1267e8 0 27%, #ffc857 27% 100%)", borderRadius: 4 }} /></Box><Typography variant="caption" color="text.secondary">{["Mon", "Tue", "Wed", "Thu", "Fri"][index]}</Typography></Box>)}</Box></Card>;
}

function ActivityPanel({ events }) {
  return <Card sx={{ p: 2.5, height: "100%" }}><PanelTitle title="Latest activity" action="Live" />
    <Box sx={{ mt: 1.5 }}>{events.length ? events.slice(0, 3).map((event, index) => <Box key={event.id} sx={{ display: "flex", gap: 1.5, py: 1.1, borderBottom: index === events.length - 1 ? "none" : "1px solid #edf2fb" }}><Box sx={{ width: 38, height: 38, borderRadius: "10px", bgcolor: index % 2 ? "secondary.main" : "primary.main", color: index % 2 ? "text.primary" : "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}><EmojiEventsOutlinedIcon fontSize="small" /></Box><Box sx={{ minWidth: 0, flexGrow: 1 }}><Typography variant="body2" sx={{ fontWeight: 800 }} noWrap>{event.name}</Typography><Typography variant="caption" color="text.secondary">{event.eventCategory?.name || "Institution event"}</Typography></Box><Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>{shortDate(event.startDate)}</Typography></Box>) : <Typography color="text.secondary" sx={{ py: 5, textAlign: "center" }}>No recent activities yet.</Typography>}</Box>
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
