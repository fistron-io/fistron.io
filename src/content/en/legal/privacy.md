---
title: Privacy Policy
summary: Who controls your personal data, what we process and why, who receives it, how long we keep it, and your rights.
order: 1
# The day the text takes effect, as YYYY-MM-DD; none while it is a draft.
effective: 2026-12-18
# A draft is shown with a notice that it is not in force yet. The founder's final
# wording, after the advocate's review, sets draft to false and the effective date.
draft: false
---

This policy explains what personal data we process when you visit fistron.io and its related sites, contact us, or start a pilot or a purchase, and what rights you have.

## 1. Who we are

The controller of your personal data is **KEYSTAR TECHNOLOGY, spol. s r.o.**, Chrlické náměstí 65/1, 643 00 Brno-Chrlice, Czech Republic, company ID (IČO) 60727616, registered in the Commercial Register kept by the Regional Court in Brno, section C, file 17132 ("Keystar", "we"). Fistron is our product.

Contact for privacy matters: fistron-support@keystartechnology.cz. We have not appointed a data protection officer.

## 2. What this policy covers

It covers the websites fistron.io, docs.fistron.io, get.fistron.io, dl.fistron.io and registry.fistron.io, our contact and pilot forms, our account and purchase pages, and requests to our services from software you run.

It does not cover the data our customers put into Fistron when we host it for them. There we act as a processor for the customer under our [Data Processing Agreement](/legal/dpa/), and the customer's own privacy notice applies.

## 3. What we process and why

| Situation | Data | Purpose | Legal basis |
|---|---|---|---|
| You visit our websites or use our services | IP address, time, the page or address requested, the response, browser type, as technical logs of Cloudflare and of our own servers | To deliver the pages and services and keep them secure, including blocking addresses that attack them | Legitimate interest in operating and protecting the sites and services |
| You send the contact or pilot form | Name, work e-mail, company, what you write to us, and a SHA-256 hash of your IP address | To answer you and arrange a demo or a pilot; to limit abuse of the forms | Steps before a contract at your request; legitimate interest in answering enquiries and protecting the forms |
| You confirm a pilot request | An account on our sign-in service (auth.fistron.io): your name, work e-mail and the password you set, kept only as a hash | To create your pilot and to prevent repeated pilots | Performance of a contract; legitimate interest in preventing abuse |
| You sign in to make a purchase | Your GitHub or GitLab account name and e-mail, the plan you chose | To issue your licence | Performance of a contract |
| You buy Individual or Team by card | Purchase details we receive from our payment partner: plan, quantity, billing period, country, payment status. We never receive your card number. | To issue and renew your licence, and to keep accounting records | Performance of a contract; legal obligation |
| Your software checks for releases or downloads files | Request details, requested versions and platform where applicable, and a signed licence or registry credential for protected files | To deliver updates securely and check download rights | Legitimate interest in secure distribution and performance of a contract for licensed downloads |
| You use online licensing or connected billing | Account and device identifiers, credentials, licence details, CI run identity or seat totals as described below | To authenticate, issue or refresh licences and administer subscriptions | Performance of a contract and legitimate interest in preventing misuse |
| You request support | Contact details and the report, files or message you choose to share | To investigate and answer your request | Performance of a contract or legitimate interest in assisting users |
| You apply to Fistron for Startups | Company or team details, the founder's name and contact | To assess and run the programme | Steps before a contract at your request |
| You are our business contact | Name, role, company, contact details, our correspondence, contracts and invoices | To manage the business relationship | Performance of a contract; legitimate interest; legal obligation |

**Our forms.** Before a form is sent, your browser solves a small proof-of-work puzzle, which shows that a person sends it; it needs no cookie. To limit abuse, the forms keep a SHA-256 hash of your IP address for 10 minutes. The contact form keeps nothing else: your message is delivered as an e-mail to our mailbox. A pilot request is kept with the pilot's record: your name, work e-mail, company and that hash (section 7).

**Our own servers** (app.fistron.io, auth.fistron.io and account.fistron.io) keep an access log of each request: IP address, time, the address requested, the response and browser type. CrowdSec, a security tool on those servers, reads it and blocks addresses that attack them. For each address it blocks, the address, the time and the kind of attack are shared with CrowdSec's community, and we receive the community's list of attacking addresses in return.

We do not use your data for automated decisions that have legal or similarly significant effects on you, and we do not sell personal data.

### When you run Fistron yourself

Fistron checks the signature and validity of an installed licence locally. It also counts monthly committers within your installation. Neither operation needs to contact us. A connected installation can make the following requests. Each connection discloses the connecting IP address, time, requested address and client headers. A proxy may supply the address we see.

- **Updates.** A command or page view can trigger the daily check for a signed release index and its signature. You can also request a check. Our service sees a generic client name. Older clients may send their installed version. These checks do not include a licence, organisation, project data or committer count.
- **Downloads.** Installation, updates, bundle preparation and CI downloads can identify the channel, component, version, operating system and architecture. Scheduled image checks, starts and restarts can contact the registry automatically. Protected downloads or registry sign-in can send the full signed licence. This can identify the licence, account or organisation, issuer, audience, validity, plan, entitlements, limits, programme eligibility and any platform, repository and run binding.
- **Sign-in.** Personal command-line sign-in can send a device name including the hostname and a device code. A saved sign-in can refresh automatically before other commands once a day or retry after a failure. Refresh and sign-out use a bearer credential. A file installed on its own does not sign you in.
- **CI.** A job requesting a licence directly or through an online issuer can send the full CI identity token. Its claims may include the issuer, audience, subject, validity, owner, repository, visibility, run, event, branch and commit. A control plane requesting a licence also sends its organisation licence. For a pipeline token it sends the licence, tenant and pipeline token identifier and build identifier, excluding the pipeline secret and build URL.
- **Subscriptions.** Where online billing is configured, opening the organisation page can send the licence for prices or billing details. Automatic hourly or requested refreshes can send it for renewal. Seat reporting sends the licence and active committer total, excluding individual names, addresses and their hashes. A purchase can also send the account or organisation identifiers, login, contact e-mail, plan, model choice, quantity, period, invite, agreement versions and return address. Direct Team setup can include the organisation name, a pseudonymous buyer identifier, verification proof and timestamp, and an IP address hash.
- **Support.** There is no built-in automatic crash upload to us. Reports you choose to share can contain text, contact details, organisation, timestamps, software and browser versions, page and request details, errors, agent status and attachments. A configured tracker can receive reports and be checked for replies automatically. Opening a website link contacts that site before you submit a form. Older clients can include licence and contact details, version or invoice choices in a link.

For isolation, use local packages, images and licences, enable offline mode on each component and block outbound access to supplier services on nodes and clients. Configure integrations and support destinations separately. A connected machine preparing an offline bundle still makes download requests.

## 4. Cookies and browser storage

Our websites set no cookies and load no analytics, advertising or tracking scripts, and only the checkout page requests third-party resources. Our forms set no cookies either: the check that a person sends them runs in your browser without one.

We keep one value in your browser's local storage, only when you choose it: the colour theme. It stays in your browser and is not sent to us. You can delete it in your browser at any time.

Only [the checkout page](https://fistron.io/checkout/) loads Paddle.js to take payment. Paddle may use its own cookies as described in [its privacy notice](https://www.paddle.com/legal/privacy).

## 5. Who receives your data

- **Hosting and delivery:** Cloudflare, which serves our websites and download files and passes the messages from our forms to our mailbox (Cloudflare's Email Service), as our processor. Download files are stored in the European Union.
- **E-mail:** Seznam.cz, a.s. (Seznam Email Profi), which hosts our company mailbox as our processor. The messages from our forms and the e-mails you send us are stored there, and the e-mails we send you go through it.
- **Hosting:** netcup GmbH, whose servers in Nuremberg, Germany, run app.fistron.io, our sign-in service (auth.fistron.io) and our account service (account.fistron.io), as our processor.
- **Backups:** OVH SAS (OVHcloud), whose object storage in Gravelines, France, keeps the backups of our databases, as our processor.
- **Security:** CrowdSec, which receives the addresses our servers block, with the time and the kind of attack (section 3).
- **Payments:** Paddle, which sells Individual and Team subscriptions as the merchant of record. Paddle is an independent controller for the payment and the invoice; its privacy notice applies to them.
- **Sign-in:** GitHub or GitLab, when you choose to sign in with your account there.
- **Advisers and authorities:** our accountants, tax and legal advisers, and public authorities where the law requires it.

We do not pass your data to anyone for their own marketing.

Our [sub-processor list](/legal/sub-processors/) names these companies with what they process and where, and says how we announce a change.

## 6. Transfers outside the European Economic Area

We keep the data we control in the European Union. Some of our providers are part of groups based in the United States. Where personal data may be accessed from outside the EEA, the transfer relies on an adequacy decision or on the European Commission's standard contractual clauses.

## 7. How long we keep it

| Data | Kept for |
|---|---|
| Enquiries and demo requests | 2 years from the last contact |
| Pilot records (account, start and end, the hash of the address the request came from) | For the pilot and 3 years after, to prevent repeated pilots |
| Customer account and licence records | For the contract and 3 years after it ends |
| The data of an organisation we host, as its processor | As the customer decides while it uses Fistron; deleted 30 days after the end, and from our backups at most 30 days later ([Data Processing Agreement](/legal/dpa/), section 12) |
| Invoices and accounting records | 10 years, as Czech law requires |
| The hash of your IP address kept by our forms | 10 minutes |
| Technical logs | At most 30 days |

## 8. Your rights

You have the right to ask us for access to your data, to have it corrected or deleted, to restrict its processing, to receive it in a portable form, and to object to processing based on our legitimate interest. Where processing is based on consent, you may withdraw it at any time.

Write to fistron-support@keystartechnology.cz. We answer within one month.

You may also complain to the supervisory authority: the Office for Personal Data Protection (Úřad pro ochranu osobních údajů), Pplk. Sochora 27, 170 00 Prague 7, Czech Republic, uoou.gov.cz, or to the authority in the country where you live.

## 9. Security

We protect personal data with encryption in transit, access limited to the people who need it, and separate storage for each customer. Details of the security of the hosted service are in Annex 2 of our [Data Processing Agreement](/legal/dpa/).

## 10. Changes

We will publish any change to this policy on this page with its date. If a change is significant, we will tell the people it affects by e-mail where we have their address.

This policy is written in English; we also publish it in Czech and Italian. The English version prevails, and the translations are provided for your convenience. This does not limit the rights that mandatory consumer law gives you as a consumer.

## 11. Versions of this policy

- **18 December 2026:** sections 2 and 3 explain connections from self-hosted installations, including release checks, licensing, downloads, CI and support.
- **11 December 2026:** section 5 names the companies that host our services and keep our backups, and points to our sub-processor list; section 7 says how long we keep the data of an organisation we host; sections 2 and 9 point to our Data Processing Agreement.
- **3 December 2026:** section 4 says that the colour theme is the one value kept in your browser.
- **1 December 2026:** the first version.
