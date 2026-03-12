import { readConfig } from "./config";
import { startServer } from "./server";

const config = readConfig();

if (config === null) {
  console.log("No configuration found. Run 'npm run init' first.");
  process.exit(1);
}

startServer(config);

console.log(
  `Server listening at https://${config.domain}:8443/callback`
);
console.log("Waiting for OAuth redirect...");
