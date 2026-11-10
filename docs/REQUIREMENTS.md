# Functional requirements

Status: **Requirements documented; most management functions planned.**

“Implemented” below means the described interface exists, not that its backend works. “Prototype” means local interaction without saved records. “Planned” means the working feature is absent.

## Public website

| Feature | Required behavior | Current status |
| --- | --- | --- |
| Home | Welcome visitors and offer clear next steps | Implemented interface at `/` |
| About | Present approved church background | Section exists; content pending confirmation |
| Ministries | Explain confirmed ministries and participation | Placeholder section; details pending confirmation |
| Activities | Show approved upcoming activities | Empty-state section; publishing planned |
| Contact | Provide verified contact and social destinations | Footer section; details pending confirmation |
| Visitor check-in | Accept minimal attendance details with privacy acknowledgment | Prototype at `/attendance`; nothing sent or stored |
| Service schedules | Show confirmed service days and times | Placeholder in visit section |
| Church location | Show verified address and directions | Placeholder in visit section |

About, Ministries, Activities, and Contact are homepage sections, not separate page routes. No church facts should be invented to fill them.

## Administration

**Planned access rule:** only invited, active, authorized administrators may enter the dashboard initially. Current admin routes are unguarded previews and must not be used with real records.

| Feature | Required behavior | Current status |
| --- | --- | --- |
| Dashboard | Summarize authorized membership and attendance data | Layout and period selector exist; no real statistics |
| Member management | Add, search, update, categorize, and archive members | Placeholder at `/admin/members` |
| Attendance management | Create sessions, review submissions, record attendance, and retain corrections | Placeholder at `/admin/attendance` |
| Giving management | Record contributions by fund and preserve correction history | Placeholder at `/admin/giving`; no transactions |
| Reports | Produce membership, attendance, and permitted giving reports | Placeholder at `/admin/reports`; no generated reports |
| Website content management | Maintain approved public content, schedules, and activities | Planned; no editor or dedicated route |
| Admin user management | Invite, activate, and deactivate authorized administrators | Planned navigation label; no working route |
| System settings | Maintain approved church details and application settings | Placeholder at `/admin/settings` |
| Login and recovery | Authenticate invited administrators, restore sessions, reset passwords, and log out | Login prototype at `/admin/login`; remaining flows planned |

Search, add, filter, export, and management controls in placeholder modules are disabled and do not perform database operations. Dashboard unavailable values must not be presented as zero or fabricated totals.

## Member categories

Every member must have **exactly one primary category**:

| Category | Meaning supplied for this project |
| --- | --- |
| Kalalakihan | Male |
| Kababaihan | Female |
| YMO | Young Married Organization |
| YWAP | Youth with a Purpose |
| Kidz | Children |

These are member categories, not separate fellowship groups. Category assignment is planned; no current member records or category controls exist. Administrators should assign the category explicitly. Do not infer it automatically from sex, age, or marital status.

**Pending Approval:** church rules for overlapping eligibility, age transitions, and category changes. Members need no login account to be registered or checked in. The prototype's promise of future member “account verification” conflicts with this requirement and needs a later source change; staff review can verify a member claim without creating an account.

## Completion expectations

- Approved information replaces placeholders without inventing church facts.
- Management actions save validated data and show loading, empty, error, and success states.
- Check-in claims remain unverified until approved; visitors cannot browse member records.
- Reports and exports respect the same permissions as their source records.
- See [Database](DATABASE.md) for proposed storage and [Security](SECURITY.md) for planned enforcement.

## Preview clarity milestone ? November 10, 2026

Login and check-in show upfront fictional-data notices and explicit preview action labels. Check-in completion states that no attendance was submitted or recorded, and clears entered page state. Login labels are associated with inputs; member/visitor choices expose their selected state. Module actions are disabled with an explanation, and financial copy no longer claims enforced access. TypeScript and production build pass. Browser interaction and responsive visual verification remain pending. These changes do not implement authentication or database protection.

## Frontend structure milestone

Dedicated administrative page components replace the generic conditional route renderer. Reports show an unavailable state; settings list configuration dependencies. Shared accessible controls and workspace composition support later features without adding a component library. Administrator identities can be provisioned later; this does not waive authentication, MFA, or database release gates.
