import { Box, Card, Typography } from "@mui/material";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";

function LibraryDashboard({ books = [], lendings = [] }) {
  const metrics = [
    { label: "Book titles", value: books.length, icon: AutoStoriesOutlinedIcon, color: "#315b9d" },
    { label: "Available copies", value: books.reduce((sum, book) => sum + (book.availableCopies || 0), 0), icon: Inventory2OutlinedIcon, color: "#2e7d32" },
    { label: "Active loans", value: lendings.filter((item) => ["ISSUED", "OVERDUE"].includes(item.status)).length, icon: MenuBookOutlinedIcon, color: "#ef6c00" },
    { label: "Overdue", value: lendings.filter((item) => item.status === "OVERDUE").length, icon: WarningAmberOutlinedIcon, color: "#d32f2f" },
    { label: "Fines collected", value: `Rs. ${lendings.reduce((sum, item) => sum + Number(item.fineAmount || 0), 0).toLocaleString()}`, icon: PaymentsOutlinedIcon, color: "#7b1fa2" },
  ];

  return <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(5, 1fr)" }, gap: 2 }}>
    {metrics.map(({ label, value, icon: Icon, color }) => <Card key={label} elevation={0} sx={{ p: 2.25, border: "1px solid #e7edf5", borderRadius: "14px" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
        <Box><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="h5" sx={{ mt: 0.5, fontWeight: 800 }}>{value}</Typography></Box>
        <Box sx={{ width: 40, height: 40, display: "grid", placeItems: "center", borderRadius: "12px", bgcolor: `${color}14`, color }}><Icon /></Box>
      </Box>
    </Card>)}
  </Box>;
}

export default LibraryDashboard;
