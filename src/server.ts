import https from "https";
import fs from "fs";
import path from "path";
import { URL } from "url";
import { Config } from "./config";

const OAUTH_KEYS = new Set([
  "code",
  "token",
  "access_token",
  "refresh_token",
  "id_token",
  "error",
  "error_description",
  "state",
  "scope",
]);

const PARAM_DESCRIPTIONS: Record<string, string> = {
  code: "Authorization code — exchange this server-side for an access token",
  access_token: "Access token — use this to authenticate API requests",
  refresh_token: "Refresh token — use this to obtain a new access token when it expires",
  id_token: "ID token (JWT) — contains identity claims about the authenticated user",
  state: "State parameter — should match the value you sent to prevent CSRF attacks",
  scope: "Granted scopes — the permissions the user authorized",
  error: "Error code — the authorization server returned an error",
  error_description: "Error description — human-readable explanation of the error",
  token_type: "Token type — typically \"Bearer\"",
  expires_in: "Expiry — number of seconds until the access token expires",
};

export function startServer(config: Config): void {
  const certPath = path.resolve(process.cwd(), config.certPath);
  const keyPath = path.resolve(process.cwd(), config.keyPath);

  const serverOptions = {
    cert: fs.readFileSync(certPath),
    key: fs.readFileSync(keyPath),
  };

  const server = https.createServer(serverOptions, (req, res) => {
    const rawUrl = req.url ?? "/";
    // Use a dummy base so URL can parse relative paths
    const parsedUrl = new URL(rawUrl, "https://localhost");
    const params: Record<string, string> = {};
    parsedUrl.searchParams.forEach((value, key) => {
      params[key] = value;
    });

    const isOAuthRedirect = Object.keys(params).some((k) => OAUTH_KEYS.has(k));
    const body = isOAuthRedirect
      ? renderCredentialsPage(params)
      : renderWelcomePage(config.redirectUri);

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(body);
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      console.error("Error: Port 8443 is already in use");
      process.exit(1);
    }
    throw err;
  });

  server.listen(8443, "0.0.0.0");
}

export function renderWelcomePage(redirectUri: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OAuth Redirect Catcher</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #f0f4f8;
      color: #1a202c;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 2rem;
    }
    .card {
      background: #ffffff;
      border-radius: 12px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.10);
      max-width: 640px;
      width: 100%;
      padding: 2.5rem 2.5rem 2rem;
    }
    .badge {
      display: inline-block;
      background: #ebf4ff;
      color: #2b6cb0;
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 0.25rem 0.75rem;
      border-radius: 999px;
      margin-bottom: 1.25rem;
    }
    h1 {
      font-size: 1.6rem;
      font-weight: 700;
      color: #1a202c;
      margin-bottom: 0.75rem;
    }
    .subtitle {
      font-size: 1rem;
      color: #4a5568;
      line-height: 1.6;
      margin-bottom: 2rem;
    }
    .section-label {
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #718096;
      margin-bottom: 0.5rem;
    }
    .uri-box {
      background: #f7fafc;
      border: 2px solid #4299e1;
      border-radius: 8px;
      padding: 1rem 1.25rem;
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
      font-size: 0.95rem;
      color: #2b6cb0;
      word-break: break-all;
      margin-bottom: 2rem;
      user-select: all;
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .uri-text {
      flex: 1;
      word-break: break-all;
    }
    .copy-btn {
      flex-shrink: 0;
      background: none;
      border: none;
      cursor: pointer;
      padding: 0.25rem;
      color: #4299e1;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: color 0.15s, background 0.15s;
    }
    .copy-btn:hover {
      color: #2b6cb0;
      background: #bee3f8;
    }
    .copy-btn.copied {
      color: #38a169;
    }
    .steps {
      list-style: none;
      counter-reset: steps;
    }
    .steps li {
      counter-increment: steps;
      display: flex;
      align-items: flex-start;
      gap: 0.875rem;
      padding: 0.625rem 0;
      font-size: 0.95rem;
      color: #4a5568;
      line-height: 1.5;
    }
    .steps li::before {
      content: counter(steps);
      flex-shrink: 0;
      width: 1.6rem;
      height: 1.6rem;
      background: #4299e1;
      color: #fff;
      font-size: 0.75rem;
      font-weight: 700;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: 0.1rem;
    }
    .footer {
      margin-top: 2rem;
      padding-top: 1.25rem;
      border-top: 1px solid #e2e8f0;
      font-size: 0.8rem;
      color: #a0aec0;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">OAuth Redirect Catcher</div>
    <h1>Your local HTTPS redirect endpoint is ready</h1>
    <p class="subtitle">
      This tool runs a trusted local HTTPS server on your machine that catches OAuth redirect
      callbacks during CLI development — no public tunnel or hosted server needed.
    </p>

    <div class="section-label">Redirect URI — paste this into your OAuth app config</div>
    <div class="uri-box">
      <span class="uri-text">${escapeHtml(redirectUri)}</span>
      <button class="copy-btn" id="copyBtn" title="Copy to clipboard">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
      </button>
    </div>

    <div class="section-label">How it works</div>
    <ol class="steps">
      <li>Paste the redirect URI above into your OAuth application's allowed redirect URIs.</li>
      <li>Start your OAuth flow as normal — your browser will open the provider's login page.</li>
      <li>After you authorize, the provider redirects back here with your credentials.</li>
      <li>This page reloads and displays your tokens so you can copy them into your CLI tool.</li>
    </ol>

    <div class="footer">
      Running locally &mdash; your credentials never leave this machine.
    </div>
  </div>
  <script>
    var REDIRECT_URI = ${JSON.stringify(redirectUri)};
    var copyBtn = document.getElementById('copyBtn');
    var iconCopy = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
    var iconCheck = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    copyBtn.addEventListener('click', function() {
      navigator.clipboard.writeText(REDIRECT_URI).then(function() {
        copyBtn.classList.add('copied');
        copyBtn.innerHTML = iconCheck;
        setTimeout(function() {
          copyBtn.classList.remove('copied');
          copyBtn.innerHTML = iconCopy;
        }, 2000);
      });
    });
  </script>
</body>
</html>`;
}

export function renderCredentialsPage(params: Record<string, string>): string {
  const knownRows = Object.entries(params)
    .map(([key, value]) => {
      const description = PARAM_DESCRIPTIONS[key] ?? null;
      return `
    <div class="param-row">
      <div class="param-key">${escapeHtml(key)}</div>
      ${description ? `<div class="param-desc">${escapeHtml(description)}</div>` : ""}
      <div class="param-value">${escapeHtml(value)}</div>
    </div>`;
    })
    .join("");

  const rawJson = JSON.stringify(params, null, 2);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OAuth Credentials Received</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #f0f4f8;
      color: #1a202c;
      min-height: 100vh;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 2rem;
    }
    .card {
      background: #ffffff;
      border-radius: 12px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.10);
      max-width: 720px;
      width: 100%;
      padding: 2.5rem 2.5rem 2rem;
    }
    .banner {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      background: #f0fff4;
      border: 1px solid #9ae6b4;
      border-radius: 8px;
      padding: 1rem 1.25rem;
      margin-bottom: 2rem;
    }
    .banner-icon {
      font-size: 1.5rem;
      line-height: 1;
    }
    .banner-text {
      font-size: 1.1rem;
      font-weight: 700;
      color: #276749;
    }
    .section-label {
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #718096;
      margin-bottom: 1rem;
    }
    .params {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
      margin-bottom: 2rem;
    }
    .param-row {
      padding: 0.875rem 1.125rem;
      border-bottom: 1px solid #e2e8f0;
    }
    .param-row:last-child {
      border-bottom: none;
    }
    .param-key {
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
      font-size: 0.85rem;
      font-weight: 700;
      color: #2d3748;
      margin-bottom: 0.15rem;
    }
    .param-desc {
      font-size: 0.78rem;
      color: #718096;
      margin-bottom: 0.3rem;
    }
    .param-value {
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
      font-size: 0.875rem;
      color: #2b6cb0;
      word-break: break-all;
      background: #ebf8ff;
      border-radius: 4px;
      padding: 0.375rem 0.625rem;
      user-select: all;
    }
    .raw-label {
      font-size: 0.8rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #718096;
      margin-bottom: 0.5rem;
    }
    pre {
      background: #2d3748;
      color: #e2e8f0;
      border-radius: 8px;
      padding: 1.25rem 1.5rem;
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
      font-size: 0.85rem;
      line-height: 1.6;
      overflow-x: auto;
      white-space: pre;
      user-select: all;
      margin-bottom: 1.5rem;
    }
    .privacy-note {
      background: #fffbeb;
      border: 1px solid #f6e05e;
      border-radius: 8px;
      padding: 0.875rem 1.125rem;
      font-size: 0.85rem;
      color: #744210;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="banner">
      <div class="banner-icon">&#10003;</div>
      <div class="banner-text">OAuth redirect received!</div>
    </div>

    <div class="section-label">Parameters received</div>
    <div class="params">
      ${knownRows}
    </div>

    <div class="raw-label">Raw JSON — click to select all</div>
    <pre>${escapeHtml(rawJson)}</pre>

    <div class="privacy-note">
      This page only exists in your browser. Your credentials have not been stored anywhere.
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
