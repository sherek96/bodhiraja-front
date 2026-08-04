import { getStudentDisplayName } from "../../utils/studentNames";

export const memberName = (member) =>
  member?.student ? getStudentDisplayName(member.student, "Unknown member") : member?.employee?.fullName || "Unknown member";

export const compareRows = (left, right, key, direction = "asc") => {
  const read = (row) => key.split(".").reduce((value, part) => value?.[part], row);
  const a = read(left) ?? "";
  const b = read(right) ?? "";
  const result = typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
  return direction === "asc" ? result : -result;
};

export const pageRows = (rows, page, rowsPerPage) =>
  rows.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

export const fineFor = (lending, returnDate) => {
  if (!lending?.dueDate || !returnDate) return 0;
  const due = new Date(`${lending.dueDate}T00:00:00`);
  const returned = new Date(`${returnDate}T00:00:00`);
  const lateDays = Math.max(0, Math.floor((returned - due) / 86400000));
  return lateDays * 10;
};
