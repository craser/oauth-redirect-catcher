import fs from "fs";
import { execSync } from "child_process";

export function hasHostsEntry(domain: string): boolean {
  try {
    const hostsContent = fs.readFileSync("/etc/hosts", "utf-8");
    return hostsContent.includes(`127.0.0.1 ${domain}`);
  } catch (error) {
    return false;
  }
}

export function addHostsEntry(domain: string): void {
  if (hasHostsEntry(domain)) {
    return;
  }

  console.log(`Adding 127.0.0.1 ${domain} to /etc/hosts (requires sudo)...`);
  execSync(`echo "127.0.0.1 ${domain}" | sudo tee -a /etc/hosts`, {
    stdio: "inherit",
  });
}
