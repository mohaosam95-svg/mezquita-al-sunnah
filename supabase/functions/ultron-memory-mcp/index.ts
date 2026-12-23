import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { createMcpHandler, McpServer } from "npm:@modelcontextprotocol/server@^2.0.0";
import { pipeline } from "npm:@supabase/middleware@1";
import { withOAuthProtectedResource, withSupabase } from "npm:@supabase/server@1";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@^4.3.6";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_DRIVE_CLIENT_ID")!;
const GOOGLE_CLIENT_SECRET = Deno.env.get("GOOGLE_DRIVE_CLIENT_SECRET")!;
const EXCLUDED_ACCOUNT = "mohaosam95@gmail.com";
const PROVIDERS = Array.from({ length: 10 }, (_, i) => `google_drive_${i + 1}`);
const FOLDER_NAME = "OpenUltron Memory";
const FOLDER_MIME = "application/vnd.google-apps.folder";
const MAX_MEMORY_BYTES = 2 * 1024 * 1024;
const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type DriveAccount = {
  provider: string;
  email: string;
  accessToken: string;
  total: number | null;
  used: number | null;
  free: number | null;
};

const json = (value: unknown) => JSON.stringify(value);
const b64 = (value: string) =>
  Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
const toBase64 = (value: Uint8Array) =>
  btoa(String.fromCharCode(...value));
const hex = (value: ArrayBuffer) =>
  [...new Uint8Array(value)].map((n) => n.toString(16).padStart(2, "0")).join("");
const hashText = async (value: string) =>
  hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));

async function requireSuperadmin(userClient: any) {
  const { data, error } = await userClient.auth.getUser();
  if (error || !data?.user) throw new Error("Supabase user session is not valid.");
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  // app_metadata is managed by Supabase administrators and is returned by
  // Auth's verified getUser() call. Some existing superadmin accounts carry
  // this trusted role there while profiles.role still reflects an older app role.
  if (profile?.role !== "superadmin" && data.user.app_metadata?.role !== "superadmin") {
    throw new Error("Only the superadministrator can access the OpenUltron memory Drive.");
  }
  return data.user;
}

let encryptionKeyPromise: Promise<CryptoKey> | null = null;
async function encryptionKey(): Promise<CryptoKey> {
  if (!encryptionKeyPromise) {
    encryptionKeyPromise = (async () => {
      const { data, error } = await admin.rpc("get_google_drive_encryption_key");
      if (error || typeof data !== "string" || !data) {
        throw new Error("The Drive encryption key could not be read from Supabase Vault.");
      }
      const raw = b64(data);
      if (raw.length !== 32) throw new Error("The Drive encryption key is invalid.");
      return await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
    })();
  }
  return await encryptionKeyPromise;
}

async function decryptRefreshToken(ciphertext: string, iv: string): Promise<string> {
  const key = await encryptionKey();
  const clear = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: b64(iv) },
    key,
    b64(ciphertext),
  );
  return new TextDecoder().decode(clear);
}

async function driveJson(response: Response): Promise<any> {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

async function about(accessToken: string): Promise<any> {
  const response = await fetch(
    "https://www.googleapis.com/drive/v3/about?fields=user(emailAddress),storageQuota(limit,usage)",
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const data = await driveJson(response);
  if (!response.ok) throw new Error(data.error?.message || "Google Drive quota lookup failed.");
  return data;
}

async function refreshDrive(provider: string): Promise<DriveAccount | null> {
  const [{ data: connection, error: connectionError }, { data: credential, error: credentialError }] =
    await Promise.all([
      admin.from("external_storage_connections").select("*").eq("provider", provider).maybeSingle(),
      admin.from("google_drive_credentials")
        .select("refresh_token_ciphertext,refresh_token_iv")
        .eq("provider", provider)
        .maybeSingle(),
    ]);
  if (connectionError) throw connectionError;
  if (credentialError) throw credentialError;
  if (!connection || connection.status !== "connected" || !credential) return null;
  if (String(connection.connected_account || "").toLowerCase() === EXCLUDED_ACCOUNT) {
    await admin.from("external_storage_connections").update({
      status: "error",
      last_error: "Excluded Google account cannot be used for OpenUltron memory.",
      updated_at: new Date().toISOString(),
    }).eq("provider", provider);
    return null;
  }

  try {
    const refreshToken = await decryptRefreshToken(
      credential.refresh_token_ciphertext,
      credential.refresh_token_iv,
    );
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });
    const token = await driveJson(tokenResponse);
    if (!tokenResponse.ok || !token.access_token) {
      throw new Error(token.error_description || token.error || "Google token refresh failed.");
    }

    const account = await about(token.access_token);
    const email = String(account.user?.emailAddress || connection.connected_account || "")
      .trim().toLowerCase();
    if (!email || email === EXCLUDED_ACCOUNT) {
      throw new Error("This Google account is not permitted in the storage pool.");
    }
    const quota = account.storageQuota || {};
    const total = quota.limit == null ? null : Number(quota.limit);
    const used = quota.usage == null ? null : Number(quota.usage);
    const free = total == null || used == null ? null : Math.max(0, total - used);
    const { error: updateError } = await admin.from("external_storage_connections")
      .update({
        status: "connected",
        connected_account: email,
        total_bytes: total,
        used_bytes: used,
        remaining_bytes: free,
        quota_state: total == null ? "Google did not report a quota" : "Quota refreshed",
        last_sync_at: new Date().toISOString(),
        last_error: null,
        token_expires_at: new Date(Date.now() + Number(token.expires_in || 3600) * 1000).toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("provider", provider);
    if (updateError) throw updateError;
    return { provider, email, accessToken: token.access_token, total, used, free };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Drive refresh failed.";
    await admin.from("external_storage_connections").update({
      status: "expired",
      last_error: message.slice(0, 1000),
      last_sync_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq("provider", provider);
    return null;
  }
}

async function connectedPool(): Promise<DriveAccount[]> {
  const results = await Promise.all(PROVIDERS.map(async (provider) => {
    try {
      return await refreshDrive(provider);
    } catch {
      return null;
    }
  }));
  return results.filter((item): item is DriveAccount => item !== null);
}

async function poolStatus() {
  const accounts = await connectedPool();
  return {
    connected_accounts: accounts.map(({ provider, email, total, used, free }) => ({
      provider, email, total_bytes: total, used_bytes: used, free_bytes: free,
    })),
    connected_count: accounts.length,
    excluded_account_enforced: true,
  };
}

async function findFolder(accessToken: string, create: boolean): Promise<string | null> {
  const params = new URLSearchParams({
    q: `name = '${FOLDER_NAME}' and mimeType = '${FOLDER_MIME}' and trashed = false`,
    spaces: "drive",
    pageSize: "10",
    fields: "files(id,name,mimeType)",
  });
  const response = await fetch(
    "https://www.googleapis.com/drive/v3/files?" + params,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const data = await driveJson(response);
  if (!response.ok) throw new Error(data.error?.message || "Could not find the OpenUltron memory folder.");
  const existing = data.files?.[0]?.id;
  if (existing || !create) return existing || null;

  const created = await fetch("https://www.googleapis.com/drive/v3/files?fields=id,name", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: FOLDER_NAME, mimeType: FOLDER_MIME }),
  });
  const folder = await driveJson(created);
  if (!created.ok || !folder.id) {
    throw new Error(folder.error?.message || "Could not create the OpenUltron memory folder.");
  }
  return folder.id;
}

async function listFiles(accessToken: string, folderId: string): Promise<any[]> {
  const params = new URLSearchParams({
    q: `'${folderId}' in parents and trashed = false`,
    spaces: "drive",
    pageSize: "100",
    orderBy: "modifiedTime desc",
    fields: "files(id,name,mimeType,size,modifiedTime,webViewLink,parents,appProperties)",
  });
  const response = await fetch(
    "https://www.googleapis.com/drive/v3/files?" + params,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  const data = await driveJson(response);
  if (!response.ok) throw new Error(data.error?.message || "Could not list memory files.");
  return data.files || [];
}

function serverError(error: unknown) {
  return {
    isError: true,
    content: [{ type: "text" as const, text: error instanceof Error ? error.message : "Unexpected Drive error." }],
  };
}

function serverResult(value: unknown) {
  return { content: [{ type: "text" as const, text: json(value) }] };
}

function buildServer(userClient: any) {
  const server = new McpServer({ name: "ultron-memory-drive", version: "1.0.0" });

  server.registerTool(
    "drive_pool_status",
    {
      title: "Google Drive pool status",
      description: "Use this to inspect the existing four-account Google Drive pool, current quotas and connected accounts. Never create a replacement pool.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        await requireSuperadmin(userClient);
        return serverResult(await poolStatus());
      } catch (error) {
        return serverError(error);
      }
    },
  );

  server.registerTool(
    "drive_memory_list",
    {
      title: "List OpenUltron memory files",
      description: "Use this to list files stored in the dedicated OpenUltron Memory folder across the user's existing connected Drive accounts.",
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    async () => {
      try {
        await requireSuperadmin(userClient);
        const accounts = await connectedPool();
        const results = await Promise.all(accounts.map(async (account) => {
          const folderId = await findFolder(account.accessToken, false);
          if (!folderId) return [];
          const files = await listFiles(account.accessToken, folderId);
          return files.map((file) => ({
            provider: account.provider,
            account: account.email,
            id: file.id,
            name: file.name,
            mime_type: file.mimeType,
            size_bytes: file.size ? Number(file.size) : null,
            modified_at: file.modifiedTime,
            web_view_link: file.webViewLink || null,
          }));
        }));
        return serverResult(results.flat());
      } catch (error) {
        return serverError(error);
      }
    },
  );

  server.registerTool(
    "drive_memory_read",
    {
      title: "Read an OpenUltron memory file",
      description: "Use this to read a file from the dedicated OpenUltron Memory folder. The file must belong to the specified connected Drive account and folder.",
      inputSchema: z.object({
        provider: z.string().regex(/^google_drive_(?:[1-9]|10)$/),
        file_id: z.string().min(1).max(256),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ provider, file_id }) => {
      try {
        await requireSuperadmin(userClient);
        const account = await refreshDrive(provider);
        if (!account) throw new Error("The selected Drive account is not connected.");
        const folderId = await findFolder(account.accessToken, false);
        if (!folderId) throw new Error("The OpenUltron memory folder does not exist in this account.");
        const metadataResponse = await fetch(
          "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(file_id) +
            "?fields=id,name,mimeType,size,parents,modifiedTime",
          { headers: { Authorization: `Bearer ${account.accessToken}` } },
        );
        const metadata = await driveJson(metadataResponse);
        if (!metadataResponse.ok || !(metadata.parents || []).includes(folderId)) {
          throw new Error("The requested file is not inside the dedicated OpenUltron memory folder.");
        }
        const size = Number(metadata.size || 0);
        if (size > MAX_MEMORY_BYTES) throw new Error("The requested memory file exceeds the 2 MiB read limit.");
        const response = await fetch(
          "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(file_id) + "?alt=media",
          { headers: { Authorization: `Bearer ${account.accessToken}` } },
        );
        if (!response.ok) throw new Error("Google Drive could not download the memory file.");
        return serverResult({
          provider,
          account: account.email,
          file_id,
          name: metadata.name,
          mime_type: metadata.mimeType,
          content: await response.text(),
        });
      } catch (error) {
        return serverError(error);
      }
    },
  );

  server.registerTool(
    "drive_memory_archive",
    {
      title: "Archive memory in Google Drive",
      description: "Use this to append an immutable snapshot or document to the dedicated OpenUltron Memory folder. The file is stored in the connected account with the most free space. Never archive credentials, tokens, passwords or raw private conversations.",
      inputSchema: z.object({
        file_name: z.string().min(1).max(180),
        content: z.string().min(1).max(MAX_MEMORY_BYTES),
        summary: z.string().min(1).max(200),
      }),
    },
    async ({ file_name, content, summary }) => {
      try {
        await requireSuperadmin(userClient);
        if (new TextEncoder().encode(content).length > MAX_MEMORY_BYTES) {
          throw new Error("Memory archives are limited to 2 MiB.");
        }
        const secretPatterns = [
          /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/,
          /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
          /\bAIza[0-9A-Za-z_-]{30,}\b/,
          /\bsk-[A-Za-z0-9_-]{24,}\b/,
          /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
          /SUPABASE_SERVICE_ROLE_KEY\s*=\s*\S+/i,
        ];
        if (secretPatterns.some((pattern) => pattern.test(content))) {
          throw new Error("The archive appears to contain a credential or private key.");
        }
        const safeName = file_name.replace(/[^\p{L}\p{N}._ -]/gu, "_").trim();
        if (!safeName || safeName === "." || safeName === "..") {
          throw new Error("The memory file name is invalid.");
        }
        const accounts = (await connectedPool())
          .filter((account) => account.free === null || account.free >= content.length + 5 * 1024 * 1024)
          .sort((a, b) => (b.free ?? Number.MAX_SAFE_INTEGER) - (a.free ?? Number.MAX_SAFE_INTEGER));
        const account = accounts[0];
        if (!account) throw new Error("No connected Drive account has enough available capacity.");
        const folderId = await findFolder(account.accessToken, true);
        if (!folderId) throw new Error("Could not prepare the OpenUltron memory folder.");
        const sha256 = await hashText(content);
        const name = `${new Date().toISOString().replace(/[:.]/g, "-")}-${safeName}`;
        const metadata = {
          name,
          mimeType: safeName.endsWith(".md") ? "text/markdown" : "application/json",
          parents: [folderId],
          appProperties: { managed_by: "openultron", sha256, summary: summary.slice(0, 100) },
        };
        const boundary = "ultron_" + crypto.randomUUID().replaceAll("-", "");
        const body = new Blob([
          `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
          JSON.stringify(metadata),
          `\r\n--${boundary}\r\nContent-Type: ${metadata.mimeType}; charset=UTF-8\r\n\r\n`,
          content,
          `\r\n--${boundary}--`,
        ]);
        const upload = await fetch(
          "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${account.accessToken}`,
              "Content-Type": `multipart/related; boundary=${boundary}`,
            },
            body,
          },
        );
        const file = await driveJson(upload);
        if (!upload.ok || !file.id) {
          throw new Error(file.error?.message || "Google Drive rejected the memory archive.");
        }
        const refreshed = await about(account.accessToken);
        const quota = refreshed.storageQuota || {};
        const total = quota.limit == null ? null : Number(quota.limit);
        const used = quota.usage == null ? null : Number(quota.usage);
        await admin.from("external_storage_connections").update({
          total_bytes: total,
          used_bytes: used,
          remaining_bytes: total === null || used === null ? null : Math.max(0, total - used),
          last_sync_at: new Date().toISOString(),
          last_error: null,
          updated_at: new Date().toISOString(),
        }).eq("provider", account.provider);
        return serverResult({
          archived: true,
          provider: account.provider,
          account: account.email,
          file_id: file.id,
          file_name: file.name,
          size_bytes: Number(file.size || content.length),
          sha256,
          web_view_link: file.webViewLink || null,
          summary,
        });
      } catch (error) {
        return serverError(error);
      }
    },
  );

  return server;
}

Deno.serve(
  pipeline(
    [withOAuthProtectedResource(), withSupabase({ auth: "user" })],
    async (request, { supabase }) => {
      const handler = createMcpHandler(() => buildServer(supabase));
      return await handler.fetch(request);
    },
  ),
);
