# FreeLens Restart Window 0.2.0

Preferences → Extensions → freelens-restart-window → Restart lookback. Auswahl gilt für alle Cluster. Für Custom den Wert in Minuten eingeben und Apply wählen. Always zeigt alle Restart-Rahmen, Never blendet nur die Restart-Rahmen aus.

FreeLens 2.x → Extensions → lokales .tgz auswählen → Install. Bei Bedarf die Clusteransicht neu öffnen.

In Workloads → Pods verschwindet die orange Umrandung für Ready-Container standardmäßig nach 24 Stunden ununterbrochener Laufzeit. Grundlage ist state.running.startedAt. Das ist der Beginn der aktuellen Instanz, auch wenn zwischen Absturz und Neustart ein langer Backoff lag. Aktualisierung spätestens beim nächsten 5-Sekunden-Tick im aktiven Fenster. Zähler, Tooltips und andere Status bleiben unverändert.

Keine Netzwerkanfragen, Änderungen am Cluster oder zusätzlichen Abhängigkeiten. Deaktivieren stellt die Standardanzeige wieder her.

Provisorium für die bestehende Tabelle. Nutzt interne React-Felder, den Container-Key von StatusBrick und TableRow.props.sortItem. Nach FreeLens-Updates kann die Filterung ausfallen. Bei fehlender Zuordnung oder unbekannter Startzeit bleibt der Rahmen sichtbar.

Prüfung mit einem länger als 24 Stunden laufenden Container mit Restarts und einem frisch neu gestarteten Container. Nur der zweite sollte orange umrandet sein.
