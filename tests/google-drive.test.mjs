// Google Drive integration: OAuth state security + upload/folder logic (fake Drive client).
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.GOOGLE_CLIENT_ID ||= "test-client.apps.googleusercontent.com";
process.env.GOOGLE_CLIENT_SECRET ||= "test-secret";
process.env.VITE_SUPABASE_URL ||= "https://example.supabase.co";
process.env.SUPABASE_SERVICE_ROLE_KEY ||= "service-role-test";

const { signState, verifyState, getAuthUrl, resolveRedirectUri } = await import("../backend/config/googleOAuth.js");
const { ensureFolderPath, uploadFileToDrive, safeName, ROOT_FOLDER_NAME } = await import("../backend/services/googleDriveService.js");

test("OAuth state is signed, tamper-proof and expires", () => {
  const s = signState({ userId: "user-1", companyId: "profile-a", origin: "http://localhost:5173" });
  assert.equal(verifyState(s).userId, "user-1");
  // Forging another user's id invalidates the signature
  const [body, sig] = s.split(".");
  const forgedBody = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url")), userId: "victim" })).toString("base64url");
  assert.equal(verifyState(`${forgedBody}.${sig}`), null);
  // The old unsigned format is rejected
  assert.equal(verifyState(Buffer.from(JSON.stringify({ userId: "victim" })).toString("base64")), null);
  assert.equal(verifyState(undefined), null);
  // Expired
  const realNow = Date.now;
  Date.now = () => realNow() + 16 * 60 * 1000;
  try { assert.equal(verifyState(s), null); } finally { Date.now = realNow; }
});

test("auth URL requests offline access, consent and drive.file only", () => {
  const url = new URL(getAuthUrl(signState({ userId: "u" }), "http://localhost:5173/api/auth/google/callback"));
  assert.equal(url.searchParams.get("access_type"), "offline");
  assert.equal(url.searchParams.get("prompt"), "consent");
  assert.match(url.searchParams.get("scope"), /drive\.file/);
  assert.doesNotMatch(url.searchParams.get("scope"), /auth\/drive(\s|$)/); // never full-drive scope
  assert.equal(url.searchParams.get("redirect_uri"), "http://localhost:5173/api/auth/google/callback");
});

test("redirect URI: explicit env wins, otherwise derived from the app origin", () => {
  const saved = process.env.GOOGLE_REDIRECT_URI;
  delete process.env.GOOGLE_REDIRECT_URI;
  assert.equal(resolveRedirectUri("https://www.smartbillingdesk.com"), "https://www.smartbillingdesk.com/api/auth/google/callback");
  process.env.GOOGLE_REDIRECT_URI = "http://localhost:4000/api/auth/google/callback";
  assert.equal(resolveRedirectUri("https://x.test"), "http://localhost:4000/api/auth/google/callback");
  if (saved === undefined) delete process.env.GOOGLE_REDIRECT_URI; else process.env.GOOGLE_REDIRECT_URI = saved;
});

// ── Fake Drive v3 client ──
function makeDrive() {
  const store = [];
  let n = 0;
  const api = {
    store,
    files: {
      list: async ({ q }) => ({ data: { files: store.filter((f) => {
        const name = /name='([^']*)'/.exec(q)?.[1];
        const parent = /'([^']+)' in parents/.exec(q)?.[1];
        const folderOnly = q.includes("mimeType='application/vnd.google-apps.folder'");
        const docId = /value='([^']*)'/.exec(q)?.[1];
        if (folderOnly && f.mimeType !== "application/vnd.google-apps.folder") return false;
        if (name && f.name !== name) return false;
        if (parent && (f.parents?.[0] || "root") !== parent) return false;
        if (docId && f.appProperties?.sbdDocId !== docId) return false;
        return true;
      }).map((f) => ({ id: f.id, name: f.name })) } }),
      create: async ({ requestBody }) => {
        const f = { id: `f${++n}`, ...requestBody, parents: requestBody.parents || ["root"], versions: 1 };
        store.push(f);
        return { data: { id: f.id, name: f.name, webViewLink: `https://drive/${f.id}` } };
      },
      update: async ({ fileId, requestBody }) => {
        const f = store.find((x) => x.id === fileId);
        Object.assign(f, requestBody); f.versions += 1;
        return { data: { id: f.id, name: f.name, webViewLink: `https://drive/${f.id}` } };
      },
    },
  };
  return api;
}

test("folders are created once and reused", async () => {
  const drive = makeDrive();
  const a = await ensureFolderPath(drive, ["Acme LLC", "Invoices", "2026"]);
  const b = await ensureFolderPath(drive, ["Acme LLC", "Invoices", "2026"]);
  assert.equal(a, b);
  assert.equal(drive.store.filter((f) => f.mimeType === "application/vnd.google-apps.folder").length, 4);
  assert.ok(drive.store.some((f) => f.name === ROOT_FOLDER_NAME));
});

test("re-uploading the same document replaces it instead of duplicating", async () => {
  const drive = makeDrive();
  const args = { folderSegments: ["Acme", "Invoices", "2026"], fileName: "INV-1_Acme.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test"), docId: "INV-1" };
  const first = await uploadFileToDrive(drive, args);
  const second = await uploadFileToDrive(drive, args);
  assert.equal(first.updated, false);
  assert.equal(second.updated, true);
  assert.equal(second.id, first.id);
  assert.equal(drive.store.filter((f) => f.mimeType !== "application/vnd.google-apps.folder").length, 1);
  const other = await uploadFileToDrive(drive, { ...args, docId: "INV-2", fileName: "INV-2.pdf" });
  assert.notEqual(other.id, first.id);
});

test("unsafe characters are removed from Drive names", () => {
  assert.equal(safeName("DD-001-2026/27"), "DD-001-2026-27");
  assert.equal(safeName("  "), "Untitled");
});
