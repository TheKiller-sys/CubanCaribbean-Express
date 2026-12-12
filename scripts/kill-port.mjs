// Libera un puerto TCP en Windows matando el proceso en LISTENING.
import { execSync } from "node:child_process";

const ports = process.argv.slice(2);
if (ports.length === 0) {
  console.error("uso: node scripts/kill-port.mjs 3000 3100");
  process.exit(1);
}

const netstat = execSync("netstat -ano", { encoding: "utf8" });
const pids = new Set();

for (const line of netstat.split(/\r?\n/)) {
  if (!line.includes("LISTENING")) continue;
  const match = line.match(/:(\d+)\s+\S+\s+LISTENING\s+(\d+)/);
  if (!match) continue;
  if (ports.includes(match[1])) pids.add(match[2]);
}

if (pids.size === 0) {
  console.log(`sin listeners en ${ports.join(", ")}`);
  process.exit(0);
}

for (const pid of pids) {
  try {
    execSync(`taskkill /F /PID ${pid}`, { stdio: "ignore" });
    console.log(`matado PID ${pid}`);
  } catch {
    console.log(`no se pudo matar PID ${pid}`);
  }
}
