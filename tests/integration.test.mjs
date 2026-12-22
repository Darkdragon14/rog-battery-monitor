import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import test from "node:test";
import { WebSocketServer } from "ws";

const hardware = process.env.ROG_HARDWARE_TEST === "1";
test(
	"built plugin registers with official SDK and renders two keys with independent settings",
	{ timeout: hardware ? 45000 : 15000 },
	async (t) => {
		const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
		await once(server, "listening");
		const info = {
			application: { version: "7.2.1", platform: "windows", platformVersion: "10", language: "fr" },
			plugin: { uuid: "com.darkdragon.rog-battery", version: "0.1.1.0" },
			devices: [{ id: "test-device", name: "Test Galleon", type: 0, size: { columns: 4, rows: 3 } }],
		};
		const root = resolve("com.darkdragon.rog-battery.sdPlugin");
		const child = spawn(
			process.execPath,
			[
				"bin/plugin.js",
				"-port",
				String(server.address().port),
				"-pluginUUID",
				"test-plugin",
				"-registerEvent",
				"registerPlugin",
				"-info",
				JSON.stringify(info),
			],
			{ cwd: root, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
		);
		let errors = "";
		child.stderr.on("data", (b) => (errors += b));
		const messages = [];
		let socket;
		async function waitFor(predicate, timeout = 10000) {
			const end = Date.now() + timeout;
			while (Date.now() < end) {
				const found = messages.find(predicate);
				if (found) return found;
				if (child.exitCode !== null) throw new Error("Plugin exited: " + errors);
				await new Promise((r) => setTimeout(r, 10));
			}
			throw new Error("No matching SDK message: " + errors);
		}
		const event = (event, context, settings = {}) =>
			socket.send(
				JSON.stringify({
					event,
					action: "com.darkdragon.rog-battery.battery",
					context,
					device: "test-device",
					payload: {
						settings,
						controller: "Keypad",
						coordinates: { column: context === "key1" ? 0 : 1, row: 0 },
						state: 0,
						isInMultiAction: false,
					},
				}),
			);
		const decode = (m) => Buffer.from(m.payload.image.split(",")[1], "base64").toString();
		try {
			[socket] = await Promise.race([
				once(server, "connection"),
				new Promise((_, reject) => {
					const timer = setTimeout(() => reject(new Error("SDK connection unavailable: " + errors)), 3000);
					timer.unref();
				}),
			]);
			socket.on("message", (b) => messages.push({ ...JSON.parse(b), receivedAt: Date.now() }));
			assert.equal((await waitFor((m) => m.event === "registerPlugin")).uuid, "test-plugin");
			event("willAppear", "key1");
			event("willAppear", "key2");
			for (const context of ["key1", "key2"])
				assert.match(decode(await waitFor((m) => m.event === "setImage" && m.context === context)), /<svg/);
			if (hardware) {
				const first = await waitFor((m) => m.event === "setImage" && m.context === "key1" && decode(m).includes("%"));
				t.diagnostic("Hardware first image: " + decode(first).match(/>(\d+%)</)?.[1]);
				const second = await waitFor(
					(m) =>
						m.event === "setImage" &&
						m.context === "key1" &&
						m.receivedAt - first.receivedAt >= 29000 &&
						decode(m).includes("%"),
					35000,
				);
				t.diagnostic(
					"Hardware polled image after " +
						(second.receivedAt - first.receivedAt) +
						" ms: " +
						decode(second).match(/>(\d+%)</)?.[1],
				);
			}
			event("didReceiveSettings", "key1", {
				green: "#123456",
				orange: "#123456",
				red: "#123456",
				blue: "#123456",
				gray: "#123456",
			});
			await waitFor((m) => m.event === "setImage" && m.context === "key1" && decode(m).includes("#123456"));
			assert.ok(
				messages
					.filter((m) => m.event === "setImage" && m.context === "key2")
					.every((m) => !decode(m).includes("#123456")),
			);
			event("keyDown", "key1");
			event("willDisappear", "key1");
			event("willDisappear", "key2");
		} finally {
			socket?.terminate();
			if (child.exitCode === null) {
				const exited = once(child, "exit");
				child.kill();
				await exited.catch(() => {});
			}
			await new Promise((r) => server.close(r));
		}
	},
);
