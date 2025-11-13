import React, { useMemo, useState } from "react";
import "./EmailTrackingDashboard.css";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "queued", label: "Queued" },
  { value: "sent", label: "Sent (provider accepted)" },
  { value: "delivered", label: "Delivered" },
  { value: "opened", label: "Opened" },
  { value: "bounced", label: "Bounced" },
  { value: "spam", label: "Marked as spam" },
  { value: "error", label: "Error" },
];

// Mock data – replace with real API data later
const MOCK_EMAILS = [
  {
    id: "em_001",
    to: "alice@example.com",
    subject: "Welcome to our platform 🎉",
    status: "delivered",
    provider: "SendGrid",
    providerMessageId: "sg_abc123",
    sentAt: "2025-11-12T13:45:00Z",
    lastEventAt: "2025-11-12T13:46:30Z",
    events: [
      { type: "sent", at: "2025-11-12T13:45:02Z", meta: "Accepted by provider" },
      { type: "delivered", at: "2025-11-12T13:46:30Z", meta: "Delivered to remote server" },
    ],
  },
  {
    id: "em_002",
    to: "bob@example.com",
    subject: "Your invoice for October",
    status: "bounced",
    provider: "Postmark",
    providerMessageId: "pm_def456",
    sentAt: "2025-11-12T12:00:00Z",
    lastEventAt: "2025-11-12T12:00:14Z",
    bounceReason: "Mailbox does not exist",
    events: [
      { type: "sent", at: "2025-11-12T12:00:01Z", meta: "Accepted by provider" },
      { type: "bounced", at: "2025-11-12T12:00:14Z", meta: "550 5.1.1 mailbox not found" },
    ],
  },
  {
    id: "em_003",
    to: "carol@example.com",
    subject: "Reset your password",
    status: "sent", // sent but final inbox status unknown
    provider: "SES",
    providerMessageId: "ses_ghi789",
    sentAt: "2025-11-12T11:30:00Z",
    lastEventAt: "2025-11-12T11:30:02Z",
    events: [
      { type: "sent", at: "2025-11-12T11:30:02Z", meta: "Accepted by provider, awaiting delivery events" },
    ],
  },
  {
    id: "em_004",
    to: "david@example.com",
    subject: "We couldn't process your payment",
    status: "error",
    provider: "SendGrid",
    providerMessageId: null,
    sentAt: "2025-11-12T10:15:00Z",
    lastEventAt: "2025-11-12T10:15:00Z",
    internalError: "Timeout while calling provider API",
    events: [
      { type: "error", at: "2025-11-12T10:15:00Z", meta: "Timeout while calling provider API" },
    ],
  },
  {
    id: "em_005",
    to: "eve@example.com",
    subject: "Weekly summary",
    status: "opened",
    provider: "Postmark",
    providerMessageId: "pm_xyz123",
    sentAt: "2025-11-11T08:10:00Z",
    lastEventAt: "2025-11-11T08:30:10Z",
    events: [
      { type: "sent", at: "2025-11-11T08:10:01Z", meta: "Accepted by provider" },
      { type: "delivered", at: "2025-11-11T08:10:15Z", meta: "Delivered to remote server" },
      { type: "opened", at: "2025-11-11T08:30:10Z", meta: "Open tracked via pixel" },
    ],
  },
];

function formatDateTime(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString();
}

function StatusBadge({ status }) {
  const normalized = (status || "").toLowerCase();
  return (
    <span className={`status-badge status-${normalized || "unknown"}`}>
      {normalized === "sent" && "Sent"}
      {normalized === "queued" && "Queued"}
      {normalized === "delivered" && "Delivered"}
      {normalized === "opened" && "Opened"}
      {normalized === "bounced" && "Bounced"}
      {normalized === "spam" && "Spam"}
      {normalized === "error" && "Error"}
      {!normalized && "Unknown"}
    </span>
  );
}

function EventTimeline({ events }) {
  if (!events || events.length === 0) {
    return <p className="empty-text">No events recorded for this email yet.</p>;
  }

  const sortedEvents = [...events].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()
  );

  return (
    <ol className="timeline">
      {sortedEvents.map((event, index) => (
        <li key={`${event.type}-${event.at}-${index}`} className="timeline-item">
          <div className="timeline-dot" />
          <div className="timeline-content">
            <div className="timeline-header">
              <span className="timeline-type">{event.type.toUpperCase()}</span>
              <span className="timeline-time">{formatDateTime(event.at)}</span>
            </div>
            {event.meta && <p className="timeline-meta">{event.meta}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function EmailDetailsPanel({ email, onClose }) {
  if (!email) return null;

  const {
    id,
    to,
    subject,
    status,
    provider,
    providerMessageId,
    sentAt,
    lastEventAt,
    bounceReason,
    internalError,
  } = email;

  return (
    <div className="details-panel-backdrop" onClick={onClose}>
      <aside
        className="details-panel"
        onClick={(e) => e.stopPropagation()}
        aria-label="Email details"
      >
        <header className="details-header">
          <div>
            <h2 className="details-title">{subject || "(No subject)"}</h2>
            <p className="details-subtitle">
              To: <span className="mono">{to}</span>
            </p>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close details">
            ×
          </button>
        </header>

        <div className="details-section">
          <h3>Overview</h3>
          <div className="details-grid">
            <div>
              <span className="label">Email ID</span>
              <span className="value mono">{id}</span>
            </div>
            <div>
              <span className="label">Status</span>
              <span className="value">
                <StatusBadge status={status} />
              </span>
            </div>
            <div>
              <span className="label">Provider</span>
              <span className="value">{provider || "-"}</span>
            </div>
            <div>
              <span className="label">Provider message ID</span>
              <span className="value mono">
                {providerMessageId || "Not sent to provider"}
              </span>
            </div>
            <div>
              <span className="label">Sent at</span>
              <span className="value">{formatDateTime(sentAt)}</span>
            </div>
            <div>
              <span className="label">Last event</span>
              <span className="value">{formatDateTime(lastEventAt)}</span>
            </div>
          </div>
        </div>

        {(bounceReason || internalError) && (
          <div className="details-section">
            <h3>Failure details</h3>
            {bounceReason && (
              <p className="failure-text">
                <strong>Bounce reason:</strong> {bounceReason}
              </p>
            )}
            {internalError && (
              <p className="failure-text">
                <strong>Internal error:</strong> {internalError}
              </p>
            )}
          </div>
        )}

        <div className="details-section">
          <h3>Delivery timeline</h3>
          <EventTimeline events={email.events} />
        </div>
      </aside>
    </div>
  );
}

export default function EmailTrackingDashboard() {
  const [emails] = useState(MOCK_EMAILS);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEmail, setSelectedEmail] = useState(null);

  const filteredEmails = useMemo(() => {
    return emails.filter((email) => {
      const matchesStatus =
        statusFilter === "all" || email.status.toLowerCase() === statusFilter;

      const normalizedSearch = searchTerm.trim().toLowerCase();
      if (!normalizedSearch) return matchesStatus;

      const haystack = `${email.to} ${email.subject} ${email.id} ${
        email.provider || ""
      }`.toLowerCase();

      return matchesStatus && haystack.includes(normalizedSearch);
    });
  }, [emails, statusFilter, searchTerm]);

  const total = emails.length;
  const delivered = emails.filter((e) => e.status === "delivered").length;
  const bounced = emails.filter((e) => e.status === "bounced").length;
  const errors = emails.filter((e) => e.status === "error").length;
  const sentButUnknown = emails.filter((e) => e.status === "sent").length;

  return (
    <div className="email-dashboard">
      <header className="email-dashboard-header">
        <div>
          <h1>Email Delivery Monitor</h1>
          <p className="subtitle">
            Track which emails were sent successfully, bounced, or failed before
            reaching the inbox.
          </p>
        </div>
      </header>

      <section className="cards-row">
        <div className="stat-card">
          <p className="stat-label">Total emails</p>
          <p className="stat-value">{total}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Delivered</p>
          <p className="stat-value">{delivered}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Sent – inbox unknown</p>
          <p className="stat-value">{sentButUnknown}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Bounced</p>
          <p className="stat-value">{bounced}</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Errors</p>
          <p className="stat-value">{errors}</p>
        </div>
      </section>

      <section className="table-section">
        <div className="table-toolbar">
          <div className="toolbar-left">
            <label className="field">
              <span className="field-label">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="toolbar-right">
            <label className="field field-grow">
              <span className="field-label">Search</span>
              <input
                type="text"
                placeholder="Search by recipient, subject, ID, provider…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="email-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>To</th>
                <th>Subject</th>
                <th>Provider</th>
                <th>Sent at</th>
                <th>Last event</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmails.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-row">
                    No emails match the current filters.
                  </td>
                </tr>
              )}
              {filteredEmails.map((email) => (
                <tr
                  key={email.id}
                  className="clickable-row"
                  onClick={() => setSelectedEmail(email)}
                >
                  <td>
                    <StatusBadge status={email.status} />
                  </td>
                  <td className="mono">{email.to}</td>
                  <td>{email.subject || "(No subject)"}</td>
                  <td>{email.provider || "-"}</td>
                  <td>{formatDateTime(email.sentAt)}</td>
                  <td>{formatDateTime(email.lastEventAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <EmailDetailsPanel
        email={selectedEmail}
        onClose={() => setSelectedEmail(null)}
      />
    </div>
  );
}
