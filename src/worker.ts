import HID from "node-hid";

import { isTarget, parseResponse, PIDS, type Reading, request } from "./protocol.js";

export function query(): Reading {
	const candidates = HID.devices()
		.filter(isTarget)
		.sort(
			(a, b) => PIDS.indexOf(a.productId as (typeof PIDS)[number]) - PIDS.indexOf(b.productId as (typeof PIDS)[number]),
		);
	if (!candidates.length) return { connected: false, reason: "No compatible Spatha X HID interface found" };
	const failures: string[] = [];
	for (const d of candidates) {
		let handle: HID.HID | undefined;
		try {
			handle = new HID.HID(d.path!);
			// Clear reports already queued before this request (bounded; no configuration writes).
			for (let n = 0; n < 8 && handle.readTimeout(1).length; n++) {
				/* drain */
			}
			if (handle.write(request()) !== 65) throw new Error("Incomplete HID write");
			const deadline = Date.now() + 1500;
			for (let n = 0; n < 16 && Date.now() < deadline; n++) {
				const bytes = handle.readTimeout(Math.max(1, deadline - Date.now()));
				const reading = parseResponse(Uint8Array.from(bytes));
				if (reading) return { ...reading, pid: d.productId };
				if (!bytes.length) break;
			}
			failures.push("Missing or invalid response (mouse asleep, disconnected, or accessed by another application)");
		} catch (e) {
			failures.push(String(e));
		} finally {
			handle?.close();
		}
	}
	return { connected: false, reason: failures.join("; ") };
}
try {
	process.stdout.write(JSON.stringify(query()));
} catch (e) {
	process.stdout.write(JSON.stringify({ connected: false, reason: String(e) }));
}
