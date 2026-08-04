export const getStudentDisplayName = (student, fallback = "Unnamed Student") => {
  if (!student) return fallback;
  if (student.studentType === "MONK") {
    return student.ordinationName?.trim() || "Ordination name not provided";
  }
  return student.fullName?.trim() || fallback;
};
