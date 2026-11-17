# n8n-nodes-close — Close CRM Integration for n8n

[![npm version](https://img.shields.io/npm/v/@crm-kraft/n8n-nodes-close.svg)](https://www.npmjs.com/package/@crm-kraft/n8n-nodes-close)
[![npm downloads](https://img.shields.io/npm/dm/@crm-kraft/n8n-nodes-close.svg)](https://www.npmjs.com/package/@crm-kraft/n8n-nodes-close)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Maintained by CRM Kraft](https://img.shields.io/badge/Maintained%20by-CRM%20Kraft-blue)](https://crm-kraft.com)

A full-featured, actively maintained **Close CRM** community node for [n8n](https://n8n.io). Supports 90+ operations across 19 resources. Built and maintained by [CRM Kraft LLC](https://crm-kraft.com) — a specialist Close CRM and sales-automation consultancy and official Close partner, with 5+ years of experience and 150+ Close CRM implementations.

---

## Features

- **Full Action Node** — Create, read, update, and delete all major Close CRM resources directly from your n8n workflows
- **Comprehensive Trigger Node** — React to any Close CRM event in real time via webhooks, covering every trigger that Zapier supports and more
- **Published Custom Activity Trigger** — A trigger that fires precisely when a custom activity is published, using Close's server-side filtering for reliability
- **Actively maintained** — Kept up to date with every Close CRM API change by a dedicated engineering team

---

## Installation

In your n8n instance, go to **Settings → Community Nodes → Install** and enter:

```
@crm-kraft/n8n-nodes-close
```

Or install via npm:

```bash
npm install @crm-kraft/n8n-nodes-close
```

---

## Credentials

This node uses **Close CRM API Key** authentication.

1. In Close CRM, go to **Settings → API Keys** and create a new API key
2. In n8n, create a new **Close API** credential and paste your API key

---

## Nodes

### Close CRM (Action Node)

Perform operations on all major Close CRM resources.

| Resource | Operations |
|---|---|
| **Lead** | Create, Get, Get All, Update, Delete, Search, Merge |
| **Contact** | Create, Get, Get All, Update, Delete |
| **Opportunity** | Create, Create or Update, Get, Get All, Update, Delete |
| **Task** | Create, Get, Get All, Update, Delete |
| **Note** | Create, Get, Get All, Update, Delete |
| **Call** | Create, Get, Get All, Update, Delete |
| **Email** | Create, Get, Get All, Update, Delete |
| **SMS** | Create, Get, Get All, Update, Delete |
| **Pipeline** | Create, Get, Get All, Update, Delete |
| **Lead Status** | Create, Get, Get All, Update, Delete |
| **Opportunity Status** | Create, Get, Get All, Update, Delete |
| **Custom Field** | Create, Get, Get Many, Update, Delete, Add Dropdown Option, Associate Shared Field |
| **Smart View** | Create, Get, Get Many, Update, Delete, Get Leads |
| **Email Template** | Create, Get, Get Many, Update, Delete |
| **Integration Link** | Create, Get, Get Many, Update, Delete |
| **Custom Activity** | Create, Get, Get All, Update, Delete |
| **Custom Activity Type** | Create, Get, Get All, Update, Delete |
| **Comment** | Create, Get All, Delete |
| **User** | Get, Get All, Get Me |

---

### Close CRM Trigger (Webhook Node)

Starts a workflow automatically when a selected event occurs in Close CRM. The node automatically registers and deregisters the webhook subscription in Close CRM when the workflow is activated or deactivated.

#### Available Trigger Events

| Category | Events |
|---|---|
| **Lead** | Created, Updated, Deleted, Merged |
| **Contact** | Created, Updated, Deleted |
| **Opportunity** | Created, Updated, Deleted |
| **Task** | Created, Updated, Deleted, Completed |
| **Note** | Created, Updated, Deleted |
| **Call** | Created, Updated, Deleted, Completed |
| **Email** | Created, Updated, Deleted, Sent |
| **SMS** | Created, Updated, Deleted, Sent |
| **Meeting** | Created, Updated, Deleted, Scheduled, Started, Completed, Canceled |
| **Custom Activity** | Updated, Deleted |
| **On Custom Activity Published** ⭐ | Fires when a custom activity is published (created as published or status changed to published) |
| **Lead Status Changed** | — |
| **Opportunity Status Changed** | — |
| **Form Submission Created** | — |
| **Workflow Subscription** | Created, Updated, Deleted |
| **Email Unsubscribed / Resubscribed** | — |

#### On Custom Activity Published ⭐

This trigger uses Close CRM's server-side `extra_filter` to fire **only** when a custom activity is genuinely published — either created directly as published, or when a draft activity's status changes to published. It requires you to select a specific **Custom Activity Type** and registers two webhook events in a single subscription:

- `updated` with filter: `status == published AND changed_fields contains "status"`
- `created` with filter: `status == published`

This matches the behaviour of Zapier's "Published Custom Activity" trigger and detects publishing events precisely.

---

## Example Use Cases

- **Lead Created → Enrich & Notify** — When a new lead is created in Close, enrich it with data from Clearbit and send a Slack notification to the sales team
- **Opportunity Won → Onboarding** — When an opportunity status changes to "Won", automatically create an onboarding task, send a welcome email, and add the contact to a Mailchimp list
- **Published Custom Activity → CRM Update** — When a sales rep publishes a custom activity (e.g. a demo feedback form), automatically update the lead score and trigger a follow-up sequence
- **Task Completed → Invoice** — When a task is marked complete, create an invoice in your billing system

---

## About CRM Kraft

[CRM Kraft LLC](https://crm-kraft.com) is a specialist Close CRM and sales-automation consultancy. For 5+ years we have built Close CRM setups, migrations and AI workflows for B2B teams, with 150+ clients across Europe and beyond, in English and German.

We built this node because we use it ourselves — every day, across every client project. That means it is always kept up to date, thoroughly tested in production, and built with a deep understanding of how Close CRM actually works.

**Website:** [https://crm-kraft.com](https://crm-kraft.com)  
**Contact:** justus@crm-kraft.de  
**GitHub:** [https://github.com/crm-kraft/n8n-nodes-close](https://github.com/crm-kraft/n8n-nodes-close)

---

## Contributing

Issues and pull requests are welcome. Please open an issue on GitHub before submitting a pull request for significant changes.

---

## License

[MIT](LICENSE)

---

## Related Packages

Other n8n community nodes maintained by CRM Kraft:

- [`n8n-nodes-calendly`](https://www.npmjs.com/package/n8n-nodes-calendly) — Calendly integration for n8n
- [`n8n-nodes-youcanbookme`](https://www.npmjs.com/package/n8n-nodes-youcanbookme) — YouCanBookMe integration for n8n
- [`n8n-nodes-ablefy`](https://www.npmjs.com/package/n8n-nodes-ablefy) — Ablefy integration for n8n

### Create or Update by Fields (ordered matching)

Leads, contacts and opportunities have an additional **Create or Update by Fields** operation. The existing opportunity **Create or Update** operation is unchanged.

1. Add **Match Keys** in priority order. Select standard or custom fields loaded from your Close account. Leads can also be matched through contact email, phone or contact custom fields. An expression can specify another searchable standard field by API name.
2. Supply **Fields to Write** using the field mapper. Custom fields, statuses and user options are loaded from Close.
3. Keep **Preview Only** enabled to inspect the proposed action and patch, then disable it to apply changes.

Empty keys are skipped (zero is not empty). A key with no exact match falls back to the next key. The first unique match wins; lower-priority keys are not checked. For multiple matches, choose **Stop With Error** (default), **Update First Match**, or **Return All Matches Without Updating**. First means Close search response order, which can change. Return All emits one n8n item per full record with `action: multiple_matches`, `matchCount` and match metadata, and performs no writes. Lower-priority keys are not evaluated after multiple matches. Filter or sort these items downstream, then use Update by ID for custom selection. Related contacts belonging to the same lead count as one lead match. Search errors and incomplete pagination are errors, never interpreted as an absent record.

Contacts are scoped to a required lead. Opportunities are scoped to a required lead and pipeline. On creation, all nonempty match keys are copied into the new record; conflicting supplied values are rejected. Lead creation requires a name, opportunity creation requires a status. Read-only keys such as record ID can find existing records but cannot create missing records.

For existing records, only **Fields to Write** are changed. Earlier unmatched keys are not automatically backfilled. Choose **Fill Empty Fields Only** to preserve populated values, including zero. Supplied arrays replace entire arrays. Null and empty-string write values are omitted, consistent with the existing node; they do not clear fields.

Email matching ignores case and surrounding whitespace. Phone matching requires international format; formatting characters are removed but no country code is inferred. Other fields use exact values; a scalar key on a multi-value custom field matches an element. Numeric custom fields accept numeric strings. Date keys use `YYYY-MM-DD`; datetime values must include a timezone and match the API representation.

Output contains `action`, `matchedBy`, `matchTrace`, `preview` and `id`, plus `patch` for preview or `record` after execution. Preview action names describe the proposed action.

This is a client-side search followed by create/update, **not an atomic uniqueness guarantee**. Concurrent executions or Close search-index delay can still create duplicates. Serialize writes for the same identity and account for indexing delay before retries. Some non-text custom field searches fetch all records where that field exists before comparing exact values, which may be expensive on large accounts. No customer-specific IDs or business rules are embedded.

Run focused tests with `npm run build && node --test test/record-upsert.test.cjs`.
