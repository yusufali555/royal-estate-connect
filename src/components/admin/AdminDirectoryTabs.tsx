"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Handshake,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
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

export type DirectoryTabKey = "members" | "brokers" | "owners" | "channel_partners";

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
  members,
  brokers,
  owners,
  channelPartners,
}: {
  initialTab?: DirectoryTabKey;
  currentUserId: string;
  members: MemberDirectoryRow[];
  brokers: BrokerDirectoryRow[];
  owners: OwnerDirectoryRow[];
  channelPartners: ChannelPartnerDirectoryRow[];
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<DirectoryTabKey>(initialTab);
  const [query, setQuery] = useState("");
  const [removingKey, setRemovingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
  ];

  return (
    <div className="space-y-5">
      {error && <AlertBanner variant="error">{error}</AlertBanner>}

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
    </div>
  );
}
