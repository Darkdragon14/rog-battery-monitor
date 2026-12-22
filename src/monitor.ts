import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";

import type { Reading } from "./protocol.js";

export const POLL_MS = 30_000;
export const WORKER_TIMEOUT_MS = 8_000;
export function hardwareQuery(): Promise<Reading> {
	return new Promise((resolve) => {
		execFile(
			process.execPath,
			[fileURLToPath(new URL("./worker.cjs", import.meta.url))],
			{ timeout: WORKER_TIMEOUT_MS, windowsHide: true, maxBuffer: 65536 },
			(error, stdout) => {
				if (error) return resolve({ connected: false, reason: `HID read failed: ${error.message}` });
				try {
					const value = JSON.parse(stdout);
					if (
						typeof value.connected !== "boolean" ||
						(value.connected &&
							(!Number.isInteger(value.percent) ||
								value.percent < 0 ||
								value.percent > 100 ||
								typeof value.charging !== "boolean"))
					)
						throw new Error("Invalid response");
					resolve(value);
				} catch {
					resolve({ connected: false, reason: "Unreadable HID response" });
				}
			},
		);
	});
}
/** One transaction shared by all visible keys; timer runs only while subscribed. */
export class Monitor {
	private listeners = new Set<(r: Reading) => void>();
	private timer?: ReturnType<typeof setInterval>;
	private pending?: Promise<void>;
	private lastStart = -Infinity;
	current: Reading = { connected: false, reason: "Waiting for a battery reading" };
	constructor(
		private query: () => Promise<Reading> = hardwareQuery,
		private now = Date.now,
	) {}
	subscribe(listener: (r: Reading) => void): () => void {
		this.listeners.add(listener);
		listener(this.current);
		if (!this.timer) {
			this.timer = setInterval(() => void this.refresh(), POLL_MS);
			void this.refresh();
		}
		return () => {
			this.listeners.delete(listener);
			if (!this.listeners.size) {
				clearInterval(this.timer);
				this.timer = undefined;
			}
		};
	}
	refresh(): Promise<void> {
		if (this.pending) return this.pending;
		// Repeated key presses cannot flood the shared vendor interface.
		if (this.now() - this.lastStart < 3000) return Promise.resolve();
		this.lastStart = this.now();
		this.pending = (async () => {
			try {
				this.current = await this.query();
			} catch (e) {
				this.current = { connected: false, reason: String(e) };
			}
			for (const listener of this.listeners) listener(this.current);
		})().finally(() => {
			this.pending = undefined;
		});
		return this.pending;
	}
}
