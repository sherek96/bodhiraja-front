const BASE_URL = "http://localhost:8080/api";
const SERVER_URL = "http://localhost:8080";

export const getAssetUrl = (path) => {
  if (!path) return "";
  return path.startsWith("http") ? path : `${SERVER_URL}${path}`;
};

// Helper utility to safely fetch the active token passport from browser memory
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

// 1. The Universal Core Request Handler (Security-Aware Upgrade)
async function client(endpoint, { body, ...customConfig } = {}) {
  const headers = { 
    "Content-Type": "application/json",
    ...getAuthHeader() // Automatically extracts and appends the JWT bearer passport 
  };
  
  const config = {
    method: body ? "POST" : "GET",
    ...customConfig,
    headers: {
      ...headers,
      ...customConfig.headers, // Allows specific endpoints to override headers if needed
    },
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, config);

    if (response.status === 401) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth:expired'));
    }
    
    // Handle structural delete strings or empty responses gracefully
    if (response.status === 204 || response.headers.get("content-length") === "0") {
      return null;
    }

    // Read the incoming payload down the wire as a neutral text block first
    const rawText = await response.text();
    let data;

    try {
      // If the response contains text, attempt to decode it as a standard JSON object
      data = rawText ? JSON.parse(rawText) : null;
    } catch {
      // Parser fallback: If JSON parsing fails, treat the response as a raw string message
      data = rawText;
    }
    
    if (response.ok) {
      return data;
    }
    
    // Extract a clear string message from complex backend error objects if necessary
    const normalizedError = data && typeof data === "object" 
      ? (data.message || data.error || JSON.stringify(data)) 
      : data;

    // Reject with the server's processed custom error string
    throw new Error(normalizedError || `Server responded with status: ${response.status}`);
  } catch (error) {
    // Pass down the clear text message so the form catch block can read it directly
    return Promise.reject(error.message || error);
  }
}

async function uploadProfilePicture(resource, id, file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch(`${BASE_URL}/${resource}/${id}/profile-picture`, {
    method: "POST",
    headers: getAuthHeader(),
    body: formData,
  });
  if (response.status === 401) {
    localStorage.removeItem('token');
    window.dispatchEvent(new Event('auth:expired'));
  }
  const responseText = await response.text();
  if (!response.ok) throw new Error(responseText || "Profile picture upload failed");
  return responseText ? JSON.parse(responseText) : null;
}

// 2. Organized Domain Services

export const AuthService = {
  login: (credentials) => client("/auth/login", { body: credentials, method: "POST" })
};

export const EmployeeService = {
  getAll: () => client("/employees"),
  getById: (id) => client(`/employees/${id}`),
  create: (data) => client("/employees", { body: data, method: "POST" }),
  update: (id, data) => client(`/employees/${id}`, { body: data, method: "PUT" }),
  delete: (id) => client(`/employees/${id}`, { method: "DELETE" }),
  uploadProfilePicture: (id, file) => uploadProfilePicture("employees", id, file),
  
  // Dynamic Option Hydration Endpoints
  getTitles: () => client("/enums/titles"),
  getDesignations: () => client("/designations"),
  getTeacherGrades: () => client("/enums/teacher-grades"),
  getStatuses: () => client("/enums/employee-statuses"),
};

export const StudentService = {
  getAll: () => client("/students/report"),
  getPage: (params = {}) => client(`/students?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null)).toString()}`),
  getReport: (params = {}) => client(`/students/report?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null)).toString()}`),
  getById: (id) => client(`/students/${id}`),
  create: (data) => client("/students", { body: data, method: "POST" }),
  update: (id, data) => client(`/students/${id}`, { body: data, method: "PUT" }),
  delete: (id) => client(`/students/${id}`, { method: "DELETE" }),
  uploadProfilePicture: (id, file) => uploadProfilePicture("students", id, file),
  getStatuses: () => client("/enums/student-statuses"),
  getStudentTypes: () => client("/enums/student-types"),
  getGuardianRelationships: () => client("/enums/guardian-relationships"),
};

export const StudentAdmissionService = {
  getContext: () => client("/student-admissions/context"),
  admit: (data) => client("/student-admissions", { body: data, method: "POST" }),
};

export const GuardianService = {
  getAll: () => client("/guardians/report"),
  getPage: (params = {}) => client(`/guardians?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null)).toString()}`),
  getReport: (params = {}) => client(`/guardians/report?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null)).toString()}`),
  getById: (id) => client(`/guardians/${id}`),
  getLinkedStudents: (id) => client(`/guardians/${id}/students`),
  getRelationshipSummary: () => client("/guardians/relationship-summary"),
  create: (data) => client("/guardians", { body: data, method: "POST" }),
  update: (id, data) => client(`/guardians/${id}`, { body: data, method: "PUT" }),
  delete: (id) => client(`/guardians/${id}`, { method: "DELETE" }),
  deactivate: (id, data = {}) => client(`/guardians/${id}/deactivate`, { body: data, method: "POST" }),
  uploadProfilePicture: (id, file) => uploadProfilePicture("guardians", id, file),
  getStatuses: () => client("/enums/guardian-statuses"),
  getGenders: () => client("/enums/genders"),
  getTitles: () => client("/enums/titles"),
};

export const UserService = {
  getProfile: () => client("/users/me"),
  getPage: (params = {}) => client(`/users?${new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null)).toString()}`),
  getById: (id) => client(`/users/${id}`),
  create: (data) => client("/users", { body: data, method: "POST" }),
  update: (id, data) => client(`/users/${id}`, { body: data, method: "PUT" }),
  resetCredentials: (id) => client(`/users/${id}/reset-credentials`, { method: "PUT" }),
  delete: (id) => client(`/users/${id}`, { method: "DELETE" }),
  getRoles: () => client("/users/roles"),
  getUnlinkedEmployees : () => client("/users/unlinked-employees"),
  getUnlinkedStudents : () => client("/users/unlinked-students")
};

export const AcademicYearService = {
  getAll: () => client("/academic-years"),
  getSummaries: () => client("/academic-years/summaries"),
  getSummary: (id) => client(`/academic-years/${id}/summary`),
  create: (data) => client("/academic-years", {body: data, method: "POST"}),
  update: (data) => client("/academic-years", {body: data, method: "POST"}),
  getByActive: ()=> client("/academic-years/active"),
  activate: (id) => client(`/academic-years/${id}/activate`, { method: "POST" }),
  close: (id, force = false) => client(`/academic-years/${id}/close?force=${force}`, { method: "POST" }),
  archive: (id) => client(`/academic-years/${id}/archive`, { method: "POST" })
}

export const SubjectService = {
  getAll: () => client("/subjects"),
  create: (data) => client("/subjects", {body: data, method: "POST"}),
  getById: (id) => client(`/subjects/${id}`),
  delete: (id) => client(`/subjects/${id}`, { method: "DELETE" }),
}

export const ClassroomService = {
  getAll: () => client("/classrooms"),
  getClassTeacherAssignments: () => client("/classrooms/assigned/class-teacher"),
  getSubjectTeacherAssignments: () => client("/classrooms/assigned/subject-teacher"),
  create: (data) => client("/classrooms", {body: data, method: "POST"}),
  getById: (id) => client(`/classrooms/${id}`),
  getRoster: (id) => client(`/classrooms/${id}/roster`),
  getByYear: (id) => client(`/classrooms/year/${id}`),
  delete: (id) => client(`/classrooms/${id}`, { method: "DELETE" }),
}

export const ClassroomSubjectService = {
  getAll: () => client("/classroom-subjects"),
  create: (data) => client("/classroom-subjects", { body: data, method: "POST" }),
  getByClassroom: (id) => client(`/classroom-subjects/classroom/${id}`),
  delete: (id) => client(`/classroom-subjects/${id}`, { method: "DELETE" }),
}

export const EnrollmentService = {
  getAll: () => client("/enrollments"),
  create: (data) => client("/enrollments", { body: data, method: "POST" }),
  getByClassroom: (id) => client(`/enrollments/classroom/${id}`),
  delete: (id) => client(`/enrollments/${id}`, { method: "DELETE" }),
}

export const PromotionService = {
  getPendingCount: () => client("/promotions/pending/count"),
  promoteBatch: (data) => client("/promotions/batch", { body: data, method: "POST" }),
  getStudentHistory: (studentId) => client(`/promotions/student/${studentId}`),
  getClassroomHistory: (classroomId) => client(`/promotions/classroom/${classroomId}`),
}

export const AttendanceService = {
  getDashboardSummary: (from, to) =>
    client(`/attendances/dashboard?from=${from}&to=${to}`),
  getByClassroomAndDate: (classroomId, date) =>
    client(`/attendances/classroom/${classroomId}?date=${date}`),
  saveSheet: (classroomId, records, confirmHistoricalEdit = false) =>
    client(`/attendances?classroomId=${classroomId}&confirmHistoricalEdit=${confirmHistoricalEdit}`, {
      body: records,
      method: "POST",
    }),
  getByStudent: (studentId) => client(`/attendances/student/${studentId}`),
}

export const ExamMarkService = {
  getGrid: (classroomId, subjectId, termNumber) =>
    client(`/exam-marks/grid?classroomId=${classroomId}&subjectId=${subjectId}&termNumber=${termNumber}`),
  saveSheet: (records) => client("/exam-marks", { body: records, method: "POST" }),
  getByStudent: (studentId) => client(`/exam-marks/student/${studentId}`),
}

export const ReportCardService = {
  getByEnrollmentAndTerm: (enrollmentId, termNumber) =>
    client(`/report-cards/enrollment/${enrollmentId}/term/${termNumber}`),
}

export const EventService = {
  getAll: () => client("/events"),
  create: (data) => client("/events", { body: data, method: "POST" }),
  getCategories: () => client("/event-categories"),
  createCategory: (data) => client("/event-categories", { body: data, method: "POST" }),
}

export const FinanceService = {
  getPools: () => client("/funding-pools"),
  createPool: (data) => client("/funding-pools", { body: data, method: "POST" }),
  getIncomes: () => client("/incomes"),
  createIncome: (data) => client("/incomes", { body: data, method: "POST" }),
  getExpenses: () => client("/expenses"),
  createExpense: (data) => client("/expenses", { body: data, method: "POST" }),
  getIncomeCategories: () => client("/income-categories"),
  createIncomeCategory: (data) => client("/income-categories", { body: data, method: "POST" }),
  getExpenseCategories: () => client("/expense-categories"),
  createExpenseCategory: (data) => client("/expense-categories", { body: data, method: "POST" }),
}

export const LibraryService = {
  getCategories: () => client("/book-categories"),
  createCategory: (data) => client("/book-categories", { body: data, method: "POST" }),
  getBooks: () => client("/books"),
  createBook: (data) => client("/books", { body: data, method: "POST" }),
  updateBook: (id, data) => client(`/books/${id}`, { body: data, method: "PUT" }),
  deleteBook: (id) => client(`/books/${id}`, { method: "DELETE" }),
  getMembers: () => client("/library-members"),
  createMember: (data) => client("/library-members", { body: data, method: "POST" }),
  updateMember: (id, data) => client(`/library-members/${id}`, { body: data, method: "PUT" }),
  getLendings: () => client("/book-lendings"),
  issue: (data) => client("/book-lendings", { body: data, method: "POST" }),
  returnBook: (id, data) => client(`/book-lendings/${id}/return`, { body: data, method: "POST" }),
}
