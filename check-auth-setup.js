#!/usr/bin/env node

/**
 * Authentication Setup Diagnostic Script
 * Run with: node check-auth-setup.js
 * 
 * This script checks if your authentication system is properly configured
 * without requiring you to start the dev server.
 */

import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🔍 Smart Billing Desk - Authentication Setup Check\n');
console.log('='.repeat(60));

let issuesFound = 0;
let warningsFound = 0;

// Check 1: .env file exists
console.log('\n📁 Checking .env file...');
const envPath = join(__dirname, '.env');
if (!existsSync(envPath)) {
  console.log('  ❌ CRITICAL: .env file not found!');
  console.log('     → Copy .env.example to .env and fill in your values');
  issuesFound++;
} else {
  console.log('  ✅ .env file exists');
  
  // Read and parse .env
  const envContent = readFileSync(envPath, 'utf-8');
  
  // Check Supabase URL
  const supabaseUrlMatch = envContent.match(/VITE_SUPABASE_URL=(.+)/);
  if (!supabaseUrlMatch) {
    console.log('  ❌ VITE_SUPABASE_URL not found in .env');
    issuesFound++;
  } else {
    const url = supabaseUrlMatch[1].trim();
    if (url.includes('your-project') || url.includes('example') || url === '') {
      console.log('  ⚠️  VITE_SUPABASE_URL appears to be a placeholder');
      console.log('     Current value:', url);
      console.log('     → Get your URL from: https://supabase.com/dashboard');
      warningsFound++;
    } else {
      console.log('  ✅ VITE_SUPABASE_URL is configured');
      console.log('     Value:', url);
    }
  }
  
  // Check Supabase Anon Key
  const supabaseKeyMatch = envContent.match(/VITE_SUPABASE_ANON_KEY=(.+)/);
  if (!supabaseKeyMatch) {
    console.log('  ❌ VITE_SUPABASE_ANON_KEY not found in .env');
    issuesFound++;
  } else {
    const key = supabaseKeyMatch[1].trim();
    if (key.includes('your-anon') || key.includes('example') || key === '') {
      console.log('  ⚠️  VITE_SUPABASE_ANON_KEY appears to be a placeholder');
      console.log('     Current value:', key.substring(0, 20) + '...');
      console.log('     → Get your key from: https://supabase.com/dashboard');
      warningsFound++;
    } else {
      console.log('  ✅ VITE_SUPABASE_ANON_KEY is configured');
      console.log('     Value:', key.substring(0, 20) + '... (' + key.length + ' chars)');
    }
  }
}

// Check 2: Auth utility file
console.log('\n🔐 Checking auth.js...');
const authPath = join(__dirname, 'src', 'utils', 'auth.js');
if (!existsSync(authPath)) {
  console.log('  ❌ CRITICAL: src/utils/auth.js not found!');
  issuesFound++;
} else {
  console.log('  ✅ auth.js exists');
  const authContent = readFileSync(authPath, 'utf-8');
  
  // Check for key functions
  const requiredFunctions = [
    'registerUser',
    'loginUser',
    'getAuthenticatedUser',
    'logoutUser',
    'loginWithGoogle'
  ];
  
  requiredFunctions.forEach(fn => {
    if (authContent.includes(`export async function ${fn}`) || 
        authContent.includes(`export function ${fn}`)) {
      console.log(`  ✅ ${fn}() function found`);
    } else {
      console.log(`  ❌ ${fn}() function missing`);
      issuesFound++;
    }
  });
}

// Check 3: Supabase client
console.log('\n🔌 Checking supabaseClient.js...');
const clientPath = join(__dirname, 'src', 'utils', 'supabaseClient.js');
if (!existsSync(clientPath)) {
  console.log('  ❌ CRITICAL: src/utils/supabaseClient.js not found!');
  issuesFound++;
} else {
  console.log('  ✅ supabaseClient.js exists');
  const clientContent = readFileSync(clientPath, 'utf-8');
  
  // Check configuration
  if (clientContent.includes('persistSession: true')) {
    console.log('  ✅ Session persistence enabled');
  } else {
    console.log('  ⚠️  Session persistence not explicitly enabled');
    warningsFound++;
  }
  
  if (clientContent.includes('autoRefreshToken: true')) {
    console.log('  ✅ Token auto-refresh enabled');
  } else {
    console.log('  ⚠️  Token auto-refresh not explicitly enabled');
    warningsFound++;
  }
  
  if (clientContent.includes('detectSessionInUrl: true')) {
    console.log('  ✅ OAuth URL detection enabled');
  } else {
    console.log('  ⚠️  OAuth URL detection not explicitly enabled');
    warningsFound++;
  }
}

// Check 4: Login component
console.log('\n📱 Checking LoginPage.jsx...');
const loginPath = join(__dirname, 'src', 'components', 'LoginPage.jsx');
if (!existsSync(loginPath)) {
  console.log('  ❌ CRITICAL: src/components/LoginPage.jsx not found!');
  issuesFound++;
} else {
  console.log('  ✅ LoginPage.jsx exists');
  const loginContent = readFileSync(loginPath, 'utf-8');
  
  if (loginContent.includes('onLogin')) {
    console.log('  ✅ onLogin handler present');
  }
  if (loginContent.includes('onGoogleLogin')) {
    console.log('  ✅ Google login handler present');
  }
  if (loginContent.includes('type="email"')) {
    console.log('  ✅ Email field configured');
  }
  if (loginContent.includes('type="password"') || loginContent.includes('type={showPassword')) {
    console.log('  ✅ Password field configured');
  }
}

// Check 5: Register component
console.log('\n📝 Checking RegisterPage.jsx...');
const registerPath = join(__dirname, 'src', 'components', 'RegisterPage.jsx');
if (!existsSync(registerPath)) {
  console.log('  ❌ CRITICAL: src/components/RegisterPage.jsx not found!');
  issuesFound++;
} else {
  console.log('  ✅ RegisterPage.jsx exists');
  const registerContent = readFileSync(registerPath, 'utf-8');
  
  if (registerContent.includes('onRegister')) {
    console.log('  ✅ onRegister handler present');
  }
  if (registerContent.includes('confirmPassword')) {
    console.log('  ✅ Password confirmation field present');
  }
}

// Check 6: Package dependencies
console.log('\n📦 Checking package.json...');
const packagePath = join(__dirname, 'package.json');
if (!existsSync(packagePath)) {
  console.log('  ❌ CRITICAL: package.json not found!');
  issuesFound++;
} else {
  const packageJson = JSON.parse(readFileSync(packagePath, 'utf-8'));
  
  if (packageJson.dependencies['@supabase/supabase-js']) {
    console.log('  ✅ @supabase/supabase-js installed:', packageJson.dependencies['@supabase/supabase-js']);
  } else {
    console.log('  ❌ @supabase/supabase-js not found in dependencies');
    issuesFound++;
  }
  
  if (packageJson.dependencies['react']) {
    console.log('  ✅ React installed:', packageJson.dependencies['react']);
  }
}

// Check 7: node_modules
console.log('\n📚 Checking node_modules...');
const nodeModulesPath = join(__dirname, 'node_modules');
if (!existsSync(nodeModulesPath)) {
  console.log('  ⚠️  node_modules not found');
  console.log('     → Run: npm install');
  warningsFound++;
} else {
  console.log('  ✅ node_modules exists');
  
  const supabasePath = join(nodeModulesPath, '@supabase', 'supabase-js');
  if (existsSync(supabasePath)) {
    console.log('  ✅ Supabase JS library installed');
  } else {
    console.log('  ⚠️  Supabase JS library not found in node_modules');
    console.log('     → Run: npm install');
    warningsFound++;
  }
}

// Summary
console.log('\n' + '='.repeat(60));
console.log('\n📊 Summary:\n');

if (issuesFound === 0 && warningsFound === 0) {
  console.log('  🎉 Perfect! Your authentication setup looks great!');
  console.log('\n  Next steps:');
  console.log('  1. Run: npm run dev');
  console.log('  2. Open: http://localhost:5173');
  console.log('  3. Test registration and login');
  console.log('  4. Use AUTH_TEST_CHECKLIST.md for thorough testing');
} else {
  if (issuesFound > 0) {
    console.log(`${issuesFound} critical issue(s) found`);
    console.log('→ Fix these issues before running the app');
  }
  if (warningsFound > 0) {
    console.log(`  ⚠️  ${warningsFound} warning(s) found`);
    console.log('     → App may work but these should be addressed');
  }
}

console.log('\n📖 For detailed analysis, see: AUTH_ANALYSIS_REPORT.md');
console.log('📋 For testing guide, see: AUTH_TEST_CHECKLIST.md\n');

process.exit(issuesFound > 0 ? 1 : 0);
