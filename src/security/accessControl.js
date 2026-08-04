export const ACCESS = Object.freeze({ NONE: "none", VIEW: "view", OWN: "own", ASSIGNED: "assigned", FULL: "full" });

const permissions = {
  Dashboard: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "full", LIBRARIAN: "full", STUDENT: "full" },
  Users: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full" },
  Employees: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "view", LIBRARIAN: "view" },
  Students: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned", LIBRARIAN: "view" },
  Guardians: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full" },
  "Academic Years": { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full" },
  Classrooms: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned" },
  "Classroom Subjects": { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full" },
  Subjects: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "view" },
  Enrollments: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full" },
  Attendance: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned" },
  "Exam Marks": { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned" },
  "Report Cards": { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "assigned", STUDENT: "own" },
  Promotions: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full" },
  Finance: { ADMIN: "full", PRINCIPAL: "full" },
  Library: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "view", LIBRARIAN: "full", STUDENT: "view" },
  Events: { ADMIN: "full", PRINCIPAL: "full", VICEPRINCIPAL: "full", TEACHER: "view", LIBRARIAN: "view", STUDENT: "view" },
};

export const roleKey = (role) => String(
  typeof role === "string" ? role : role?.authority || role?.name || "",
).replace(/^ROLE_/, "").toUpperCase();

export const getRoleNames = (roles = []) => roles.map(roleKey).filter(Boolean);
export const hasRole = (roles, role) => getRoleNames(roles).includes(roleKey(role));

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
