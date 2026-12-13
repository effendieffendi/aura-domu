# Wandtablet: Vollbild und Bildschirmschoner

Beides stellst du direkt auf dem Tablet ein: **Einstellungen → Dieser Bildschirm**. Jedes Gerät merkt sich seine eigene Wahl, das Handy bleibt also normal.

## Vollbild

**Vollbild → Ein** blendet die Kopfzeile und die Seitenleiste von Home Assistant aus. Ein zusätzliches Add-on (kiosk-mode) ist nicht nötig.

- Gilt nur, solange das Aura-Dashboard offen ist. Andere Dashboards und die HA-Einstellungen sehen normal aus.
- Zurück ins Home-Assistant-Menü: **HA-Menü anzeigen** in der Kachel *Dashboard* (Einstellungen). Alternativ `?disable_km` an die Adresse anhängen.
- Beim Bearbeiten des Dashboards (**Dashboard bearbeiten**) bleibt die Kopfzeile sichtbar, damit du *Fertig* tippen kannst.
- Für alle Bildschirme auf einmal: in der Kartenkonfiguration `kiosk: true`.

## Bildschirmschoner

Nach der gewählten Zeit ohne Berührung (1, 5, 15 oder 30 Minuten) erscheint:

- **Uhr und Wetter**: große Uhr, Datum und aktuelles Wetter auf schwarzem Hintergrund, oder
- **Schwarzer Bildschirm**: komplett schwarz (gut für Nacht oder OLED-Bildschirme).

Einmal antippen beendet ihn. Dieses Antippen schaltet nichts darunter. Türklingel und Alarm beenden ihn ebenfalls. Bei Alarm und beim Bearbeiten des Dashboards erscheint er nicht. Die Schrift wandert jede Minute ein kleines Stück, damit sich nichts in den Bildschirm einbrennt. Mit **Jetzt anzeigen** kannst du ihn sofort ausprobieren.

In YAML (für alle Bildschirme, das Gerät kann es überschreiben):

```yaml
screensaver: 300          # Sekunden ohne Berührung (10 bis 86400)
screensaver_style: clock  # clock = Uhr und Wetter, black = schwarz
```

Tipp: Wenn das Tablet den Bildschirm wirklich ausschalten soll (Strom sparen), kann das z. B. Fully Kiosk Browser. Der Bildschirmschoner von Aura ist für Tablets gedacht, die dauerhaft an bleiben.
