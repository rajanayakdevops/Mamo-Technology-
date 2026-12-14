#!/bin/bash
# ─────────────────────────────────────────────
# test-google-drive.sh
# Quick test script for Google Drive integration
# ─────────────────────────────────────────────

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
API_URL="http://localhost:4000"
JWT_TOKEN="${SUPABASE_JWT_TOKEN:-}"
COMPANY_ID="${COMPANY_ID:-default}"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Google Drive Integration Test Script"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check if JWT token is provided
if [ -z "$JWT_TOKEN" ]; then
  echo -e "${RED}❌ Error: JWT token not provided${NC}"
  echo ""
  echo "Usage:"
  echo "  export SUPABASE_JWT_TOKEN='your-jwt-token'"
  echo "  ./test-google-drive.sh"
  echo ""
  echo "Or:"
  echo "  SUPABASE_JWT_TOKEN='your-jwt-token' ./test-google-drive.sh"
  echo ""
  exit 1
fi

echo -e "${YELLOW}Configuration:${NC}"
echo "  API URL: $API_URL"
echo "  Company ID: $COMPANY_ID"
echo "  JWT Token: ${JWT_TOKEN:0:20}..."
echo ""

# Test 1: Health Check
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test 1: Health Check"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
RESPONSE=$(curl -s "$API_URL/api/health")
if echo "$RESPONSE" | grep -q '"ok":true'; then
  echo -e "${GREEN}✅ Server is running${NC}"
else
  echo -e "${RED}❌ Server is not responding${NC}"
  echo "Response: $RESPONSE"
  exit 1
fi
echo ""

# Test 2: Get Connection Status
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test 2: Get Connection Status"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
RESPONSE=$(curl -s -X GET "$API_URL/api/google-drive/status" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "x-company-id: $COMPANY_ID")

echo "Response:"
echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"

if echo "$RESPONSE" | grep -q '"success":true'; then
  echo -e "${GREEN}✅ Status endpoint working${NC}"
  
  if echo "$RESPONSE" | grep -q '"connected":true'; then
    echo -e "${GREEN}✅ Google Drive is connected${NC}"
    EMAIL=$(echo "$RESPONSE" | jq -r '.data.email' 2>/dev/null)
    echo "   Connected account: $EMAIL"
  else
    echo -e "${YELLOW}⚠️  Google Drive not connected yet${NC}"
  fi
else
  echo -e "${RED}❌ Status check failed${NC}"
fi
echo ""

# Test 3: Initiate OAuth Flow
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test 3: Initiate OAuth Flow"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
RESPONSE=$(curl -s -X GET "$API_URL/api/auth/google" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "x-company-id: $COMPANY_ID")

echo "Response:"
echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"

if echo "$RESPONSE" | grep -q '"success":true'; then
  echo -e "${GREEN}✅ OAuth initiation working${NC}"
  
  AUTH_URL=$(echo "$RESPONSE" | jq -r '.authUrl' 2>/dev/null)
  if [ -n "$AUTH_URL" ] && [ "$AUTH_URL" != "null" ]; then
    echo ""
    echo -e "${YELLOW}📋 To connect Google Drive:${NC}"
    echo "   1. Open this URL in your browser:"
    echo "   $AUTH_URL"
    echo ""
    echo "   2. Authorize the app"
    echo "   3. You'll be redirected back to your app"
    echo "   4. Run this script again to verify connection"
  fi
else
  echo -e "${RED}❌ OAuth initiation failed${NC}"
fi
echo ""

# Test 4: Verify Table Exists (if psql is available)
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test 4: Database Table Check"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "${YELLOW}ℹ️  Check Supabase dashboard to verify:${NC}"
echo "   - Table 'google_drive_tokens' exists"
echo "   - Has columns: user_id, company_id, access_token, refresh_token"
echo "   - RLS is enabled"
echo ""

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Summary"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "${GREEN}✅ Tests completed${NC}"
echo ""
echo "Next steps:"
echo "  1. If not connected, open the OAuth URL above"
echo "  2. Complete authorization in browser"
echo "  3. Run this script again to verify"
echo "  4. Check GOOGLE_DRIVE_CHECKLIST.md for full testing"
echo ""
