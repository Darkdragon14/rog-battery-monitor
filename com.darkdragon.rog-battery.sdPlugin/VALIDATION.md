# Validation on 1 December 2026

## Protocol and hardware

The protocol was checked against RazerBattery commit `fc3275679e6b21f36af570ea01ca9621d7bdceb9` and the Windows hidapi code distributed with node-hid 3.4.0. The SDK and CLI documentation from Elgato and the Galleon documentation from Corsair were also consulted. See [the README](README.md) for links and protocol fields.

Hardware tests used Windows x64 and Node.js 24.22.3 with an ASUS ROG Spatha X, VID `0B05`, PID `1979`, release `0x0122`, interface 0, usage page `FF01`, and usage `01`. Armoury Crate, its auxiliary services and Stream Deck were running. The Galleon 100 SD and Stream Deck XL/Plus were enumerated. HID queries went only to the Spatha X interface.

| Mouse state           | Battery | Charging | Raw status | Voltage |
| --------------------- | ------: | -------- | ---------: | ------: |
| Off the charging dock |     49% | false    |          2 | 3809 mV |
| On the charging dock  |     49% | true     |          2 | 3997 mV |

The readings confirmed direct battery access and charging detection on this unit. Armoury Crate's displayed percentage was outside the scope of the comparison.

## Automated checks

- TypeScript checking and eight unit tests passed. Coverage included the query packet, 64- and 65-byte replies, zero and invalid percentages, the charging flag, voltage, interface filtering, color thresholds, settings and shared refreshes.
- A simulated Stream Deck host verified SDK registration, two independently configured keys, SVG display, key presses and action removal.
- With the physical mouse, the same integration test rendered 49% twice, with 30,019 ms between reads. Run it with `$env:ROG_HARDWARE_TEST = '1'` followed by `node --test tests/integration.test.mjs`.
- The generated PNGs were visually inspected. Elgato CLI 1.10.6 validated and packed the plugin.

## Coverage limits

The original test used a simulated host for the Stream Deck interaction. Installation by double-click, the physical Stream Deck key display and the in-app property inspector were outside its scope. Sleep, disconnection and reconnection were tested in simulation. PID `1977`, PID `18F4`, other firmware versions, prolonged use and repeated simultaneous queries by Armoury Crate remain unverified. A valid cached reading from the receiver can be indistinguishable from a fresh one.
