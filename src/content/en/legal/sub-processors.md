---
title: Sub-processors
summary: The companies that process personal data for us, what for, where, and how we announce a change.
order: 5
# The day the text takes effect, as YYYY-MM-DD; none while it is a draft.
effective: 2026-12-14
draft: false
---

These are the companies that process personal data on our behalf. The first table lists those that process the data of the organisations we host Fistron for, under our [Data Processing Agreement](/legal/dpa/). The second lists the providers of our websites, accounts and purchases, where we are the controller and our [Privacy Policy](/legal/privacy/) applies.

## Sub-processors for the organisations we host

| Company | What for | Data | Where | Transfer safeguard |
|---|---|---|---|---|
| netcup GmbH, Karlsruhe, Germany | The servers that run app.fistron.io and pilot-app.fistron.io, the agents that do their work, our sign-in service and our account service | Everything an organisation keeps in Fistron (Annex 1 of the DPA) | Nuremberg, Germany | None needed: in the EU |
| OVH SAS (OVHcloud), Roubaix, France | Object storage for the backups of our databases | The same, in the backups | Gravelines, France | None needed: in the EU |
| Seznam.cz, a.s., Prague, Czech Republic | Sending the e-mails of our sign-in and account services (invitations, sign-in, licences) and of our hosted service (a pilot's days left, its model's limits and its end; replies to problem reports) | Name and e-mail address of the recipient, the content of the e-mail | Czech Republic | None needed: in the EU |
| CrowdSec SAS, Paris, France | Protection against attacks on our servers | The IP address of a blocked attacker, the time and the kind of attack | France and the EU | None needed: in the EU |
| Amazon Web Services EMEA SARL, Luxembourg | Fistron's model in a pilot of Fistron for GitHub, through Amazon Bedrock: our first choice. It does not use the content to train models. | The content of a task Fistron sends to the model: code, changes, logs and test output of the pilot's repositories, and any personal data in them | Frankfurt, Germany; a request may be served in another AWS Region in the EU | None needed: in the EU |
| Anthropic Ireland, Limited, Ireland, with Anthropic, PBC, United States | Fistron's model in a pilot of Fistron for GitHub, only when Amazon Bedrock does not answer. It does not train models on the content. | The same | United States; a request may be served in other countries where Anthropic runs its service | The European Commission's standard contractual clauses in Anthropic's data processing addendum |
| OpenAI Ireland Ltd, Ireland, with OpenAI OpCo, LLC, United States | Fistron's model in a pilot of Fistron for GitHub, only when neither of the above answers. It does not use the content to train models. | The same | United States and other countries where OpenAI processes data | The European Commission's standard contractual clauses in OpenAI's data processing addendum |

**Fistron's model in a pilot of Fistron for GitHub.** A pilot of our GitHub App runs on a model we provide and pay for, up to the pilot's budget. Fistron sends the content of a task to the first of the three providers above that answers, in that order; past the budget, it continues by rules alone, with no model. Once the pilot's organisation adds its own model endpoint, Fistron uses that instead, and its provider works for the organisation, not for us.

Fistron Managed models for paying plans are not offered yet. Their providers will be added to this list before they are.

## Providers for our own processing

| Company | What for | Where | Transfer safeguard |
|---|---|---|---|
| Cloudflare, Inc. | Serving fistron.io and its download sites, our DNS, passing the messages of our forms to our mailbox | Download files stored in the EU; network data processed where Cloudflare serves the request | EU-U.S. Data Privacy Framework and standard contractual clauses |
| Seznam.cz, a.s. | Our company mailbox | Czech Republic | None needed: in the EU |
| CrowdSec SAS | Protection of our servers | France and the EU | None needed: in the EU |

## Independent controllers

These companies decide for themselves how they process the data, under their own privacy notices. They are not our sub-processors:

- **Paddle.com Market Ltd**, United Kingdom, which sells Individual and Team subscriptions as the merchant of record and processes the payment and the invoice.
- **GitHub and GitLab**, when you choose to sign in with your account there or connect your repositories to Fistron.
- The provider of a model endpoint you give Fistron yourself, which works for you.

## Changes to this list

We announce a new or replaced sub-processor at least 30 days before it starts processing the data of the organisations we host: by e-mail to each organisation's administrators, and on this page with the date. An organisation may object, and if we cannot offer a solution without that sub-processor, it may terminate the affected services, as section 6 of the [Data Processing Agreement](/legal/dpa/) says.

## Versions of this list

- **14 December 2026:** the providers of Fistron's model in a pilot of Fistron for GitHub, in their order; netcup also runs pilot-app.fistron.io and the agents that do the hosted work; Seznam also sends the e-mails of our hosted service.
- **11 December 2026:** the first version.
