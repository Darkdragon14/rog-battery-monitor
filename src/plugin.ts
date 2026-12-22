import streamDeck, {
	action,
	type DidReceiveSettingsEvent,
	type KeyDownEvent,
	SingletonAction,
	type WillAppearEvent,
	type WillDisappearEvent,
} from "@elgato/streamdeck";

import { Monitor } from "./monitor.js";
import { svg } from "./render.js";
import { normalize, type Settings } from "./settings.js";

const monitor = new Monitor();
@action({ UUID: "com.darkdragon.rog-battery.battery" })
class Battery extends SingletonAction<Settings> {
	private subscriptions = new Map<string, () => void>();
	private settings = new Map<string, Settings>();
	override onWillAppear(ev: WillAppearEvent<Settings>): void {
		this.subscriptions.get(ev.action.id)?.();
		this.settings.set(ev.action.id, normalize(ev.payload.settings));
		this.subscriptions.set(
			ev.action.id,
			monitor.subscribe((reading) => {
				if (ev.action.isKey())
					void ev.action
						.setImage(
							`data:image/svg+xml;base64,${Buffer.from(svg(reading, this.settings.get(ev.action.id))).toString("base64")}`,
						)
						.catch((e) => streamDeck.logger.error(String(e)));
			}),
		);
	}
	override onWillDisappear(ev: WillDisappearEvent<Settings>): void {
		this.subscriptions.get(ev.action.id)?.();
		this.subscriptions.delete(ev.action.id);
		this.settings.delete(ev.action.id);
	}
	override async onDidReceiveSettings(ev: DidReceiveSettingsEvent<Settings>): Promise<void> {
		const settings = normalize(ev.payload.settings);
		this.settings.set(ev.action.id, settings);
		if (ev.action.isKey())
			await ev.action.setImage(
				`data:image/svg+xml;base64,${Buffer.from(svg(monitor.current, settings)).toString("base64")}`,
			);
	}
	override async onKeyDown(_ev: KeyDownEvent<Settings>): Promise<void> {
		await monitor.refresh();
	}
}
streamDeck.actions.registerAction(new Battery());
streamDeck.connect();
