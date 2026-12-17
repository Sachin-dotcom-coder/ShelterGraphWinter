export type Role = "COMMUNITY" | "COORDINATOR" | "RESPONDER";
export type RoleHome = "/community" | "/coordinator" | "/responder";

export function roleHome(role: Role | undefined): RoleHome | undefined {
  switch (role) {
    case "COMMUNITY":
      return "/community";
    case "COORDINATOR":
      return "/coordinator";
    case "RESPONDER":
      return "/responder";
    default:
      return undefined;
  }
}
