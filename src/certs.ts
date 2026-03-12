import { execSync } from "child_process";
import fs from "fs";
import path from "path";

export function checkMkcert(): void {
  try {
    const result = execSync("which mkcert", { encoding: "utf-8" }).trim();
    if (!result) {
      console.log(
        "mkcert is not installed. Install it with:\n  brew install mkcert\nThen run: npm run init"
      );
      process.exit(1);
    }
  } catch (error) {
    console.log(
      "mkcert is not installed. Install it with:\n  brew install mkcert\nThen run: npm run init"
    );
    process.exit(1);
  }
}

export function installCA(): void {
  execSync("mkcert -install", { stdio: "inherit" });
}

export function generateCert(
  domain: string,
  certsDir: string
): { certPath: string; keyPath: string } {
  // Ensure certsDir exists
  if (!fs.existsSync(certsDir)) {
    fs.mkdirSync(certsDir, { recursive: true });
  }

  const certPath = `${certsDir}/${domain}.pem`;
  const keyPath = `${certsDir}/${domain}-key.pem`;

  execSync(
    `mkcert -cert-file ${certPath} -key-file ${keyPath} ${domain}`,
    { stdio: "inherit" }
  );

  return { certPath, keyPath };
}
