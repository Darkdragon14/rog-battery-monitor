# ROG Battery Monitor

English · [Français](README.fr.md)

Windows x64 Stream Deck plugin for the ASUS ROG Spatha X. It reads the mouse battery directly over HID and runs the bundled HID worker only when it needs a reading.

![Battery states](docs/preview.png)

## Installation

1. Use Windows 10 or 11 x64 and Stream Deck 7.2.1 or later with its bundled Node.js 24 runtime.
2. Double-click `com.darkdragon.rog-battery.streamDeckPlugin`. The source project's `dist/` directory contains the installer and `SHA256SUMS.txt`.
3. Drag **Spatha X Battery** from **ROG Battery Monitor** onto an LCD key on your Stream Deck or Corsair Galleon 100 SD.
4. Adjust the thresholds and colors in the action's property inspector.

If you installed a release with the previous UUID, add the new action to each affected key and reapply its settings. Stream Deck treats the new UUID as a separate plugin.

## Battery display

| State               | Default display             |
| ------------------- | --------------------------- |
| 51–100%             | Green wheel and percentage  |
| 21–50%              | Orange wheel and percentage |
| 0–20%               | Red wheel and percentage    |
| Charging            | Blue with a lightning bolt  |
| Reading unavailable | Gray `--`                   |

The red and orange thresholds are inclusive. Each key can use its own thresholds and palette. The plugin reads when a key appears and every 30 seconds while at least one key is visible. All keys share a reading. Pressing a key requests a refresh, limited to once every three seconds. A failed read replaces the previous percentage with `--`. The HID worker has an eight-second timeout.

## Compatibility and limitations

- The Windows HID backend opens the device in shared read/write mode and closes the handle after each request. It sends the battery query on the vendor HID interface. DPI, lighting, profiles, firmware, drivers, and services require no changes.
- Concurrent battery queries from other software, including Armoury Crate, can cause a read to fail. The plugin displays `--` and retries on the next cycle. Sleep, disconnection and read failures share that display. A receiver can also return a valid but stale percentage.
- The worker tries product IDs `1979`, `1977`, then `18F4`, and uses the first valid response. Individual mice of the same model cannot be selected. Physical validation covered PID `1979`. See [Validation](VALIDATION.md) for the recorded results.
- The package targets Windows x64 and LCD keys. The community-documented protocol may change with firmware.

## HID protocol

The reference is RazerBattery commit `fc3275679e6b21f36af570ea01ca9621d7bdceb9`. [Device interface](https://github.com/YakudzaKY/RazerBattery/blob/fc3275679e6b21f36af570ea01ca9621d7bdceb9/src/AsusDevice.cpp) · [Packet format](https://github.com/YakudzaKY/RazerBattery/blob/fc3275679e6b21f36af570ea01ca9621d7bdceb9/src/AsusProtocol.cpp)

- USB vendor ID `0B05`, vendor HID interface `MI_00`, usage page `FF01`, usage `01`.
- The Win32 output report begins with `00 12 07 00 00` and is padded to 65 bytes. The raw reply has the same header with battery percentage at byte 5, raw status at byte 6, little-endian voltage at bytes 8–9, and charging status at byte 10. A nonzero charging byte means charging. Raw status is retained without interpreting it as a connection flag.
- The Windows hidapi backend strips the zero report ID on input. The decoder accepts both the 64-byte node-hid response and the 65-byte raw report. The output retains its report ID. [Windows hidapi source](https://github.com/node-hid/node-hid/blob/master/hidapi/windows/hid.c)

## Build and test

Use Node.js 24 x64 and pnpm 11.

```powershell
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
pnpm test:integration
pnpm diagnose
pnpm validate
pnpm run pack
```

Run `pnpm diagnose` with the mouse or receiver connected to test the HID worker on your machine. Packaging writes the installer to `dist/`. The plugin bundles its runtime dependencies and runs locally. [Elgato SDK](https://docs.elgato.com/streamdeck/sdk/introduction/getting-started/) · [Elgato distribution guide](https://docs.elgato.com/streamdeck/sdk/introduction/distribution/)

## Licenses

The plugin's original code and artwork are covered by the [MIT license](LICENSE). Third-party notices ship in the plugin's `licenses/` directory. Native HID dependencies retain their own license files.

The HID implementation is independent. It uses the packet format and device identifiers described [above](#hid-protocol) for interoperability. The [referenced version of RazerBattery](https://github.com/YakudzaKY/RazerBattery/tree/fc3275679e6b21f36af570ea01ca9621d7bdceb9#license) does not specify a license for its application code. This plugin includes no RazerBattery code or binaries and no OpenRazer driver.

This is an unofficial plugin. ASUS, ROG, Corsair, Elgato and Stream Deck are trademarks of their respective owners.
