// Run before refreshing the database to check every curated Unsplash URL.
const { readFileSync, existsSync } = require("node:fs");
const { resolve } = require("node:path");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const run = promisify(execFile);
const source = readFileSync(resolve(__dirname, "../prisma/venue-photo-pools.ts"), "utf8");
const ids = [...new Set([...source.matchAll(/"(\d{10,13}-[a-z0-9]+)"/g)].map((match) => match[1]))];
if (ids.length < 60) throw new Error(`Expected at least 60 distinct curated photo IDs; found ${ids.length}`);
const failures = [];
const metadataPath = resolve(__dirname, "../.unsplash-candidates.json");
if (existsSync(metadataPath)) {
  const metadata = Object.values(JSON.parse(readFileSync(metadataPath, "utf8"))).flat();
  const known = ids.map((id) => metadata.find((item) => item.url?.endsWith(`photo-${id}`))).filter(Boolean);
  for (const item of known) {
    if (item.width < 1200 || item.height < 800) failures.push(`${item.url}: source is ${item.width}x${item.height}`);
  }
  console.log(`Unsplash metadata: ${known.length}/${ids.length} source dimensions checked; minimum ${Math.min(...known.map((item) => item.width))}px wide.`);
}
let next = 0;
async function worker() {
  while (next < ids.length) {
    const id = ids[next++];
    const url = `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;
    try {
      const { stdout } = await run("curl.exe", ["-L", "-sS", "-I", "--max-time", "20", url], { maxBuffer: 100_000 });
      const status = [...stdout.matchAll(/^HTTP\/\S+\s+(\d+)/gim)].at(-1)?.[1];
      const contentType = [...stdout.matchAll(/^content-type:\s*([^\r\n]+)/gim)].at(-1)?.[1].trim();
      if (status !== "200" || !contentType?.startsWith("image/")) failures.push(`${id}: HTTP ${status}, ${contentType}`);
    } catch (error) { failures.push(`${id}: ${error.message}`); }
  }
}
Promise.all(Array.from({ length: 8 }, worker)).then(() => {
  if (failures.length) { console.error(failures.join("\n")); process.exitCode = 1; }
  else console.log(`Verified ${ids.length} distinct 1200px photo URLs: HTTP 200 and image content type.`);
});
