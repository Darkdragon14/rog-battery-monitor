import { Resvg } from "@resvg/resvg-js";
import { mkdir, writeFile } from "node:fs/promises";

import type { Reading } from "../src/protocol.js";
import { svg } from "../src/render.js";

const dir = "com.darkdragon.rog-battery.sdPlugin/imgs";
await mkdir(dir, { recursive: true });
const off: Reading = { connected: false, reason: "preview" };
const reading = (percent: number, charging = false): Reading => ({
	connected: true,
	percent,
	charging,
	rawStatus: 0,
	voltageMv: 0,
});
for (const name of ["plugin", "action", "category", "key"]) {
	const source = svg(name === "key" ? off : reading(75));
	for (const [suffix, size] of [
		["", name === "plugin" ? 256 : name === "key" ? 72 : 28],
		["@2x", name === "plugin" ? 512 : name === "key" ? 144 : 56],
	] as const)
		await writeFile(
			`${dir}/${name}${suffix}.png`,
			new Resvg(source, { fitTo: { mode: "width", value: size } }).render().asPng(),
		);
}
const states = [reading(75), reading(49), reading(15), reading(49, true), off];
const labels = ["75 %", "49 %", "15 %", "Charging", "Unavailable"];
const body = states
	.map(
		(r, i) =>
			`<g transform="translate(${i * 168 + 12} 12)">${svg(r)
				.replace(/<svg[^>]*>/, "")
				.replace(
					"</svg>",
					"",
				)}<text x="72" y="168" fill="#eee" font-family="Arial" text-anchor="middle" font-size="16">${labels[i]}</text></g>`,
	)
	.join("");
const preview = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="204"><rect width="840" height="204" fill="#23262c"/>${body}</svg>`;
await writeFile("docs/preview.png", new Resvg(preview).render().asPng());
