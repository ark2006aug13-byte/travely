export function isAdminRole(role?: string | null): boolean {
  const r = (role || "").toUpperCase()
  return r === "ADMIN" || r === "SUPER_ADMIN"
}

export function isProviderRole(role?: string | null): boolean {
  return (role || "").toUpperCase() === "PROVIDER"
}
