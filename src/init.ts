import * as readline from 'readline';
import { generateDomainName } from './words';
import { readConfig, writeConfig } from './config';
import { checkMkcert, installCA, generateCert } from './certs';
import { addHostsEntry } from './hosts';

async function main(): Promise<void> {
  // 1. Parse args: check for --name <value>
  let subdomain: string | undefined;
  const args = process.argv.slice(2);
  const nameIndex = args.indexOf('--name');
  if (nameIndex !== -1 && nameIndex + 1 < args.length) {
    subdomain = args[nameIndex + 1];
  } else {
    subdomain = generateDomainName();
  }

  // 2. Check for existing config
  const existingConfig = readConfig();
  if (existingConfig) {
    console.log('Warning: .oauth-catcher-config.json already exists.');
    console.log(`Current domain: ${existingConfig.domain}`);

    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    await new Promise<void>((resolve) => {
      rl.question('Overwrite? (y/N): ', (answer) => {
        rl.close();
        if (answer.toLowerCase() !== 'y') {
          console.log('Aborted.');
          process.exit(0);
        }
        resolve();
      });
    });
  }

  // 3. Check mkcert is installed
  checkMkcert();

  // 4. Build full domain
  const domain = `${subdomain}.test`;

  // 5. Install mkcert root CA (idempotent)
  installCA();

  // 6. Generate cert
  const { certPath, keyPath } = generateCert(domain, 'certs');

  // 7. Add /etc/hosts entry
  addHostsEntry(domain);

  // 8. Write config
  const redirectUri = `https://${domain}:8443/callback`;
  writeConfig({ domain, certPath, keyPath, redirectUri });

  // 9. Print success summary
  console.log('');
  console.log(`✓ Domain:      ${domain}`);
  console.log('✓ Cert:        trusted via mkcert local CA');
  console.log(`✓ /etc/hosts:  127.0.0.1 ${domain}`);
  console.log('');
  console.log('OAuth Redirect URI:');
  console.log(`  ${redirectUri}`);
  console.log('');
  console.log("Add this URI to your OAuth app's allowed redirect URIs,");
  console.log('then run: npm start');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
