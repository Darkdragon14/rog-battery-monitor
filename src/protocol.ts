/** Independently implemented from documented wire-format facts; no upstream code copied. */
export const PIDS = [0x1979, 0x1977, 0x18f4] as const;
export type Reading =
	| { connected: true; percent: number; charging: boolean; rawStatus: number; voltageMv: number; pid?: number }
	| { connected: false; reason: string };
export function request(): Buffer {
	const packet = Buffer.alloc(65);
	packet.set([0, 0x12, 7, 0, 0]);
	return packet;
}
export function parseResponse(bytes: Uint8Array): Extract<Reading, { connected: true }> | undefined {
	// hidapi removes the leading zero report ID on Windows; raw Win32 does not.
	const offset = bytes.length === 65 ? 1 : bytes.length === 64 ? 0 : -1;
	if (
		offset < 0 ||
		bytes[offset] !== 0x12 ||
		bytes[offset + 1] !== 7 ||
		bytes[offset + 2] !== 0 ||
		bytes[offset + 3] !== 0
	)
		return;
	const percent = bytes[offset + 4];
	if (percent > 100) return; // Never convert a sentinel or malformed reading into a real percentage.
	return {
		connected: true,
		percent,
		rawStatus: bytes[offset + 5],
		voltageMv: bytes[offset + 7] | (bytes[offset + 8] << 8),
		charging: bytes[offset + 9] !== 0,
	};
}
export function isTarget(d: {
	vendorId: number;
	productId: number;
	interface: number;
	usagePage?: number;
	usage?: number;
	path?: string;
}): boolean {
	return (
		d.vendorId === 0x0b05 &&
		PIDS.some((pid) => pid === d.productId) &&
		d.interface === 0 &&
		d.usagePage === 0xff01 &&
		d.usage === 1 &&
		!!d.path
	);
}
