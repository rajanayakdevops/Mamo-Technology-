# Security Audit & Architecture Analysis - Requirements

## Overview
Complete security audit and architecture analysis of Smart Billing Desk application with STRICT READ-ONLY constraints.

## Functional Requirements

### FR1: Complete Codebase Discovery
**Priority**: High  
**Status**: In Progress

Analyze the entire repository and create a complete architectural map including:
- Frontend technology and architecture (React + Vite)
- Backend technology and architecture (Node.js + Express)
- Database integrations (Supabase PostgreSQL)
- Authentication & authorization flows
- External service integrations (Razorpay, Google OAuth/Drive, Nodemailer)
- API endpoints and routes
- Component hierarchy
- Data flow patterns
- Build and deployment configuration

**Deliverable**: PHASE_1_ARCHITECTURE.md with complete project map, architecture diagrams, data flows, and architectural concerns.

### FR2: Complete Security Audit
**Priority**: High  
**Status**: In Progress

Perform comprehensive security audit covering 45+ security categories:
- Authentication & authorization vulnerabilities
- SQL injection risks
- XSS vulnerabilities
- Hardcoded secrets
- IDOR/BOLA vulnerabilities
- API security (rate limiting, input validation)
- Payment integration security (Razorpay)
- OAuth security (Google)
- File upload security
- RLS policy gaps
- Session management
- CORS configuration
- Error handling and information leakage

**Deliverable**: PHASE_2_SECURITY_AUDIT.md with detailed findings, verification status, safe fixes applied, and fixes requiring approval.

## Non-Functional Requirements

### NFR1: Read-Only Analysis
**Priority**: Critical

This is ANALYSIS ONLY. DO NOT:
- Delete, modify, update, insert, truncate, drop, or migrate any data
- Modify database schema or RLS policies
- Modify production configuration or .env files
- Modify authentication, authorization, payment, or OAuth settings
- Run destructive commands or database write queries
- Install or upgrade dependencies without authorization

Only READ-ONLY inspection allowed.

### NFR2: Safe Code Fixes Only
**Priority**: High

May apply ONLY safe, local, non-destructive code fixes:
- Removing debug logs
- Adding input validation (non-breaking)
- Code-level security improvements that don't affect data or infrastructure

All database, RLS, auth architecture, and payment logic changes require explicit user approval.

### NFR3: Verification Status Reporting
**Priority**: High

All findings must be reported with verification status:
- **CONFIRMED**: Verified vulnerability from codebase inspection
- **POTENTIAL**: Likely vulnerability requiring runtime verification
- **NOT VERIFIABLE FROM CODEBASE**: Cannot confirm from static analysis

### NFR4: Data Protection
**Priority**: Critical

Must protect all existing data:
- User accounts and authentication data
- Invoices and financial records
- Customer information
- Payment records and transactions
- Financial-year data
- Google Drive files and tokens
- All database records

## Constraints

- Operating in READ-ONLY AUDIT mode
- No modifications to production systems
- No database write operations
- Must use SELECT/EXPLAIN queries only for database inspection
- All findings require evidence from codebase
- Must preserve existing functionality

## Success Criteria

1. PHASE_1_ARCHITECTURE.md created with complete project map
2. PHASE_2_SECURITY_AUDIT.md created with comprehensive security findings
3. All security categories from checklist audited
4. Each finding includes verification status and evidence
5. Safe fixes applied (if any) documented
6. Fixes requiring approval clearly identified
7. No data or production systems modified
8. All existing functionality preserved
