"use strict";
const defaults = {
	low: 20,
	medium: 50,
	green: "#39d974",
	orange: "#ffaa33",
	red: "#ff4545",
	blue: "#42aaff",
	gray: "#9299a3",
};
let socket,
	context,
	settings = { ...defaults };
function fill(value) {
	settings = { ...defaults, ...value };
	for (const key of Object.keys(defaults)) document.getElementById(key).value = settings[key];
}
function send() {
	const next = { ...settings };
	for (const key of Object.keys(defaults)) {
		const v = document.getElementById(key).value;
		next[key] = typeof defaults[key] === "number" ? Number(v) : v;
	}
	if (
		!Number.isInteger(next.low) ||
		!Number.isInteger(next.medium) ||
		next.low < 0 ||
		next.low >= next.medium ||
		next.medium > 99
	) {
		document.getElementById("error").textContent =
			"Enter thresholds from 0 to 99. The red threshold must be lower than the orange threshold.";
		return;
	}
	document.getElementById("error").textContent = "";
	settings = next;
	if (socket?.readyState === WebSocket.OPEN)
		socket.send(JSON.stringify({ event: "setSettings", context, payload: settings }));
}
window.connectElgatoStreamDeckSocket = function (port, uuid, registerEvent, info, actionInfo) {
	context = uuid;
	fill(JSON.parse(actionInfo).payload.settings);
	socket = new WebSocket("ws://127.0.0.1:" + port);
	socket.onopen = () => socket.send(JSON.stringify({ event: registerEvent, uuid }));
	socket.onmessage = (event) => {
		const message = JSON.parse(event.data);
		if (message.event === "didReceiveSettings") fill(message.payload.settings);
	};
};
document.getElementById("form").addEventListener("change", send);
document.getElementById("form").addEventListener("submit", (e) => e.preventDefault());
document.getElementById("reset").onclick = () => {
	fill(defaults);
	send();
};
fill(defaults);
