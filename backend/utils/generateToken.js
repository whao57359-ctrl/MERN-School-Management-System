const jwt = require("jsonwebtoken");

const getId = (value) => {
  if (!value) return undefined;
  if (typeof value === "object" && value._id) return value._id.toString();
  return value.toString();
};

const generateToken = (user, role, workspaceContext = null) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  const payload = {
    id: getId(user._id),
    role: role || user.role,
    school: getId(user.school),
  };
  if (workspaceContext) {
    const accountId = getId(workspaceContext.account?.id);
    const workspaceId = getId(workspaceContext.workspace?.id);
    const membershipId = getId(workspaceContext.membership?.id);
    const teacherId = getId(workspaceContext.legacy?.teacherId);
    const schoolId = getId(workspaceContext.legacy?.schoolId);
    const membershipRole = String(workspaceContext.membership?.role || "");
    if (!accountId || !workspaceId || !membershipId || !teacherId || !schoolId
      || !["OWNER", "TEACHER"].includes(membershipRole)
      || teacherId !== payload.id
      || (payload.school && schoolId !== payload.school)) {
      throw new Error("Workspace token context is incomplete or conflicting");
    }
    Object.assign(payload, {
      sessionKind: "WORKSPACE_TEACHER",
      accountId,
      workspaceId,
      membershipId,
      workspaceRole: membershipRole,
      school: schoolId,
    });
  }
  return jwt.sign(
    payload,
    process.env.JWT_SECRET,
    { expiresIn: "24h" }
  );
};

module.exports = generateToken;
