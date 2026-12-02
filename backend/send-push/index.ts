// supabase/functions/send-push/index.ts
//
// Sends an app push notification (Firebase Cloud Messaging, HTTP v1 API)
// to StampBook Android devices. Admin only.
//
// Request body:
//   { title, body, audience: 'all' | 'active' | 'user', user_id?, screen?, save_in_app? }
//   - audience 'user' needs user_id (sends to that one user's devices)
//   - screen: app screen to open when the notification is tapped (e.g. 'notifications')
//   - save_in_app: also add it to the in-app Notifications list (broadcasts table).
//     Ignored for a single user, because broadcasts are visible to everyone.
//
// Secrets:
//   FCM_SERVICE_ACCOUNT - the full Firebase service account JSON (Project settings >
//                         Service accounts > Generate new private key), pasted as-is.
// SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY are provided by the runtime.
//
// Tokens that FCM reports as dead (app uninstalled, etc.) are deleted automatically.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

function b64url(input: ArrayBuffer | string) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

type ServiceAccount = { project_id: string; client_email: string; private_key: string; token_uri?: string };

async function getAccessToken(sa: ServiceAccount): Promise<string> {
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    "pkcs8",
    der,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const tokenUri = sa.token_uri || "https://oauth2.googleapis.com/token";
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: tokenUri,
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = `${header}.${claims}`;
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const assertion = `${unsigned}.${b64url(sig)}`;

  const resp = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const data = await resp.json();
  if (!resp.ok || !data.access_token) {
    throw new Error("Google auth failed: " + (data.error_description || data.error || resp.status));
  }
  return data.access_token;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing authorization" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await callerClient.auth.getUser();
    if (userErr || !user) return json({ error: "Not authenticated" }, 401);

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: callerProfile } = await admin.from("profiles").select("role").eq("id", user.id).single();
    if (!callerProfile || callerProfile.role !== "admin") return json({ error: "Not authorized" }, 403);

    const input = await req.json();
    const title = String(input.title || "").trim().slice(0, 100);
    const body = String(input.body || "").trim().slice(0, 1000);
    const audience = String(input.audience || "all");
    const targetUserId = input.user_id ? String(input.user_id) : null;
    const screen = /^[a-z0-9-]{1,40}$/.test(String(input.screen || "")) ? String(input.screen) : "";
    const saveInApp = input.save_in_app !== false;

    if (!title || !body) return json({ error: "Title and message are required" }, 400);
    if (!["all", "active", "user"].includes(audience)) return json({ error: "Invalid audience" }, 400);
    if (audience === "user" && !targetUserId) return json({ error: "user_id is required" }, 400);

    const saRaw = Deno.env.get("FCM_SERVICE_ACCOUNT");
    if (!saRaw) {
      return json({ error: "FCM_SERVICE_ACCOUNT secret is not set in Supabase (Edge Functions > Secrets)." }, 500);
    }
    let sa: ServiceAccount;
    try {
      sa = JSON.parse(saRaw);
    } catch {
      return json({ error: "FCM_SERVICE_ACCOUNT is not valid JSON. Paste the whole service account file." }, 500);
    }

    // Recipients
    let tokenQuery = admin.from("push_tokens").select("token, user_id");
    if (audience === "user") tokenQuery = tokenQuery.eq("user_id", targetUserId!);
    const { data: tokenRows, error: tokErr } = await tokenQuery;
    if (tokErr) return json({ error: tokErr.message }, 500);
    let rows = tokenRows || [];
    if (audience === "active" && rows.length) {
      const { data: suspended } = await admin.from("profiles").select("id").eq("is_active", false);
      const blocked = new Set((suspended || []).map((p) => p.id));
      rows = rows.filter((r) => !blocked.has(r.user_id));
    }

    let success = 0;
    let failed = 0;
    const deadTokens: string[] = [];
    let lastError = "";

    if (rows.length) {
      const accessToken = await getAccessToken(sa);
      const url = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
      const sendOne = async (token: string) => {
        const resp = await fetch(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            message: {
              token,
              notification: { title, body },
              data: { screen, title, body },
              android: {
                priority: "HIGH",
                notification: { channel_id: "stampbook_sound", sound: "stampbook_notify" },
              },
            },
          }),
        });
        if (resp.ok) { success++; return; }
        failed++;
        let err: any = {};
        try { err = (await resp.json()).error || {}; } catch { /* ignore */ }
        const codes = (err.details || []).map((d: any) => d.errorCode).filter(Boolean);
        lastError = err.message || `HTTP ${resp.status}`;
        if (
          resp.status === 404 || codes.includes("UNREGISTERED") ||
          (resp.status === 400 && /registration token/i.test(err.message || ""))
        ) deadTokens.push(token);
      };
      // Send in parallel batches of 25
      for (let i = 0; i < rows.length; i += 25) {
        await Promise.all(rows.slice(i, i + 25).map((r) => sendOne(r.token)));
      }
      if (deadTokens.length) await admin.from("push_tokens").delete().in("token", deadTokens);
    }

    if (saveInApp && audience !== "user") {
      await admin.from("broadcasts").insert({ title, body, created_by: user.id });
    }

    await admin.from("push_broadcasts").insert({
      title, body, audience,
      target_user_id: audience === "user" ? targetUserId : null,
      screen: screen || null,
      device_count: rows.length,
      success_count: success,
      failure_count: failed,
      created_by: user.id,
    });
    await admin.from("admin_audit_log").insert({
      admin_id: user.id,
      action: "push_sent",
      target_user_id: audience === "user" ? targetUserId : null,
      detail: { title, audience, devices: rows.length, success, failed },
    });

    return json({
      devices: rows.length,
      success,
      failed,
      removed: deadTokens.length,
      error: success === 0 && failed > 0 ? lastError : undefined,
    });
  } catch (e) {
    return json({ error: String(e instanceof Error ? e.message : e) }, 500);
  }
});
