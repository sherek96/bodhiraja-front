export const ACCESS = Object.freeze({ NONE: "none", VIEW: "view", OWN: "own", ASSIGNED: "assigned", FULL: "full" });

const permissions = {
  Dashboard: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "full", LIBRARIAN: "full", STUDENT: "full" },
  Users: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full" },
  Employees: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "view", LIBRARIAN: "view" },
  Students: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned", LIBRARIAN: "view", STUDENT: "own" },
  Guardians: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned", STUDENT: "own" },
  "Academic Years": { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "view", STUDENT: "view" },
  Classrooms: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned", STUDENT: "own" },
  "Classroom Subjects": { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full" },
  Subjects: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "view", STUDENT: "own" },
  Enrollments: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned", STUDENT: "own" },
  Attendance: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned", STUDENT: "own" },
  "Exam Marks": { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned", STUDENT: "own" },
  "Report Cards": { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned", STUDENT: "own" },
  Promotions: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full" },
  Finance: { ADMIN: "full", PRINCIPAL: "full" },
  Library: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "view", LIBRARIAN: "full", STUDENT: "own" },
  Events: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "view", LIBRARIAN: "view", STUDENT: "view" },
};

const roleKey = (role) => String(
  typeof role === "string" ? role : role?.authority || role?.name || "",
).replace(/^ROLE_/, "").toUpperCase();

export function getAccess(roles = [], module) {
  const modulePermissions = permissions[module] || {};
  const levels = roles.map((role) => modulePermissions[roleKey(role)] || ACCESS.NONE);
  if (levels.includes(ACCESS.FULL)) return ACCESS.FULL;
  if (levels.includes(ACCESS.ASSIGNED)) return ACCESS.ASSIGNED;
  if (levels.includes(ACCESS.OWN)) return ACCESS.OWN;
  if (levels.includes(ACCESS.VIEW)) return ACCESS.VIEW;
  return ACCESS.NONE;
}

export const canAccess = (roles, module) => getAccess(roles, module) !== ACCESS.NONE;
export const canManage = (roles, module) => getAccess(roles, module) === ACCESS.FULL;
export const modules = Object.keys(permissions);
