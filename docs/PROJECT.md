# IRM Ministries Cupang

Status: **Frontend prototype; backend features planned.** Reviewed November 10, 2026.

## Overview and purpose

Build a welcoming public church website and a simple Church Management System (ChMS) for a small number of authorized administrators. Help visitors find confirmed church information and help administrators maintain membership, attendance, and giving records.

## Main objectives

- Publish accurate church information, schedules, activities, location, and contact details.
- Offer visitor check-in with clear privacy information.
- Keep membership organized, with exactly one primary category per member.
- Record attendance and giving accurately and provide useful reports.
- Protect personal and financial information and retain an audit history.

## Intended users

| User | Intended access |
| --- | --- |
| Public visitors and church members | Public information and check-in; no account required |
| Invited, authorized administrators | Private dashboard and approved management functions |

Members do not need system accounts. Being a member does not grant dashboard access.

## Technology stack

React, Vite, TypeScript, React Router, Tailwind CSS, and Lucide icons are present. Supabase's JavaScript client and CLI configuration are present, but the pages do not use the client. PostgreSQL, Supabase Auth, optional Supabase Storage, and Vercel deployment are planned. shadcn/ui is a requested component option, not an existing integration. See [Architecture](ARCHITECTURE.md).

## Scope

The public homepage and administration layouts exist. Login, check-in, management modules, reports, and settings are prototypes or placeholders. Database persistence, authentication, enforced permissions, website content management, and administrator management are planned. See [Requirements](REQUIREMENTS.md) for feature status.

## Out of scope for the initial system

- Public account registration and a member login portal.
- Fellowship-group management or multiple staff-role structures.
- Online payment processing, payroll, and full accounting.
- Native mobile apps and multiple-church tenancy.

Existing fellowship labels do not establish a requirement or a working module. The five member categories are not fellowship groups.

## Documentation and decisions

This document is the canonical project and product brief. Visual guidance and implemented tokens are consolidated in [Design](DESIGN.md). The earlier Task 004 architecture proposal and Task 003 frontend constraints are historical context, not current implementation approvals.

Church history, ministry details, activities, service times, address, contacts, and social links remain pending confirmation. Approval is also needed for category assignment rules, collected member fields, administrator responsibilities, financial correction rules, retention, backups, and deployment. Details belong in the relevant documents below.

- [Requirements](REQUIREMENTS.md): features and completion status.
- [Design](DESIGN.md): visual direction and current differences.
- [Architecture](ARCHITECTURE.md): code structure and planned connections.
- [Database](DATABASE.md): proposed entities and relationships.
- [Security](SECURITY.md): intended access and protection.

## Product and brand commitments

Platform: web. Preserve the IRM Ministries Cupang identity, original church photography, warm visual direction, and familiar navigation. Public content should welcome visitors with clear next steps; workspace interfaces should support efficient administration. Never fabricate church facts or present preview data as real records.

Use `/images/irm-logo.png` and `/images/church-hero.png` for runtime assets, with graceful fallbacks. Retain supplied originals unless their removal is separately justified. Fonts and licenses are maintained in `public/fonts/`. Preserve keyboard access, readable text, visible focus, and responsive layouts.

Frontend development can proceed while administrator provisioning is deferred. No frontend milestone establishes backend completion or waives production security requirements. See [Administrator access](ADMIN_ACCESS.md) for the proposed access contract.
