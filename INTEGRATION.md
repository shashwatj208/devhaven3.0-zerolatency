# Shared interface — do not change independently

`components/ImportPanel.js` exports a default React component with props `{ onImport, disabled }`. Person B replaces the temporary component in the initial main commit. Person A must not edit that file afterwards. `onImport(rows)` returns a Promise; await it and show errors. No separate backend process or server API is necessary for this prototype.

Each row has these exact fields:

```json
{
  "source_id": "demo:hackathon-26",
  "source": "demo",
  "source_email_id": "demo-1",
  "title": "Campus Hackathon",
  "category": "opportunity",
  "event_date": "2026-12-19",
  "registration_deadline": "2026-12-15",
  "due_date": null,
  "registration_text": "2026-12-15 11:59 PM IST",
  "due_text": null,
  "registration_url": "https://example.com/register",
  "details": "2-4",
  "received_at": "2026-12-09T03:00:00.000Z"
}
```

- `source`: demo or gmail; `category`: opportunity, academic or announcement.
- Date fields are YYYY-MM-DD or null. Do not invent dates. Times are retained as text; timeline is day-level, not a time-overlap detector.
- Use a stable `source_id` across revised messages (same explicit Event ID or Task ID). Without an ID, the Gmail message ID is used; arbitrary natural-language revisions are not reliably matched.
- `is_important` and `status` are separate preferences owned by A's storage layer. B must not include or overwrite them. Status values: new, interested, registered, participated, completed, ignored.
- Do not pass tokens, raw email bodies, attachments or private data to storage or Git. The demo fetches only invented messages labelled SYNQ-DEMO, although the Google permission itself is broader.
- Browser OAuth uses the public OAuth client ID only, held in `.env.local`; token kept in memory. Supabase uses a public publishable key plus row-level security. Never use service-role or secret keys in browser code.
- No paid services or age-ineligible accounts. Use sample/local mode when authorisation isn't available. No background reminders, actual registration, production account migration or Chrome extension in this build.
