import type { Reading } from "./protocol.js";
import { normalize, type Settings } from "./settings.js";

export function svg(reading: Reading, input: Partial<Settings> = {}): string {
	const s = normalize(input);
	const color = !reading.connected
		? s.gray
		: reading.charging
			? s.blue
			: reading.percent <= s.low
				? s.red
				: reading.percent <= s.medium
					? s.orange
					: s.green;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144"><rect width="144" height="144" fill="#101216"/><rect x="43" y="12" width="58" height="78" rx="28" fill="none" stroke="${reading.connected ? "#FFFFFF" : s.gray}" stroke-width="4"/><path d="M72 14v19 M45 44h17 M82 44h17" stroke="${reading.connected ? "#FFFFFF" : s.gray}" stroke-width="3" fill="none"/><rect x="66" y="27" width="12" height="24" rx="6" fill="${color}"/>${reading.connected && reading.charging ? `<path d="M113 51l-12 20h10l-5 18 19-26h-11l6-12z" fill="${color}"/>` : ""}<text x="72" y="128" text-anchor="middle" font-family="Arial, sans-serif" font-size="36" font-weight="700" fill="${color}">${reading.connected ? `${reading.percent}%` : "--"}</text></svg>`;
}
