import { useState, useEffect } from "react";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import InputBase from "@mui/material/InputBase";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import SupervisorAccountOutlinedIcon from "@mui/icons-material/SupervisorAccountOutlined";
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import LocalLibraryOutlinedIcon from "@mui/icons-material/LocalLibraryOutlined";

// NEW IMPORTS: Material-UI layout components for building the interactive modal form
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import CircularProgress from "@mui/material/CircularProgress";
// Import your hook to listen to the user information broadcast
import { useAuth } from "../context/AuthContext";
import { ClassroomService, EmployeeService, GuardianService, LibraryService, StudentService, getAssetUrl } from "../services/api";
import { canAccess, getRoleNames } from "../security/accessControl";

const drawerWidth = 240;

function Navbar({ currentTab, onLogout, setCurrentTab }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const isMenuOpen = Boolean(anchorEl);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchIndex, setSearchIndex] = useState([]);

  // NEW STATES: Tracking the modal visualization, inputs, validation, and network states
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pull the decrypted user data object from your central context vault
  const { user } = useAuth();

  // Populate username field dynamically once the global auth state resolves
  useEffect(() => {
    if (user?.username) {
      setUsername(user.username);
    }
  }, [user]);

  const handleOpenMenu = (event) => setAnchorEl(event.currentTarget);
  const handleCloseMenu = () => setAnchorEl(null);

  const loadSearchIndex = async () => {
    if (searchIndex.length || searchLoading) return;
    setSearchLoading(true);
    const responses = await Promise.allSettled([
      canAccess(user?.roles, "Students") ? StudentService.getAll() : Promise.resolve([]),
      canAccess(user?.roles, "Employees") ? EmployeeService.getAll() : Promise.resolve([]),
      canAccess(user?.roles, "Guardians") ? GuardianService.getAll() : Promise.resolve([]),
      canAccess(user?.roles, "Classrooms") ? ClassroomService.getAll() : Promise.resolve([]),
      canAccess(user?.roles, "Library") ? LibraryService.getBooks() : Promise.resolve([]),
    ]);
    const records = (index) => responses[index].status === "fulfilled" && Array.isArray(responses[index].value) ? responses[index].value : [];
    setSearchIndex([
      ...records(0).map((item) => ({ id: `student-${item.id}`, label: item.fullName || item.registrationNo || "Student", detail: item.registrationNo || "Student", type: "Student", tab: "Students", icon: <SchoolOutlinedIcon /> })),
      ...records(1).map((item) => ({ id: `employee-${item.id}`, label: item.fullName || item.employeeNo || "Employee", detail: item.designation?.name || item.employeeNo || "Employee", type: "Employee", tab: "Employees", icon: <GroupsOutlinedIcon /> })),
      ...records(2).map((item) => ({ id: `guardian-${item.id}`, label: item.fullName || item.nic || "Guardian", detail: item.nic || "Guardian", type: "Guardian", tab: "Guardians", icon: <SupervisorAccountOutlinedIcon /> })),
      ...records(3).map((item) => ({ id: `classroom-${item.id}`, label: item.name || item.classroomName || "Classroom", detail: item.academicYear?.name || "Classroom", type: "Classroom", tab: "Classrooms", icon: <MeetingRoomOutlinedIcon /> })),
      ...records(4).map((item) => ({ id: `book-${item.id}`, label: item.title || "Book", detail: item.author || item.isbn || "Library book", type: "Book", tab: "Library", icon: <LocalLibraryOutlinedIcon /> })),
    ]);
    setSearchLoading(false);
  };

  const matchingResults = searchQuery.trim().length < 2 ? [] : searchIndex.filter((item) => `${item.label} ${item.detail} ${item.type}`.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 8);
  const openResult = (item) => {
    setCurrentTab(item.tab);
    setSearchOpen(false);
    setSearchQuery("");
  };

  // NEW HANDLERS: Controlling the modal canvas lifecycle
  const handleOpenSettings = () => {
    setIsSettingsOpen(true);
    handleCloseMenu(); // Closes the tiny dropdown immediately
    setError("");
    setPassword("");
    setConfirmPassword("");
  };

  const handleCloseSettings = () => {
    if (isSubmitting) return; // Freeze modal dismissal if a backend write is active
    setIsSettingsOpen(false);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setError("");

    // Frontend Shield Validation Check
    if (password && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const token = localStorage.getItem("token"); // Extract token context for verification header

      const response = await fetch(
        "http://localhost:8080/api/users/profile/update",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            username: username,
            password: password, // Sent plain; backend catches and encodes it securely
          }),
        },
      );

      if (!response.ok) {
        const errorMessage = await response.text();
        throw new Error(errorMessage || "Failed to update credentials.");
      }

      // Success: Clear UI, close dialog, and execute the hard reset session drop down
      setIsSettingsOpen(false);
      onLogout();
    } catch (err) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayRole = () => {
    if (!user?.roles || user.roles.length === 0) return "No Role";
    const roleNames = getRoleNames(user.roles);
    const priority = ["ADMIN", "PRINCIPAL", "VICEPRINCIPAL", "LIBRARIAN", "TEACHER", "STUDENT"];
    const primaryRole = priority.find((role) => roleNames.includes(role));
    const labels = {
      ADMIN: "Admin",
      PRINCIPAL: "Principal",
      VICEPRINCIPAL: "Vice Principal",
      LIBRARIAN: "Librarian",
      TEACHER: "Teacher",
      STUDENT: "Student",
    };
    return labels[primaryRole] || "User";
  };

  return (
    <>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: `calc(100% - ${drawerWidth}px)`,
          ml: `${drawerWidth}px`,
          color: "text.primary",
          bgcolor: "background.paper",
          borderBottom: "1px solid #dce7f8",
          zIndex: (theme) => theme.zIndex.drawer.AppBar,
        }}
      >
        <Toolbar sx={{ justifyContent: "space-between", minHeight: "76px !important", px: { xs: 2, sm: 3, lg: 4 } }}>
          {/* Left Side: Dynamic title tracking */}
          <Typography variant="h5" sx={{ fontWeight: 800, minWidth: "150px" }}>
            {currentTab}
          </Typography>

          <Box sx={{ flexGrow: 1, display: "flex", justifyContent: "center", px: { xs: 1, md: 3 }, position: "relative" }}>
            <ClickAwayListener onClickAway={() => setSearchOpen(false)}>
              <Box sx={{ width: "100%", maxWidth: 500, position: "relative" }}>
                <Paper elevation={0} sx={{ height: 48, display: "flex", alignItems: "center", px: 1.5, borderRadius: "12px", bgcolor: "#f7f8f6", border: "1px solid transparent", transition: "all .2s", "&:focus-within": { bgcolor: "#fff", borderColor: "primary.main", boxShadow: "0 0 0 3px rgba(18,103,232,.1)" } }}>
                  {searchLoading ? <CircularProgress size={19} sx={{ mr: 1.25 }} /> : <SearchRoundedIcon sx={{ color: "text.secondary", mr: 1.25 }} />}
                  <InputBase value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} onFocus={() => { setSearchOpen(true); loadSearchIndex(); }} placeholder="Search students, staff, classrooms, books..." inputProps={{ "aria-label": "Universal search" }} sx={{ flex: 1, fontSize: 14 }} />
                </Paper>
                {searchOpen && searchQuery.trim().length >= 2 && <Paper elevation={6} sx={{ position: "absolute", top: 56, left: 0, right: 0, zIndex: 10, borderRadius: "12px", overflow: "hidden", border: "1px solid #dce7f8" }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", px: 2, pt: 1.5, fontWeight: 800, letterSpacing: .5 }}>UNIVERSAL SEARCH</Typography>
                  <List dense sx={{ py: .75 }}>{matchingResults.length ? matchingResults.map((item) => <ListItemButton key={item.id} onClick={() => openResult(item)} sx={{ py: 1, px: 2 }}><ListItemIcon sx={{ minWidth: 36, color: "primary.main" }}>{item.icon}</ListItemIcon><ListItemText primary={item.label} secondary={`${item.type} · ${item.detail}`} primaryTypographyProps={{ fontWeight: 750, fontSize: 14 }} secondaryTypographyProps={{ noWrap: true, fontSize: 12 }} /></ListItemButton>) : <Typography color="text.secondary" sx={{ px: 2, py: 2, fontSize: 13 }}>No matching records found.</Typography>}</List>
                </Paper>}
              </Box>
            </ClickAwayListener>
          </Box>

          {/* Right Side: Interactive Profile Dropdown Widget */}
          <Box
            onClick={handleOpenMenu}
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              cursor: "pointer",
              p: 0.5,
              borderRadius: "8px",
              "&:hover": { bgcolor: "rgba(18,103,232,0.05)" },
            }}
          >
            <Avatar
              src={getAssetUrl(user?.profilePicture) || undefined}
              sx={{ width: 38, height: 38 }}
            >
              {(user?.displayName || user?.username || "U").charAt(0).toUpperCase()}
            </Avatar>
            <Box>
              <Typography
                variant="subtitle2"
                sx={{
                  fontWeight: 600,
                  lineHeight: 1,
                  textTransform: "capitalize",
                }}
              >
                {user?.displayName || user?.username || "Guest User"}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  textTransform: "uppercase",
                  fontSize: "10px",
                  fontWeight: 700,
                }}
              >
                {displayRole()}
              </Typography>
            </Box>
            <KeyboardArrowDownIcon
              sx={{ color: "text.secondary", fontSize: 18 }}
            />
          </Box>

          {/* The Dropdown Menu Wrapper */}
          <Menu
            anchorEl={anchorEl}
            open={isMenuOpen}
            onClose={handleCloseMenu}
            transformOrigin={{ horizontal: "right", vertical: "top" }}
            anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
            // FIXED: Converted PaperProps to slotProps to prevent DOM attribute leakage
            slotProps={{
              paper: {
                elevation: 3,
                sx: { mt: 1, minWidth: 150, borderRadius: "12px" },
              },
            }}
          >
            <MenuItem
              onClick={handleOpenSettings}
              sx={{ fontSize: "14px", py: 1 }}
            >
              Settings
            </MenuItem>
            <MenuItem
              onClick={onLogout}
              sx={{
                fontSize: "14px",
                py: 1,
                color: "error.main",
                fontWeight: 600,
              }}
            >
              Log out
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* ==================== POP-UP SETTINGS CONFIGURATION MODAL (PATTERN 2) ==================== */}
      <Dialog
        open={isSettingsOpen}
        onClose={handleCloseSettings}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: { sx: { borderRadius: "16px", p: 1 } },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, pb: 1 }}>
          Account Settings
        </DialogTitle>

        <form onSubmit={handleSaveSettings}>
          <DialogContent
            sx={{ display: "flex", flexDirection: "column", gap: 2.5, pt: 1 }}
          >
            {error && (
              <Alert
                severity="error"
                sx={{ borderRadius: "8px", fontSize: "13px" }}
              >
                {error}
              </Alert>
            )}

            {/* Inside your Settings Dialog Content block */}
            <TextField
              label="Username"
              variant="outlined"
              fullWidth
              required
              disabled={isSubmitting}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              // FIXED: Removed InputLabelProps entirely to clear the DOM property warning
            />

            <TextField
              label="New Password"
              type="password"
              variant="outlined"
              fullWidth
              placeholder="Leave blank to keep unchanged"
              disabled={isSubmitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <TextField
              label="Confirm New Password"
              type="password"
              variant="outlined"
              fullWidth
              placeholder="Leave blank to keep unchanged"
              disabled={isSubmitting || !password}
              required={Boolean(password)}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </DialogContent>

          <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
            <Button
              onClick={handleCloseSettings}
              disabled={isSubmitting}
              sx={{ color: "text.secondary", fontWeight: 600 }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting}
              sx={{
                bgcolor: "primary.main",
                fontWeight: 600,
                boxShadow: "none",
                borderRadius: "8px",
                px: 3,
                "&:hover": { boxShadow: "none" },
              }}
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}

export default Navbar;
