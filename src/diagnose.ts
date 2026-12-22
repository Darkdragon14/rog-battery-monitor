import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const worker = fileURLToPath(new URL("../com.darkdragon.rog-battery.sdPlugin/bin/worker.cjs", import.meta.url));
console.log(execFileSync(process.execPath, [worker], { timeout: 8000, windowsHide: true, encoding: "utf8" }));
