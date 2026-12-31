import { readdir, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  }))).flat();
}
const assets = await files("dist/assets");
const javascript = assets.filter((path) => path.endsWith(".js"));
const styles = assets.filter((path) => path.endsWith(".css"));
const gzipSize = async (paths) => (await Promise.all(paths.map(async (path) =>
  gzipSync(await readFile(path)).byteLength,
))).reduce((sum, size) => sum + size, 0);
const js = await gzipSize(javascript);
const css = await gzipSize(styles);
console.log(`gzip budget: JavaScript ${(js / 1024).toFixed(1)} KiB / 250 KiB; CSS ${(css / 1024).toFixed(1)} KiB / 100 KiB`);
if (js > 250 * 1024 || css > 100 * 1024) process.exit(1);
