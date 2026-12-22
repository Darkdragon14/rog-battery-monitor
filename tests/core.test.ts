import assert from "node:assert/strict";
import test from "node:test";

import { Monitor } from "../src/monitor.js";
import { isTarget, parseResponse, type Reading, request } from "../src/protocol.js";
import { svg } from "../src/render.js";
import { defaults, normalize } from "../src/settings.js";

const fixture = (percent = 75, charging = 0) => {
	const b = request();
	b[5] = percent;
	b[6] = 1;
	b[8] = 0x34;
	b[9] = 0x10;
	b[10] = charging;
	return b;
};
test("65-byte output query, exact command and zero padding", () => {
	const b = request();
	assert.equal(b.length, 65);
	assert.deepEqual([...b.slice(0, 5)], [0, 18, 7, 0, 0]);
	assert.ok(b.slice(5).every((v) => v === 0));
});
test("Win32 and hidapi response forms, percent, voltage and charge", () => {
	for (const charge of [0, 1, 2]) {
		const b = fixture(93, charge);
		for (const wire of [b, b.subarray(1)])
			assert.deepEqual(parseResponse(wire), {
				connected: true,
				percent: 93,
				rawStatus: 1,
				voltageMv: 4148,
				charging: charge !== 0,
			});
	}
});
test("zero is valid; malformed and oversized levels rejected", () => {
	assert.equal(parseResponse(fixture(0))?.percent, 0);
	for (const b of [Buffer.alloc(0), Buffer.alloc(11), fixture(101), fixture(255), Buffer.alloc(64)])
		assert.equal(parseResponse(b), undefined);
	const bad = fixture();
	bad[2] = 8;
	assert.equal(parseResponse(bad), undefined);
});
test("strict allowlist never selects keyboard/mouse input or unrelated ASUS", () => {
	const good = { vendorId: 0x0b05, productId: 0x1979, interface: 0, usagePage: 0xff01, usage: 1, path: "x" };
	assert.ok(isTarget(good));
	for (const replacement of [
		{ productId: 0x1bfd },
		{ vendorId: 0x1532 },
		{ interface: 2 },
		{ usagePage: 1 },
		{ usage: 2 },
		{ path: "" },
	])
		assert.ok(!isTarget({ ...good, ...replacement }));
});
test("all exact default color boundaries and charging precedence", () => {
	for (const [p, color] of [
		[0, defaults.red],
		[20, defaults.red],
		[21, defaults.orange],
		[50, defaults.orange],
		[51, defaults.green],
		[100, defaults.green],
	] as const) {
		const r = parseResponse(fixture(p))!;
		assert.match(svg(r), new RegExp(color));
		assert.match(svg(r), new RegExp(`${p}%`));
	}
	assert.match(svg(parseResponse(fixture(2, 1))!), new RegExp(defaults.blue));
	assert.match(svg({ connected: false, reason: "offline" }), /--/);
	assert.ok(!svg({ connected: false, reason: "offline" }).includes("%"));
});
test("settings validate ordering and prevent SVG injection", () => {
	assert.deepEqual(normalize(), defaults);
	assert.equal(normalize({ green: '"><script>' }).green, defaults.green);
	assert.equal(normalize({ low: 70, medium: 10 }).medium, 71);
	assert.equal(normalize({ low: 10, medium: 30, red: "#112233" }).red, "#112233");
});
test("single shared transaction, throttled refresh and stale reading cleared on failure", async () => {
	let count = 0,
		now = 0;
	let resolve!: (r: Reading) => void;
	const monitor = new Monitor(
		() => {
			count++;
			return new Promise((r) => (resolve = r));
		},
		() => now,
	);
	const seen: Reading[] = [];
	const stop1 = monitor.subscribe((r) => seen.push(r));
	const stop2 = monitor.subscribe(() => {});
	const one = monitor.refresh(),
		two = monitor.refresh();
	assert.equal(one, two);
	assert.equal(count, 1);
	resolve(parseResponse(fixture())!);
	await one;
	assert.equal(monitor.current.connected, true);
	await monitor.refresh();
	assert.equal(count, 1);
	now = 30_000;
	const next = monitor.refresh();
	resolve({ connected: false, reason: "timeout" });
	await next;
	assert.equal(monitor.current.connected, false);
	assert.equal(seen.at(-1)?.connected, false);
	stop1();
	stop2();
});
test("query rejection becomes unavailable instead of retaining old percentage", async () => {
	const monitor = new Monitor(async () => {
		throw new Error("busy");
	});
	await monitor.refresh();
	assert.deepEqual(monitor.current, { connected: false, reason: "Error: busy" });
});
