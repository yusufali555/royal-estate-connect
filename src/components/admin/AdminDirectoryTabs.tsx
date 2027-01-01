"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Handshake,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import type { StaffRoleType } from "@/types/database";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { AlertBanner, EmptyState } from "@/components/ui/States";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";

export type DirectoryTabKey =
  | "members"
  | "brokers"
  | "owners"
  | "channel_partners"
  | "staff";

export interface StaffDirectoryRow {
  user_id: string;
  full_name: string;
  email: string;
  staff_role: StaffRoleType;
  primary_role: string;
  is_active: boolean;
  today_actions?: number;
  week_actions?: number;
  created_at: string;
}

const STAFF_ROLE_LABELS: Record<StaffRoleType, string> = {
  super_admin: "Super Admin (Full Access)",
  property_verification_staff: "Property Verification Staff",
  enquiry_manager: "Enquiry Manager",
  deal_manager: "Deal Manager",
  channel_partner_manager: "Channel Partner Manager",
  finance_manager: "Finance Manager",
  support_staff: "Support Staff",
};

export interface MemberDirectoryRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  state: string | null;
  verification_status: string;
  is_active: boolean;
  created_at: string;
  roles: { role: string; status: string }[];
}

export interface BrokerDirectoryRow {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  firm_name: string | null;
  rera_registration_no: string | null;
  operating_cities: string[];
  experience_years: number | null;
  verification_status: string;
  role_status: string;
  created_at: string;
}

export interface OwnerDirectoryRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  state: string | null;
  role: string;
  role_status: string;
  properties_count: number;
  created_at: string;
}

export interface ChannelPartnerDirectoryRow {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  agency_name: string;
  rera_registration_no: string | null;
  operating_cities: string[];
  verification_status: string;
  role_status: string;
  created_at: string;
}

export function AdminDirectoryTabs({
  initialTab = "members",
  currentUserId,
  isSuperAdmin = false,
  members,
  brokers,
  owners,
  channelPartners,
  staffMembers = [],
}: {
  initialTab?: DirectoryTabKey;
  currentUserId: string;
  isSuperAdmin?: boolean;
  members: MemberDirectoryRow[];
  brokers: BrokerDirectoryRow[];
  owners: OwnerDirectoryRow[];
  channelPartners: ChannelPartnerDirectoryRow[];
  staffMembers?: StaffDirectoryRow[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DirectoryTabKey>(initialTab);
  const [query, setQuery] = useState("");
  const [removingKey, setRemovingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Create Staff / Admin form state
  const [showCreateStaff, setShowCreateStaff] = useState(false);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffRole, setStaffRole] = useState<StaffRoleType>(
    "property_verification_staff"
  );
  const [creatingStaff, setCreatingStaff] = useState(false);
  const [togglingStaffId, setTogglingStaffId] = useState<string | null>(null);

  const q = query.trim().toLowerCase();

  async function handleRemove(
    userId: string,
    scope: "member" | "broker" | "owner" | "channel_partner",
    displayName: string
  ) {
    const confirmed = window.confirm(
      `Remove "${displayName}" from ${scope.replace("_", " ")}? This action is logged.`
    );
    if (!confirmed) return;

    const key = `${scope}:${userId}`;
    setError(null);
    setRemovingKey(key);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, scope }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to remove record.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error removing record.");
    } finally {
      setRemovingKey(null);
    }
  }

  const filteredMembers = useMemo(
    () =>
      members.filter(
        (m) =>
          !q ||
          m.full_name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          (m.phone || "").toLowerCase().includes(q) ||
          (m.city || "").toLowerCase().includes(q)
      ),
    [members, q]
  );

  const filteredBrokers = useMemo(
    () =>
      brokers.filter(
        (b) =>
          !q ||
          b.full_name.toLowerCase().includes(q) ||
          b.email.toLowerCase().includes(q) ||
          (b.firm_name || "").toLowerCase().includes(q) ||
          (b.rera_registration_no || "").toLowerCase().includes(q) ||
          b.operating_cities.join(" ").toLowerCase().includes(q)
      ),
    [brokers, q]
  );

  const filteredOwners = useMemo(
    () =>
      owners.filter(
        (o) =>
          !q ||
          o.full_name.toLowerCase().includes(q) ||
          o.email.toLowerCase().includes(q) ||
          (o.phone || "").toLowerCase().includes(q) ||
          (o.city || "").toLowerCase().includes(q)
      ),
    [owners, q]
  );

  const filteredChannelPartners = useMemo(
    () =>
      channelPartners.filter(
        (cp) =>
          !q ||
          cp.full_name.toLowerCase().includes(q) ||
          cp.email.toLowerCase().includes(q) ||
          cp.agency_name.toLowerCase().includes(q) ||
          (cp.rera_registration_no || "").toLowerCase().includes(q) ||
          cp.operating_cities.join(" ").toLowerCase().includes(q)
      ),
    [channelPartners, q]
  );

  const filteredStaff = useMemo(
    () =>
      staffMembers.filter(
        (s) =>
          !q ||
          s.full_name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.staff_role.toLowerCase().includes(q)
      ),
    [staffMembers, q]
  );

  async function handleCreateStaff(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setCreatingStaff(true);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: staffName,
          email: staffEmail,
          password: staffPassword,
          staffRole,
        }),
      });
      const data = (await res.json()) as { error?: string; email?: string };
      if (!res.ok) {
        setError(data.error || "Unable to create staff account.");
        return;
      }
      setSuccessMsg(
        `Dedicated internal staff account created for ${data.email}. They can now sign in at /admin/login.`
      );
      setStaffName("");
      setStaffEmail("");
      setStaffPassword("");
      setShowCreateStaff(false);
      router.refresh();
    } catch {
      setError("Network error while creating staff account.");
    } finally {
      setCreatingStaff(false);
    }
  }

  async function handleToggleStaff(
    userId: string,
    nextActive: boolean,
    displayName: string
  ) {
    const actionLabel = nextActive ? "Activate" : "Deactivate";
    if (
      !window.confirm(
        `${actionLabel} internal staff access for "${displayName}"?`
      )
    ) {
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setTogglingStaffId(userId);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, isActive: nextActive }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to update staff status.");
        return;
      }
      setSuccessMsg(
        `${displayName}'s Admin Command Centre access has been ${
          nextActive ? "activated" : "deactivated"
        }.`
      );
      router.refresh();
    } catch {
      setError("Network error while updating staff status.");
    } finally {
      setTogglingStaffId(null);
    }
  }

  async function handleRevokeAdmin(userId: string, displayName: string) {
    if (
      !window.confirm(
        `Remove Admin / Staff access from "${displayName}"? Their customer profile (if any) will remain active, and they will no longer be able to open /admin.`
      )
    ) {
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setTogglingStaffId(userId);
    try {
      const res = await fetch("/api/admin/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "revoke_admin" }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to remove admin access.");
        return;
      }
      setSuccessMsg(
        `Admin / Staff access removed from ${displayName}.`
      );
      router.refresh();
    } catch {
      setError("Network error while removing admin access.");
    } finally {
      setTogglingStaffId(null);
    }
  }

  const tabs: {
    key: DirectoryTabKey;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "members", label: "All Members", count: members.length, icon: Users },
    { key: "brokers", label: "Brokers", count: brokers.length, icon: Handshake },
    { key: "owners", label: "Property Owners", count: owners.length, icon: Building2 },
    {
      key: "channel_partners",
      label: "Channel Partners",
      count: channelPartners.length,
      icon: ShieldCheck,
    },
    {
      key: "staff",
      label: "Staff & Admins",
      count: staffMembers.length,
      icon: ShieldAlert,
    },
  ];

  return (
    <div className="space-y-5">
      {error && <AlertBanner variant="error">{error}</AlertBanner>}
      {successMsg && <AlertBanner variant="success">{successMsg}</AlertBanner>}

      {/* Tabs & Search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <tab.icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search name, email, phone, firm, RERA..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* TAB 1: ALL MEMBERS */}
      {activeTab === "members" &&
        (filteredMembers.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No members found"
            description="Registered members will appear here with full profile details."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Full Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Mobile</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMembers.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {m.full_name}
                  </TableCell>
                  <TableCell className="text-xs">{m.email}</TableCell>
                  <TableCell className="font-mono text-xs">{m.phone || "—"}</TableCell>
                  <TableCell className="text-xs">
                    {m.city || m.state
                      ? [m.city, m.state].filter(Boolean).join(", ")
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {m.roles.length === 0 ? (
                        <span className="text-xs text-slate-400">None</span>
                      ) : (
                        m.roles.map((r, i) => (
                          <Badge
                            key={i}
                            variant={
                              r.status === "approved"
                                ? "success"
                                : r.status === "pending"
                                  ? "warning"
                                  : "danger"
                            }
                          >
                            {r.role.replace("_", " ")} ({r.status})
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={m.is_active ? "navy" : "danger"}>
                      {m.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-500">
                    {new Date(m.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={m.id === currentUserId}
                      isLoading={removingKey === `member:${m.id}`}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => handleRemove(m.id, "member", m.full_name)}
                    >
                      Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ))}

      {/* TAB 2: BROKERS */}
      {activeTab === "brokers" &&
        (filteredBrokers.length === 0 ? (
          <EmptyState
            icon={<Handshake className="h-6 w-6" />}
            title="No brokers found"
            description="Registered brokers and their firm/RERA details will appear here."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Broker Name</TableHead>
                <TableHead>Firm Name</TableHead>
                <TableHead>Email &amp; Mobile</TableHead>
                <TableHead>RERA No.</TableHead>
                <TableHead>Operating Cities</TableHead>
                <TableHead>Exp.</TableHead>
                <TableHead>Verification</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBrokers.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {b.full_name}
                  </TableCell>
                  <TableCell className="text-xs font-medium text-slate-800">
                    {b.firm_name || "Independent"}
                  </TableCell>
                  <TableCell className="text-xs">
                    <div>{b.email}</div>
                    <div className="font-mono text-slate-500">{b.phone || "—"}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {b.rera_registration_no || "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {b.operating_cities.length > 0
                      ? b.operating_cities.join(", ")
                      : "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {b.experience_years !== null ? `${b.experience_years} yrs` : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        b.verification_status === "verified" ? "success" : "warning"
                      }
                    >
                      {b.verification_status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="danger"
                      isLoading={removingKey === `broker:${b.user_id}`}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => handleRemove(b.user_id, "broker", b.full_name)}
                    >
                      Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ))}

      {/* TAB 3: PROPERTY OWNERS */}
      {activeTab === "owners" &&
        (filteredOwners.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title="No property owners found"
            description="Registered property owners and sellers will appear here."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Owner Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Mobile</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Listings</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOwners.map((o) => (
                <TableRow key={`${o.id}-${o.role}`}>
                  <TableCell className="font-semibold text-slate-900">
                    {o.full_name}
                  </TableCell>
                  <TableCell className="text-xs">{o.email}</TableCell>
                  <TableCell className="font-mono text-xs">{o.phone || "—"}</TableCell>
                  <TableCell className="text-xs">
                    {o.city || o.state
                      ? [o.city, o.state].filter(Boolean).join(", ")
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="bronze">{o.role}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs font-semibold">
                    {o.properties_count}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-500">
                    {new Date(o.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={o.id === currentUserId}
                      isLoading={removingKey === `owner:${o.id}`}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => handleRemove(o.id, "owner", o.full_name)}
                    >
                      Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ))}

      {/* TAB 4: CHANNEL PARTNERS */}
      {activeTab === "channel_partners" &&
        (filteredChannelPartners.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-6 w-6" />}
            title="No channel partners found"
            description="Registered channel partners and their agency/RERA details will appear here."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Partner Name</TableHead>
                <TableHead>Agency Name</TableHead>
                <TableHead>Email &amp; Mobile</TableHead>
                <TableHead>RERA No.</TableHead>
                <TableHead>Operating Cities</TableHead>
                <TableHead>Verification</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredChannelPartners.map((cp) => (
                <TableRow key={cp.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {cp.full_name}
                  </TableCell>
                  <TableCell className="text-xs font-medium text-slate-800">
                    {cp.agency_name}
                  </TableCell>
                  <TableCell className="text-xs">
                    <div>{cp.email}</div>
                    <div className="font-mono text-slate-500">{cp.phone || "—"}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {cp.rera_registration_no || "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {cp.operating_cities.length > 0
                      ? cp.operating_cities.join(", ")
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        cp.verification_status === "verified" ? "success" : "warning"
                      }
                    >
                      {cp.verification_status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      size="sm"
                      variant="danger"
                      isLoading={removingKey === `channel_partner:${cp.user_id}`}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() =>
                        handleRemove(cp.user_id, "channel_partner", cp.full_name)
                      }
                    >
                      Remove
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ))}

      {/* Staff & Admins Tab */}
      {activeTab === "staff" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Dedicated Internal Staff &amp; Admin Accounts
              </p>
              <p className="text-xs text-slate-500">
                Separate from customer accounts — no customer phone required. Sign in exclusively at{" "}
                <span className="font-mono font-semibold text-slate-700">
                  /admin/login
                </span>
                .
              </p>
            </div>
            {isSuperAdmin && (
              <Button
                size="sm"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setShowCreateStaff((v) => !v)}
              >
                {showCreateStaff ? "Close Form" : "Create Staff / Admin Account"}
              </Button>
            )}
          </div>

          {showCreateStaff && isSuperAdmin && (
            <form
              onSubmit={handleCreateStaff}
              className="grid gap-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Staff Full Name
                </label>
                <input
                  type="text"
                  required
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="e.g. Rahul Patel"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Dedicated Staff Email
                </label>
                <input
                  type="email"
                  required
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  placeholder="e.g. rahul+staff@gmail.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Password (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  placeholder="Create strong password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Staff Role
                </label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as StaffRoleType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-900"
                >
                  {(Object.keys(STAFF_ROLE_LABELS) as StaffRoleType[]).map(
                    (roleKey) => (
                      <option key={roleKey} value={roleKey}>
                        {STAFF_ROLE_LABELS[roleKey]}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 sm:col-span-2 lg:col-span-4">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setShowCreateStaff(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" isLoading={creatingStaff}>
                  Create Internal Account
                </Button>
              </div>
            </form>
          )}

          {filteredStaff.length === 0 ? (
            <EmptyState
              icon={<ShieldAlert className="h-6 w-6" />}
              title="No internal staff accounts found"
              description="Create dedicated staff or admin accounts above so your team never shares customer accounts."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Staff Login Email</TableHead>
                  <TableHead>Assigned Role</TableHead>
                  <TableHead>Activity (24h / 7d)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStaff.map((s) => {
                  const isSelf = s.user_id === currentUserId;
                  return (
                    <TableRow key={`${s.user_id}:${s.staff_role}`}>
                      <TableCell className="font-semibold text-slate-900">
                        {s.full_name}
                        {isSelf && (
                          <span className="ml-2 text-[10px] font-medium text-slate-400">
                            (You)
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">{s.email}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            s.staff_role === "super_admin" ? "navy" : "neutral"
                          }
                        >
                          {STAFF_ROLE_LABELS[s.staff_role] || s.staff_role}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        <span className="font-semibold text-slate-900">
                          {s.today_actions ?? 0} today
                        </span>{" "}
                        <span className="text-slate-400">•</span>{" "}
                        <span className="text-slate-600">
                          {s.week_actions ?? 0} in 7d
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={s.is_active ? "success" : "danger"}>
                          {s.is_active ? "Active" : "Deactivated"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {isSuperAdmin && (
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              size="sm"
                              variant={s.is_active ? "danger" : "secondary"}
                              disabled={isSelf}
                              isLoading={togglingStaffId === s.user_id}
                              leftIcon={
                                s.is_active ? (
                                  <UserX className="h-3.5 w-3.5" />
                                ) : (
                                  <UserCheck className="h-3.5 w-3.5" />
                                )
                              }
                              onClick={() =>
                                handleToggleStaff(
                                  s.user_id,
                                  !s.is_active,
                                  s.full_name
                                )
                              }
                            >
                              {s.is_active ? "Deactivate" : "Activate"}
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={isSelf}
                              isLoading={togglingStaffId === s.user_id}
                              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                              onClick={() =>
                                handleRevokeAdmin(s.user_id, s.full_name)
                              }
                            >
                              Remove Admin
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      )}
    </div>
  );
}
