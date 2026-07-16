import { alpha, createTheme } from "@mui/material/styles";

const blue = "#1267e8";
const blueDark = "#0d4fb5";
const gold = "#ffc857";
const ink = "#1e293b";
const muted = "#738096";
const line = "#dce7f8";

const theme = createTheme({
  palette: {
    primary: { main: blue, dark: blueDark, contrastText: "#fff" },
    secondary: { main: gold, dark: "#e9ad36", contrastText: ink },
    background: { default: "#eaf1ff", paper: "#ffffff" },
    text: { primary: ink, secondary: muted },
    divider: line,
    success: { main: "#2da56b" },
    error: { main: "#b85c57" },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Inter", "Nunito Sans", "Roboto", sans-serif',
    h4: { fontWeight: 800, letterSpacing: "-0.035em" },
    h5: { fontWeight: 800, letterSpacing: "-0.025em" },
    h6: { fontWeight: 800, letterSpacing: "-0.015em" },
    subtitle1: { fontWeight: 700 },
    button: { fontWeight: 700 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: "#eaf1ff", color: ink },
        "*": { boxSizing: "border-box" },
      },
    },
    MuiAppBar: {
      styleOverrides: { root: { backgroundColor: "#fff", color: ink, borderBottom: `1px solid ${line}` } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 10, textTransform: "none", minHeight: 38, fontWeight: 750 },
        containedSecondary: { color: ink, "&:hover": { backgroundColor: "#e9ad36" } },
        outlined: { borderColor: "#c8d9f4", "&:hover": { borderColor: blue, backgroundColor: alpha(blue, 0.04) } },
      },
    },
    MuiCard: {
      styleOverrides: { root: { border: `1px solid ${line}`, borderRadius: 16, boxShadow: "0 8px 24px rgba(78, 113, 164, 0.06)", backgroundColor: "#fff" } },
    },
    MuiDrawer: { styleOverrides: { paper: { borderColor: line, backgroundColor: "#fff" } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          backgroundColor: "#fff",
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#adc7ed" },
          "&.Mui-error": { backgroundColor: "#fffafa" },
          "&.Mui-error .MuiOutlinedInput-notchedOutline": { borderColor: "#d99a96" },
        },
        notchedOutline: { borderColor: "#cfddf1" },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: {
          marginLeft: 2,
          marginTop: 5,
          fontSize: "0.75rem",
          "&.Mui-error": { color: "#a84f4a", fontWeight: 500 },
        },
      },
    },
    MuiTableContainer: { styleOverrides: { root: { border: `1px solid ${line}`, borderRadius: 12, backgroundColor: "#fff" } } },
    MuiTableHead: { styleOverrides: { root: { backgroundColor: "#f4f8ff" } } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 800, color: muted, paddingTop: 14, paddingBottom: 14 }, root: { borderColor: "#e7eef9" } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 7, fontWeight: 750 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 10 } } },
  },
});

export default theme;
