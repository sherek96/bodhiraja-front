import { useEffect, useState } from "react";
import { Alert, Box, Button, Card, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import LocalLibraryOutlinedIcon from "@mui/icons-material/LocalLibraryOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import { EmployeeService, FinanceService, LibraryService, StudentService } from "../../services/api";
import { useSaveFeedback } from "../../context/SaveFeedbackContext";
import { useAuth } from "../../context/AuthContext";
import { canAccess, canManage } from "../../security/accessControl";
import LibraryDashboard from "./LibraryDashboard";
import BookTable from "./BookTable";
import MemberTable from "./MemberTable";
import LendingTable from "./LendingTable";
import BookForm from "./BookForm";
import MemberForm from "./MemberForm";
import IssueBookForm from "./IssueBookForm";
import ReturnBookForm from "./ReturnBookForm";
import LibraryDetailDrawer from "./LibraryDetailDrawer";

const emptyData = { categories: [], books: [], members: [], lendings: [], students: [], employees: [], pools: [], incomeCategories: [] };

function LibraryManagement() {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  const { user } = useAuth();
  const hasFullAccess = canManage(user?.roles, "Library");
  const [data, setData] = useState(emptyData);
  const [tab, setTab] = useState("books");
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [category, setCategory] = useState({ name: "", description: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [categories, books, members, lendings, students, employees, pools, incomeCategories] = await Promise.all([
        LibraryService.getCategories(), LibraryService.getBooks(), LibraryService.getMembers(), LibraryService.getLendings(),
        StudentService.getAll(), canAccess(user?.roles, "Employees") ? EmployeeService.getAll() : Promise.resolve([]),
        hasFullAccess ? FinanceService.getPools() : Promise.resolve([]),
        hasFullAccess ? FinanceService.getIncomeCategories() : Promise.resolve([]),
      ]);
      setData({ categories: categories || [], books: books || [], members: members || [], lendings: lendings || [], students: students || [], employees: employees || [], pools: pools || [], incomeCategories: incomeCategories || [] });
    } catch (err) {
      setError(err.message || "Unable to load library records.");
    } finally {
      setLoading(false);
    }
  };

  // Initial remote hydration is intentionally performed once when this module mounts.
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const runMutation = async (confirmation, operation, successMessage) => {
    if (!(await confirmSave(confirmation))) return false;
    setSaving(true);
    setError("");
    try {
      await operation();
      setForm(null);
      setSelected(null);
      setDetail(null);
      setCategoryOpen(false);
      await load();
      showSaveSuccess(successMessage);
      return true;
    } catch (err) {
      setError(err.message || "Unable to update the library record.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveBook = (payload, book) => runMutation(
    { title: book ? "Confirm book update" : "Confirm new book", message: book ? `Update “${book.title}”?` : `Add “${payload.title}” to the catalogue?` },
    () => book ? LibraryService.updateBook(book.id, payload) : LibraryService.createBook(payload),
    book ? "Book updated successfully." : "Book added successfully.",
  );
  const saveMember = (payload, member) => runMutation(
    { title: member ? "Confirm member update" : "Confirm new member", message: member ? `Update membership ${member.membershipNo}?` : "Create a library membership and generate its LIB number?" },
    () => member ? LibraryService.updateMember(member.id, payload) : LibraryService.createMember(payload),
    member ? "Library member updated successfully." : "Library member added successfully.",
  );
  const deleteBook = (book) => runMutation(
    { title: "Delete book", message: `Permanently delete “${book.title}”? This will fail if the book has lending history.` },
    () => LibraryService.deleteBook(book.id),
    "Book deleted successfully.",
  );
  const changeMemberStatus = (member) => {
    const nextStatus = member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    return runMutation(
      { title: nextStatus === "SUSPENDED" ? "Suspend member" : "Reactivate member", message: `${nextStatus === "SUSPENDED" ? "Suspend" : "Reactivate"} membership ${member.membershipNo}?` },
      () => LibraryService.updateMember(member.id, { membershipNo: member.membershipNo, status: nextStatus, ...(member.student ? { student: { id: member.student.id } } : { employee: { id: member.employee.id } }) }),
      `Member ${nextStatus === "SUSPENDED" ? "suspended" : "reactivated"} successfully.`,
    );
  };
  const issueBook = (payload) => runMutation({ title: "Confirm book issue", message: "Issue this book to the selected member?" }, () => LibraryService.issue(payload), "Book issued successfully.");
  const returnBook = (payload) => runMutation({ title: "Confirm book return", message: "Complete this return and record any displayed fine?" }, () => LibraryService.returnBook(selected.id, payload), "Book returned successfully.");
  const saveCategory = () => runMutation({ title: "Confirm category", message: `Create the “${category.name}” category?` }, () => LibraryService.createCategory(category), "Book category added successfully.");
  const openForm = (type, item = null) => { setSelected(item); setForm(type); setDetail(null); };

  const tabs = [
    { key: "books", label: "Books" },
    { key: "members", label: "Members" },
    { key: "lendings", label: "Lendings" },
    { key: "overdue", label: `Overdue (${data.lendings.filter((item) => item.status === "OVERDUE").length})` },
  ];

  return <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
    <LibraryDashboard books={data.books} lendings={data.lendings} />
    <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.25, flexWrap: "wrap" }}>
      <Button variant="outlined" startIcon={<RefreshIcon />} onClick={load}>Reload</Button>
      {hasFullAccess && <><Button variant="outlined" startIcon={<AddIcon />} onClick={() => { setCategory({ name: "", description: "" }); setCategoryOpen(true); }}>Category</Button><Button variant="outlined" startIcon={<AddIcon />} onClick={() => openForm("member")}>Member</Button><Button variant="outlined" startIcon={<AddIcon />} onClick={() => openForm("book")}>Book</Button><Button variant="contained" startIcon={<AddIcon />} onClick={() => openForm("issue")} color="secondary">Issue book</Button></>}
    </Box>
    <Card elevation={0} sx={{ p: { xs: 2, md: 3 }, border: "1px solid #edf2f7", borderRadius: "16px" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, flexWrap: "wrap", mb: 3 }}><Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}><LocalLibraryOutlinedIcon color="secondary" /><Box><Typography variant="h6" fontWeight={800}>Library management</Typography><Typography variant="body2" color="text.secondary">Inventory, member access, circulation, overdue records, and fines.</Typography></Box></Box><Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap" }}>{tabs.map((item) => <Button key={item.key} variant={tab === item.key ? "contained" : "text"} color={item.key === "overdue" && tab === item.key ? "error" : "primary"} onClick={() => setTab(item.key)} sx={{ textTransform: "none", borderRadius: "8px" }}>{item.label}</Button>)}</Box></Box>
      {error && <Alert severity="error" variant="filled" sx={{ mb: 2 }}>{error}</Alert>}
      {loading ? <Box sx={{ py: 8, display: "grid", placeItems: "center" }}><CircularProgress color="secondary" /></Box> : <>
        {tab === "books" && <BookTable books={data.books} canManage={hasFullAccess} onView={(item) => setDetail({ type: "book", item })} onEdit={(item) => openForm("book", item)} onDelete={deleteBook} />}
        {tab === "members" && <MemberTable members={data.members} canManage={hasFullAccess} onView={(item) => setDetail({ type: "member", item })} onEdit={(item) => openForm("member", item)} onStatusChange={changeMemberStatus} />}
        {tab === "lendings" && <LendingTable lendings={data.lendings} canManage={hasFullAccess} onView={(item) => setDetail({ type: "lending", item })} onReturn={(item) => openForm("return", item)} />}
        {tab === "overdue" && <LendingTable lendings={data.lendings} overdueOnly canManage={hasFullAccess} onView={(item) => setDetail({ type: "lending", item })} onReturn={(item) => openForm("return", item)} />}
      </>}
    </Card>

    {form === "book" && <BookForm open book={selected} categories={data.categories} saving={saving} onClose={() => setForm(null)} onSubmit={saveBook} />}
    {form === "member" && <MemberForm open member={selected} students={data.students} employees={data.employees} saving={saving} onClose={() => setForm(null)} onSubmit={saveMember} />}
    {form === "issue" && <IssueBookForm open books={data.books} members={data.members} saving={saving} onClose={() => setForm(null)} onSubmit={issueBook} />}
    {form === "return" && <ReturnBookForm open lending={selected} pools={data.pools} incomeCategories={data.incomeCategories} saving={saving} onClose={() => setForm(null)} onSubmit={returnBook} />}
    <LibraryDetailDrawer detail={detail} canManage={hasFullAccess} onClose={() => setDetail(null)} onEdit={(item) => openForm(detail.type, item)} />

    <Dialog open={categoryOpen} onClose={() => !saving && setCategoryOpen(false)} fullWidth maxWidth="xs"><DialogTitle fontWeight={800}>Add book category</DialogTitle><DialogContent sx={{ pt: "12px !important", display: "flex", flexDirection: "column", gap: 2 }}><TextField label="Category name" required value={category.name} onChange={(e) => setCategory({ ...category, name: e.target.value })} /><TextField label="Description" multiline minRows={3} value={category.description} onChange={(e) => setCategory({ ...category, description: e.target.value })} /></DialogContent><DialogActions><Button onClick={() => setCategoryOpen(false)}>Cancel</Button><Button variant="contained" disabled={saving || !category.name.trim()} onClick={saveCategory}>Create category</Button></DialogActions></Dialog>
  </Box>;
}

export default LibraryManagement;
