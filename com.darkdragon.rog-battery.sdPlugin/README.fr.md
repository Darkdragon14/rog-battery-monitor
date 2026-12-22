# ROG Battery Monitor — 0.1.1

[English](README.md) · Français

![Aperçu des états de batterie](docs/preview.png)

Le paquet installable de cette version se trouve dans [`dist/`](dist/), avec son empreinte SHA-256. Les essais et limites sont consignés dans [`VALIDATION.md`](VALIDATION.md).

Plugin Stream Deck Windows x64 pour ASUS ROG Spatha X. SDK officiel Elgato 3, TypeScript, lecture HID directe, sans service ASUS ni programme à lancer séparément. Le processus HID temporaire fait partie du plugin et se ferme après chaque lecture.

## Installation

1. Utiliser Windows 10/11 x64 et Stream Deck 7.2.1 ou ultérieur (Node 24 fourni par Stream Deck).
2. Double-cliquer sur `com.darkdragon.rog-battery.streamDeckPlugin`.
3. Glisser l’action **ROG Battery Monitor → Spatha X Battery** sur une touche du Galleon 100 SD ou d’un Stream Deck.
4. Régler les seuils et couleurs dans les propriétés de cette action si nécessaire.

Si tu avais installé une version avec l’ancien identifiant, glisse la nouvelle action sur chaque touche concernée et reporte ses réglages. Stream Deck traite le nouvel identifiant comme un plugin distinct.

Molette et pourcentage : vert 51–100 %, orange 21–50 %, rouge 0–20 %. En charge : bleu et éclair. Lecture indisponible : gris `--`. Aucun graphique à barres. L’icône est un SVG généré localement. Les seuils sont inclusifs : rouge ≤ seuil bas, orange ≤ seuil moyen, vert au-dessus. Chaque touche peut avoir sa propre palette.

Lecture à l’apparition puis toutes les 30 secondes tant qu’au moins une touche est visible. Toutes les touches partagent une lecture. Appuyer demande une actualisation, limitée à une toutes les 3 secondes. Une lecture en erreur remplace immédiatement le dernier pourcentage par `--`. Détection d’une déconnexion au prochain cycle (jusqu’à 30 s + délai de lecture, maximum 8 s pour le processus). Les seuils sont configurables, la cadence reste fixée à 30 secondes.

## Protocole et sources vérifiées

Référence examinée le 1 décembre 2026 : [YakudzaKY/RazerBattery](https://github.com/YakudzaKY/RazerBattery), commit `fc3275679e6b21f36af570ea01ca9621d7bdceb9`.

- [AsusDevice.cpp](https://github.com/YakudzaKY/RazerBattery/blob/fc3275679e6b21f36af570ea01ca9621d7bdceb9/src/AsusDevice.cpp) : interface USB vendor HID MI_00, usage page FF01, usage 01, rapports Win32 entrée/sortie de 65 octets.
- [AsusProtocol.cpp](https://github.com/YakudzaKY/RazerBattery/blob/fc3275679e6b21f36af570ea01ca9621d7bdceb9/src/AsusProtocol.cpp) : sortie `00 12 07 00 00`, complétée de zéros à 65 octets. Réponse Win32 : même en-tête, pourcentage octet 5, état brut octet 6, tension little-endian octets 8–9, charge si octet 10 non nul. L’état brut n’est pas interprété comme un indicateur de connexion faute de documentation.
- VID `0B05`, PID autorisés `1979`, `1977`, `18F4`, tels que listés par la référence. Seul le matériel réellement testé doit être considéré confirmé ; les autres PID restent des candidats documentés.
- [hidapi Windows](https://github.com/node-hid/node-hid/blob/master/hidapi/windows/hid.c) : supprime le report ID nul à la lecture ; le décodeur accepte donc les 64 octets de node-hid et les 65 octets bruts. La sortie conserve son ID nul. Pas de Feature Report Razer utilisé.
- [SDK officiel](https://docs.elgato.com/streamdeck/sdk/introduction/getting-started/), [packaging officiel](https://docs.elgato.com/streamdeck/sdk/introduction/distribution/).
- [CORSAIR : plugins Galleon](https://www.corsair.com/us/en/explorer/gamer/keyboards/galleon-100-sd-plugins-and-ready-made-profiles-on-the-elgato-marketplace-enhance-your-stream-deck-experience/) confirme l’usage des plugins dans l’application Stream Deck. L’action cible les touches LCD ; aucun affichage spécifique aux molettes ou à l’écran supérieur n’est fourni.

## Armoury Crate et limites

Le backend node-hid/hidapi Windows ouvre le périphérique avec partage lecture/écriture. Le plugin ferme son handle après chaque requête et n’écrit que la commande de lecture batterie ci-dessus : aucun changement de DPI, éclairage, profil, firmware, pilote ou service. Aucun accès aux interfaces clavier/souris standard. Il n’arrête pas Armoury Crate et ne demande pas WinUSB/Zadig.

Ce partage ne garantit pas la sérialisation du protocole propriétaire avec Armoury Crate : une autre application peut consommer une réponse ou provoquer un échec. Le plugin affiche alors `--` et réessaie au cycle suivant. Ne pas lancer plusieurs programmes de lecture batterie simultanément. Une souris endormie, éteinte, un accès refusé et une véritable déconnexion sont tous représentés par `--` ; leur distinction n’est pas établie. Un récepteur qui renvoie une valeur valide mais ancienne ne permet pas de prouver que la souris est encore connectée. Aucun état de lien non documenté n’est inventé. 0 % reste un niveau valide.

Sélection automatique : priorité PID 1979, puis 1977, puis 18F4 ; première réponse valide. Plusieurs Spatha X identiques ne sont pas sélectionnables individuellement. Pas de prise en charge ARM64 ni macOS dans ce paquet. Pas d’API ASUS officielle publiée confirmée ; il s’agit d’un protocole communautaire, susceptible de changer avec le firmware. Voir `VALIDATION.md` pour ce qui a réellement été testé.

## Recompiler et tester

Node 24 x64 et pnpm 11 :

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

`scripts/build.mjs` compile le SDK et le plugin, puis embarque node-hid et ses dépendances avec les binaires natifs N-API et licences. Aucun téléchargement n’est effectué au lancement du plugin. Le processus HID est isolé pour qu’un appel natif bloqué puisse être arrêté après 8 secondes sans bloquer Stream Deck. Les tests utilisent des rapports synthétiques ; ils ne remplacent pas les essais physiques charge/décharge/veille/reconnexion.

## Licences

Le code original et les illustrations du plugin sont sous [licence MIT](LICENSE). Les notices des dépendances tierces figurent dans le dossier `licenses/` du plugin. Les dépendances HID natives conservent leurs propres fichiers de licence.

L’implémentation HID est indépendante. Elle reprend les identifiants matériels et le format des rapports décrits [plus haut](#protocole-et-sources-vérifiées) pour assurer l’interopérabilité. La [version de RazerBattery consultée](https://github.com/YakudzaKY/RazerBattery/tree/fc3275679e6b21f36af570ea01ca9621d7bdceb9#license) ne précise pas de licence pour son code applicatif. Le plugin n’intègre ni code ni binaire de RazerBattery, ni pilote OpenRazer.

node-hid 3.4.0 déclare `(MIT OR X11)` et fournit un texte BSD-3-Clause. Sa copie de hidapi propose au choix les licences BSD, GPLv3 ou HIDAPI originale. Les textes d’origine sont conservés dans `node_modules/node-hid` du paquet.

Ce plugin est non officiel. Les marques ASUS, ROG, Corsair, Elgato et Stream Deck appartiennent à leurs titulaires respectifs.
