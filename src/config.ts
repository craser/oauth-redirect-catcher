import fs from "fs";
import path from "path";

export interface Config {
  domain: string;
  certPath: string;
  keyPath: string;
  redirectUri: string;
}

export function readConfig(): Config | null {
  const configPath = path.join(process.cwd(), ".oauth-catcher-config.json");

  try {
    if (!fs.existsSync(configPath)) {
      return null;
    }

    const data = fs.readFileSync(configPath, "utf-8");
    const config = JSON.parse(data) as Config;
    return config;
  } catch (error) {
    return null;
  }
}

export function writeConfig(config: Config): void {
  const configPath = path.join(process.cwd(), ".oauth-catcher-config.json");
  const jsonString = JSON.stringify(config, null, 2);
  fs.writeFileSync(configPath, jsonString, "utf-8");
}
