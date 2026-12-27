"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormFields";
import { AlertBanner, EmptyState } from "@/components/ui/States";

export interface InternalMessageItem {
  id: string;
  thread_type: string;
  thread_ref_id: string;
  body: string;
  is_flagged: boolean;
  created_at: string;
}

export function MessagesClient({ messages }: { messages: InternalMessageItem[] }) {
  const router = useRouter();
  const [threadType, setThreadType] = useState<"support" | "enquiry" | "deal">("support");
  const [threadRefId, setThreadRefId] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flaggedWarning, setFlaggedWarning] = useState(false);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFlaggedWarning(false);
    setLoading(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadType, threadRefId, messageBody }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to send message.");
      if (json.isFlagged) setFlaggedWarning(true);
      setMessageBody("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error sending message.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <Card>
          <CardHeader>
            <CardTitle>Send Internal Message</CardTitle>
            <CardDescription>
              Messages are monitored for direct phone/email/link exchange to protect privacy.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && <AlertBanner variant="error">{error}</AlertBanner>}
            {flaggedWarning && (
              <AlertBanner variant="warning">
                Your message was flagged for containing contact details or external links and
                routed for Admin review.
              </AlertBanner>
            )}

            <form onSubmit={handleSend} className="space-y-3.5">
              <Select
                label="Topic"
                value={threadType}
                onChange={(e) =>
                  setThreadType(e.target.value as "support" | "enquiry" | "deal")
                }
              >
                <option value="support">General / Support</option>
                <option value="enquiry">Enquiry Follow-up</option>
                <option value="deal">Partnership Deal</option>
              </Select>
              <Input
                label="Reference ID (e.g., ENQ-1001 or DEAL-1001)"
                required
                value={threadRefId}
                onChange={(e) => setThreadRefId(e.target.value)}
              />
              <Textarea
                label="Message"
                rows={3}
                required
                value={messageBody}
                onChange={(e) => setMessageBody(e.target.value)}
              />
              <Button type="submit" className="w-full" isLoading={loading}>
                Send Message
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3 lg:col-span-7">
        <h2 className="text-lg font-semibold text-slate-900">Message History</h2>
        {messages.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-6 w-6" />}
            title="No messages yet"
            description="Send an internal message to our support or operations desk."
          />
        ) : (
          messages.map((m) => (
            <Card key={m.id}>
              <CardContent className="space-y-1.5 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="bronze">{m.thread_type}</Badge>
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {m.thread_ref_id}
                    </span>
                    {m.is_flagged && (
                      <Badge variant="danger">
                        <AlertTriangle className="h-3 w-3" />
                        Contact Flagged
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(m.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-sm text-slate-700">{m.body}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
