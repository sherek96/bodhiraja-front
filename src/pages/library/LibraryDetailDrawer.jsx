import { Box, Button, Chip, Divider, Drawer, IconButton, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { memberName } from "./libraryUtils";

const Detail = ({ label, value }) => <Box><Typography variant="caption" color="text.secondary">{label}</Typography><Typography sx={{ fontWeight: 650 }}>{value || "—"}</Typography></Box>;
function LibraryDetailDrawer({ detail, canManage, onClose, onEdit }) {
  const { type, item } = detail || {};
  return <Drawer anchor="right" open={Boolean(detail)} onClose={onClose} slotProps={{ paper: { sx: { width: { xs: "100%", sm: 400 } } } }}><Box sx={{ p: 3, display: "flex", justifyContent: "space-between" }}><Typography variant="h6" fontWeight={800}>{type === "book" ? "Book details" : type === "member" ? "Member details" : "Lending details"}</Typography><IconButton onClick={onClose}><CloseIcon /></IconButton></Box><Divider /><Box sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2.25 }}>
    {type === "book" && <><Typography variant="h5" fontWeight={800}>{item?.title}</Typography><Detail label="Author" value={item?.author} /><Detail label="ISBN" value={item?.isbn} /><Detail label="Publisher" value={item?.publisher} /><Detail label="Category" value={item?.bookCategory?.name} /><Detail label="Inventory" value={`${item?.availableCopies} available of ${item?.totalCopies}`} />{canManage && <Button startIcon={<EditOutlinedIcon />} variant="outlined" onClick={() => onEdit(item)}>Edit book</Button>}</>}
    {type === "member" && <><Typography variant="h5" fontWeight={800}>{memberName(item)}</Typography><Detail label="Membership number" value={item?.membershipNo} /><Detail label="Member type" value={item?.student ? "Student" : "Staff"} /><Box><Typography variant="caption" color="text.secondary">Status</Typography><Box><Chip size="small" label={item?.status} color={item?.status === "ACTIVE" ? "success" : "warning"} /></Box></Box>{canManage && <Button startIcon={<EditOutlinedIcon />} variant="outlined" onClick={() => onEdit(item)}>Edit member</Button>}</>}
    {type === "lending" && <><Typography variant="h5" fontWeight={800}>{item?.book?.title}</Typography><Detail label="Borrower" value={memberName(item?.libraryMember)} /><Detail label="Membership number" value={item?.libraryMember?.membershipNo} /><Detail label="Issue date" value={item?.issueDate} /><Detail label="Due date" value={item?.dueDate} /><Detail label="Return date" value={item?.returnDate} /><Detail label="Fine" value={`Rs. ${Number(item?.fineAmount || 0).toLocaleString()}`} /><Chip label={item?.status} color={item?.status === "OVERDUE" ? "error" : item?.status === "RETURNED" ? "success" : "primary"} /> </>}
  </Box></Drawer>;
}
export default LibraryDetailDrawer;
