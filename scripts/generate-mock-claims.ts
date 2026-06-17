/**
 * Optional: pre-generate claims JSON for external tools.
 * The mock API generates 20k records in-memory on first request.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { generateClaims } from "../src/lib/mock/dataStore";

const count = Number.parseInt(process.argv[2] ?? "20000", 10);
const outDir = join(process.cwd(), "public", "mock-data");
mkdirSync(outDir, { recursive: true });

const filePath = join(outDir, "claims.json");
writeFileSync(filePath, JSON.stringify(generateClaims(count), null, 0));
console.log(`Wrote ${count} claims to ${filePath}`);
