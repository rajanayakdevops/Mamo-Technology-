# Security Audit & Architecture Analysis - Design

## Architecture Analysis Approach

### Phase 1: Codebase Discovery

#### 1.1 Frontend Analysis
- **Entry Point**: `src/main.jsx` → `src/App.jsx`
- **Router Analysis**: Identify all routes and component mappings
- **Component Hierarchy**: Map parent-child relationships
- **State Management**: Identify data flow patterns
- **API Client Analysis**: Review `src/utils/*Api.js` files
- **Authentication Flow**: Trace frontend auth logic

#### 1.2 Backend Analysis
- **Entry Point**: `server.js`
- **Route Mapping**: Analyze all `backend/routes/*.js` files
- **Middleware Chain**: Document authentication, authorization, error handling
- **Service Layer**: Review `backend/services/*.js` for business logic
- **Controller Layer**: Analyze `backend/controllers/*.js` for request handling
- **Database Integration**: Review Supabase client configuration

#### 1.3 External Integrations
- **Payment**: Razorpay integration points
- **OAuth**: Google OAuth flow and token management
- **Storage**: Google Drive service integration
- **Email**: Nodemailer configuration and usage
- **PDF**: jsPDF generation logic

#### 1.4 Database Schema
- Review migration files to understand:
  - Table structures
  - RLS policies
  - Company-scoped isolation
  - Financial-year scoping
  - Relationships and constraints

### Phase 2: Security Audit

#### 2.1 Authentication & Authorization
- **JWT Security**: Token generation, validation, expiration
- **Session Management**: Token storage and refresh logic
- **Role-Based Access**: Admin vs employee permissions
- **Company Isolation**: Verify company_id enforcement
- **Route Protection**: Check middleware on all endpoints

#### 2.2 Input Validation & Injection
- **SQL Injection**: Search for string concatenation in queries
- **XSS**: Check for innerHTML, dangerouslySetInnerHTML
- **Command Injection**: Review shell command usage
- **Path Traversal**: Check file upload and access paths

#### 2.3 Data Access Controls
- **IDOR/BOLA**: Verify user owns requested resources
- **RLS Policies**: Review Supabase RLS for gaps
- **API Authorization**: Check company and user scoping on endpoints
- **Financial Year Scoping**: Verify FY isolation

#### 2.4 Sensitive Data Handling
- **Secrets Management**: Check for hardcoded credentials
- **Environment Variables**: Verify proper .env usage
- **Token Storage**: Review OAuth token security
- **Payment Data**: Check Razorpay key handling
- **Error Messages**: Check for information leakage

#### 2.5 External Service Security
- **OAuth Flow**: Verify state parameter, redirect validation
- **Webhook Security**: Check Razorpay webhook signature validation
- **API Key Management**: Review Google Drive API key usage
- **CORS Configuration**: Verify allowed origins
- **Rate Limiting**: Check for DoS protection

#### 2.6 File & Upload Security
- **File Type Validation**: Check upload restrictions
- **File Size Limits**: Verify upload constraints
- **Path Sanitization**: Check file path handling
- **Storage Permissions**: Review Google Drive sharing settings

## Output Structure

### PHASE_1_ARCHITECTURE.md
```
# Smart Billing Desk - Architecture Documentation

## Executive Summary
[High-level overview]

## Technology Stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: Supabase (PostgreSQL)
- [Other technologies]

## Project Structure
[Directory tree with descriptions]

## Architecture Diagram
[Text-based diagram showing system components]

## Data Flow
[Request → Frontend → Backend → Database → Response]

## Authentication Flow
[Detailed auth flow diagram]

## Payment Flow
[Razorpay integration flow]

## External Services
- Google OAuth
- Google Drive
- Nodemailer
- WhatsApp Business API

## API Endpoints
[Complete endpoint list with authentication requirements]

## Component Hierarchy
[Frontend component tree]

## Database Schema
[Table structures from migrations]

## Key Dependencies
[Critical npm packages]

## Architectural Concerns
[Issues identified during analysis]
```

### PHASE_2_SECURITY_AUDIT.md
```
# Smart Billing Desk - Security Audit Report

## Executive Summary
[Overall security posture]

## Audit Scope
[What was audited]

## Methodology
[How audit was performed]

## Findings Summary
- Critical: X
- High: Y
- Medium: Z
- Low: W

## Detailed Findings

### Finding #N: [Title]
- **Severity**: Critical/High/Medium/Low
- **Category**: [Auth/Injection/etc.]
- **Status**: CONFIRMED / POTENTIAL / NOT VERIFIABLE
- **Location**: [File:Line]
- **Description**: [What is vulnerable]
- **Evidence**: [Code snippet or proof]
- **Impact**: [What could happen]
- **Recommendation**: [How to fix]
- **Fix Applied**: Yes/No/Requires Approval

[Repeat for all findings]

## Safe Fixes Applied
[Table of fixes that were applied]

## Fixes Requiring Approval
[Table of fixes that need user authorization]

## Security Checklist
[45+ categories with status]

## Overall Security Score
[Numerical or letter grade]

## Recommendations
[Prioritized action items]
```

## Implementation Strategy

### READ-ONLY Constraints
- Use `read_file`, `read_files`, `grep_search`, `file_search` only
- Use `get_diagnostics` for code issues
- NO `str_replace`, `fs_write`, `execute_pwsh` for modifications
- NO database queries except SELECT/EXPLAIN

### Safe Fix Strategy
Apply fixes ONLY for:
- Console.log removal
- Adding JSDoc comments
- Adding input validation that doesn't break existing functionality
- Fixing obvious code-level bugs that don't affect data

Do NOT fix:
- Database schema issues
- RLS policy problems
- Auth architecture changes
- Payment logic modifications
- Configuration changes

### Verification Approach
For each finding:
1. Search codebase for vulnerability pattern
2. Read relevant files to confirm
3. Trace data flow to verify impact
4. Classify as CONFIRMED/POTENTIAL/NOT VERIFIABLE
5. Document evidence (file:line, code snippet)

### Parallel Analysis
- Can read multiple files simultaneously
- Can run multiple grep searches in parallel
- Cannot parallelize sequential dependencies (e.g., need auth flow before auditing protected routes)

## Risk Mitigation

### Data Safety
- Never modify database records
- Never alter production configuration
- Never change authentication settings
- Never modify payment integration
- Always preserve existing functionality

### Rollback Plan
- Since READ-ONLY, no rollback needed
- Any safe code fixes can be reverted via git

### Validation
- Verify no data modified
- Verify no configuration changed
- Verify all existing tests still pass (if run)
- Verify no breaking changes introduced
