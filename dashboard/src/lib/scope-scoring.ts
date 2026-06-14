export interface ScopeScoreEntry {
  scope: string;
  label: string;
  points: number;
  classification: "restricted" | "sensitive" | "read" | "identity" | "other";
  reason: string;
}

function matches(scope: string, pattern: string, excludes: string[] = []): boolean {
  const s = scope.toLowerCase();
  const p = pattern.replace(/%/g, "").toLowerCase();
  if (!s.includes(p)) return false;
  return !excludes.some((ex) => s.includes(ex.replace(/%/g, "").toLowerCase()));
}

export function scoreScope(scope: string): ScopeScoreEntry {
  const s = scope.toLowerCase();

  if (matches(s, "mail.google.com")) {
    return { scope, label: "Gmail Full Access", points: 10, classification: "restricted", reason: "Read, send, delete all email" };
  }
  if (matches(s, "admin.directory.user", ["readonly"])) {
    return { scope, label: "Admin: Manage Users", points: 10, classification: "restricted", reason: "Create, modify, delete domain users" };
  }
  if (matches(s, "admin.directory.group", ["readonly"])) {
    return { scope, label: "Admin: Manage Groups", points: 10, classification: "restricted", reason: "Manage group provisioning" };
  }
  if (matches(s, "admin")) {
    return { scope, label: "Admin SDK", points: 10, classification: "restricted", reason: "Broad directory admin capabilities" };
  }
  if (matches(s, "auth/drive", ["readonly", "file", "appdata"])) {
    return { scope, label: "Google Drive Full", points: 10, classification: "restricted", reason: "Full Drive read/write/delete" };
  }
  if (matches(s, "gmail.modify") || matches(s, "gmail.compose")) {
    return { scope, label: "Gmail Modify", points: 7, classification: "sensitive", reason: "Modify or compose email" };
  }
  if (matches(s, "calendar", ["readonly"])) {
    return { scope, label: "Calendar Write", points: 7, classification: "sensitive", reason: "Create and modify calendar events" };
  }
  if (matches(s, "contacts", ["readonly"])) {
    return { scope, label: "Contacts Write", points: 7, classification: "sensitive", reason: "Modify contact data" };
  }
  if (matches(s, "drive.file")) {
    return { scope, label: "Drive Per-File", points: 7, classification: "sensitive", reason: "Access files opened by the app" };
  }
  if (matches(s, "gmail.readonly") || matches(s, "mail.readonly")) {
    return { scope, label: "Gmail Read-Only", points: 4, classification: "read", reason: "Read email metadata and content" };
  }
  if (matches(s, "drive.readonly")) {
    return { scope, label: "Drive Read-Only", points: 4, classification: "read", reason: "Read all Drive files" };
  }
  if (matches(s, "calendar.readonly")) {
    return { scope, label: "Calendar Read-Only", points: 4, classification: "read", reason: "Read calendar events" };
  }
  if (matches(s, "spreadsheets")) {
    return { scope, label: "Sheets Access", points: 4, classification: "read", reason: "Read or write spreadsheets" };
  }
  if (matches(s, "contacts.readonly")) {
    return { scope, label: "Contacts Read-Only", points: 4, classification: "read", reason: "Read contact data" };
  }

  if (s.includes("openid") || s.includes("profile") || s === "email") {
    return { scope, label: "Basic Identity", points: 1, classification: "identity", reason: "Sign-in only — name and email" };
  }

  return { scope, label: "Other Permission", points: 1, classification: "other", reason: "Low-risk or unclassified scope" };
}

export function scoreScopes(scopes: string[]): { entries: ScopeScoreEntry[]; total: number } {
  const entries = scopes.map(scoreScope);
  const total = entries.reduce((sum, e) => sum + e.points, 0);
  return { entries, total };
}
