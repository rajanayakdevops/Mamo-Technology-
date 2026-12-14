# Authentication System Test Checklist

## Pre-requisites
- [ ] Verify `.env` file has valid `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- [ ] Check Supabase dashboard → Authentication → Providers → Email is enabled
- [ ] Check Supabase dashboard → Authentication → Email Templates are configured

## Registration Tests

### Basic Registration
- [ ] Open app and click "Create account" or "Sign up"
- [ ] Fill in name: "Test User"
- [ ] Fill in email: "test@example.com" (use your real email)
- [ ] Fill in password: "TestPass123"
- [ ] Fill in confirm password: "TestPass123"
- [ ] Click "Create Account"
- [ ] **Expected**: Should redirect to onboarding/pricing page
- [ ] **Expected**: Should show user logged in

### Registration Validation
- [ ] Try registering with mismatched passwords
  - Password: "TestPass123"
  - Confirm: "TestPass456"
  - **Expected**: Error message "Passwords do not match."

- [ ] Try registering with invalid email
  - Email: "notanemail"
  - **Expected**: Browser validation or error message

- [ ] Try registering with existing email
  - **Expected**: Error from Supabase about duplicate user

- [ ] Try registering with weak password (< 6 chars)
  - Password: "12345"
  - **Expected**: Supabase error about password strength

## Login Tests

### Basic Login
- [ ] Navigate to login page
- [ ] Enter registered email
- [ ] Enter correct password
- [ ] Click "Sign In"
- [ ] **Expected**: Should redirect to dashboard
- [ ] **Expected**: User name should appear in sidebar

### Login Validation
- [ ] Try logging in with wrong password
  - **Expected**: Error message "Login failed. Check your credentials."

- [ ] Try logging in with non-existent email
  - **Expected**: Error message about invalid credentials

- [ ] Test "Remember Me" checkbox
  - [ ] Check "Remember me" and login
  - [ ] Close browser completely
  - [ ] Reopen app
  - **Expected**: Should still be logged in

### Password Visibility Toggle
- [ ] Click eye icon on password field
- [ ] **Expected**: Password should toggle between visible/hidden

## Google OAuth Tests (if configured)

- [ ] Click "Continue with Google" button
- [ ] **Expected**: Redirects to Google sign-in
- [ ] Select Google account
- [ ] **Expected**: Redirects back to app
- [ ] **Expected**: User logged in with Google account details

## Session Persistence Tests

### Refresh Test
- [ ] Login successfully
- [ ] Refresh the page (F5)
- [ ] **Expected**: Should remain logged in

### Multiple Tabs
- [ ] Login in one tab
- [ ] Open app in another tab
- [ ] **Expected**: Should be logged in automatically

### Logout Test
- [ ] Click logout button in sidebar
- [ ] **Expected**: Redirects to landing page
- [ ] Try accessing /dashboard directly
- [ ] **Expected**: Should redirect to login

## Password Reset Tests (if implemented)

- [ ] Click "Forgot password?" link
- [ ] Enter registered email
- [ ] Click send reset link
- [ ] **Expected**: Check email for reset link
- [ ] Click reset link in email
- [ ] **Expected**: Redirects to reset password page
- [ ] Enter new password
- [ ] **Expected**: Password updated, redirected to login

## Error Handling Tests

### Network Issues
- [ ] Disconnect internet
- [ ] Try to login
- [ ] **Expected**: Should show appropriate error message

### Concurrent Login Attempts
- [ ] Rapidly click "Sign In" multiple times
- [ ] **Expected**: Should prevent duplicate submissions (loading state)

## Security Tests

### XSS Prevention
- [ ] Try entering `<script>alert('xss')</script>` in name field
- [ ] **Expected**: Should be sanitized/escaped

### Session Timeout
- [ ] Login successfully
- [ ] Wait for extended period (check Supabase JWT expiry settings)
- [ ] Try to perform action
- [ ] **Expected**: Session should auto-refresh or prompt re-login

## Console Checks

Open browser console (F12) during all tests and check for:
- [ ] No JavaScript errors during registration
- [ ] No JavaScript errors during login
- [ ] No JavaScript errors during logout
- [ ] Supabase auth state changes logged properly
- [ ] No exposed sensitive data in console logs

## Common Issues & Solutions

### Issue: "Missing Supabase env vars" error
**Solution**: Check `.env` file has correct `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`

### Issue: Registration succeeds but no email confirmation
**Solution**: Check Supabase dashboard → Authentication → Email Auth → "Confirm email" setting

### Issue: Login succeeds but redirects to landing page
**Solution**: Check `onAuthStateChange` handler and session persistence in `supabaseClient.js`

### Issue: Google login fails or doesn't redirect back
**Solution**: 
1. Check Google OAuth credentials in Supabase dashboard
2. Verify redirect URL matches: `${window.location.origin}/dashboard`
3. Check authorized redirect URIs in Google Cloud Console

### Issue: Session lost on page refresh
**Solution**: Check `persistSession: true` in supabaseClient.js configuration

## Test Results

Date tested: _______________
Tested by: _______________

| Test Category | Status | Notes |
|--------------|--------|-------|
| Registration | ⬜ Pass / ⬜ Fail |  |
| Login | ⬜ Pass / ⬜ Fail |  |
| Google OAuth | ⬜ Pass / ⬜ Fail |  |
| Session Persistence | ⬜ Pass / ⬜ Fail |  |
| Password Reset | ⬜ Pass / ⬜ Fail |  |
| Error Handling | ⬜ Pass / ⬜ Fail |  |
| Security | ⬜ Pass / ⬜ Fail |  |

## Critical Blockers Found
(List any critical issues that prevent authentication from working)

1. 
2. 
3. 

## Recommendations
(List improvements or fixes needed)

1. 
2. 
3. 
