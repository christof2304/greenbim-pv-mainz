# Vorbereitung für den 07.12.2026 (ca. 15 Minuten)

Bitte **vor** dem Termin erledigen, damit wir in den 90 Minuten direkt loslegen können.

## Pflicht (alle)

1. Einmal https://sandcastle.cesium.com öffnen, oben links auf **New Sandcastle** klicken und dann auf **Run**. Wenn ihr den Globus seht, funktioniert euer Browser (Chrome, Edge oder Firefox in aktueller Version).
2. Den Ordner [`sandcastle/mitmachen/`](sandcastle/mitmachen/) auf GitHub einmal öffnen. Von dort kopieren wir im Termin drei Code-Blöcke.

Einen Cesium-ion-Account braucht ihr nicht. Den Token für die LoD2-Gebäude gibt es während des Termins im Zoom-Chat. Wer später mit eigenen Daten weiterarbeiten will, legt sich einen kostenlosen Account an: https://ion.cesium.com/signup

## Optional (wer Schritt 5–6 selbst nachbauen möchte)

3. **Blender** (≥ 4.2) installieren: https://www.blender.org/download/
   Darin das Add-on **Bonsai** installieren: https://bonsaibim.org/download.html
4. **Python** (≥ 3.11) installieren: https://www.python.org/downloads/
   Unter Windows: Bietet der Installer im ersten Fenster unten das Häkchen **„Add python.exe to PATH“** an, unbedingt setzen. Sonst findet die Kommandozeile `python` und `pip` nicht.
   Dann dieses Repo herunterladen (oben **Code → Download ZIP**, entpacken; der Ordner heißt `greenbim-pv-mainz-main`) und im Unterordner `python/` ausführen:
   ```bash
   pip install -r requirements.txt
   ```
   Wird `pip` nicht gefunden, stattdessen `py -m pip install -r requirements.txt` verwenden.
5. Das eigene Hausarbeitsmodell aus Revit als **IFC 4** exportieren und bereitlegen. Am Ende lassen wir es durch `ifc_roofs.py` laufen.

## Während des Vortrags

- Zwei Bildschirme oder zwei Fenster sind hilfreich: in einem das Video, im anderen Sandcastle.
- Fragen gerne jederzeit in den Chat.
