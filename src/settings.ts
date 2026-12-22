export type Settings = {
	low: number;
	medium: number;
	green: string;
	orange: string;
	red: string;
	blue: string;
	gray: string;
};
export const defaults: Settings = {
	low: 20,
	medium: 50,
	green: "#39D974",
	orange: "#FFAA33",
	red: "#FF4545",
	blue: "#42AAFF",
	gray: "#9299A3",
};
export function normalize(value: Partial<Settings> = {}): Settings {
	const result = { ...defaults };
	if (Number.isInteger(value.low) && value.low! >= 0 && value.low! <= 98) result.low = value.low!;
	if (Number.isInteger(value.medium) && value.medium! > result.low && value.medium! <= 99)
		result.medium = value.medium!;
	if (result.medium <= result.low) result.medium = Math.min(99, result.low + 1);
	for (const key of ["green", "orange", "red", "blue", "gray"] as const)
		if (/^#[0-9a-f]{6}$/i.test(value[key] ?? "")) result[key] = value[key]!;
	return result;
}
