import { build } from "esbuild";
import { cp, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const root = "com.darkdragon.rog-battery.sdPlugin";
await mkdir(`${root}/bin`, { recursive: true });
await build({
	entryPoints: ["src/plugin.ts"],
	outfile: `${root}/bin/plugin.js`,
	bundle: true,
	platform: "node",
	format: "esm",
	target: "node24",
	external: ["node-hid"],
	banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
await build({
	entryPoints: ["src/worker.ts"],
	outfile: `${root}/bin/worker.cjs`,
	bundle: true,
	platform: "node",
	format: "cjs",
	target: "node24",
	external: ["node-hid"],
});
// Ship only the native worker dependencies, including their unmodified license texts.
const dependencyCopyOptions = {
	recursive: true,
	dereference: true,
	// Package managers generate command shims that can embed local installation paths.
	filter: (source) => path.basename(source) !== ".bin",
};
for (const name of ["node-hid", "pkg-prebuilds", "node-addon-api"])
	await cp(`node_modules/${name}`, `${root}/node_modules/${name}`, dependencyCopyOptions);
// pkg-prebuilds has one dependency in current locked version; recursively copy its dependency tree.
const copied = new Set(["node-hid", "pkg-prebuilds", "node-addon-api"]);
async function copyDeps(name) {
	const pkg = JSON.parse(await readFile(`node_modules/${name}/package.json`, "utf8"));
	for (const dep of Object.keys(pkg.dependencies ?? {})) {
		if (!copied.has(dep)) {
			copied.add(dep);
			await cp(`node_modules/${dep}`, `${root}/node_modules/${dep}`, dependencyCopyOptions);
			await copyDeps(dep);
		}
	}
}
await copyDeps("pkg-prebuilds");
await mkdir(`${root}/licenses`, { recursive: true });
// Include license files for bundled runtime dependencies, with package versions.
async function notices(name, seen = new Set()) {
	if (seen.has(name)) return;
	seen.add(name);
	const dir = `node_modules/${name}`;
	const pkg = JSON.parse(await readFile(`${dir}/package.json`, "utf8"));
	let out = `\n## ${name} ${pkg.version} (${pkg.license ?? "see package"})\n`;
	for (const f of await readdir(dir)) {
		if (/^(license|copying|notice)/i.test(f) && (await stat(`${dir}/${f}`)).isFile())
			out += (await readFile(`${dir}/${f}`, "utf8")) + "\n";
	}
	await writeFile(`${root}/licenses/${name.replaceAll("/", "_")}.txt`, out);
	for (const dep of Object.keys(pkg.dependencies ?? {})) await notices(dep, seen);
}
await notices("@elgato/streamdeck");
await notices("node-hid");
await cp("LICENSE", `${root}/LICENSE`);
await cp("README.md", `${root}/README.md`);
await cp("README.fr.md", `${root}/README.fr.md`);
await mkdir(`${root}/docs`, { recursive: true });
await cp("docs/preview.png", `${root}/docs/preview.png`);
await cp("VALIDATION.md", `${root}/VALIDATION.md`);
console.log("Built plugin and bounded HID worker.");
