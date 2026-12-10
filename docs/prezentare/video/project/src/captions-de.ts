// German captions for the English voice (CanaryPromoDe), keyed by cue id in timing.ts.
// Terms follow website/lib/i18n.ts (de): Luftsensor, Wassersensor, Hub, WLAN, Leitstelle, Bewohner, „Ich bin in Sicherheit“.
// c17 ("Canary.") stays uncaptioned: the end card shows the lockup. c18 is captioned, because the end card's tagline is English.
export const CUE_TEXT_DE: Readonly<Record<string, string>> = {
  c1: 'Wenn in einer Wohnung Rauch entsteht, geht ein Alarm los.',
  c2: 'Aber er kann niemandem sagen, wo es angefangen hat, wie schnell es sich ausbreitet oder wer noch drinnen ist.',
  c3: 'Das ist Canary.',
  c4: 'Wie einst der Kanarienvogel im Bergwerk warnt Canary früh – und hilft dann, alle hinauszubringen.',
  c5: 'Sensoren in jeder Wohnung.',
  c6: 'Ein Hub im Gebäude. Und alle bleiben auf dem Laufenden.',
  c7: 'Jeder Luftsensor überwacht Kohlenmonoxid, Gas, Rauch und Anwesenheit und schlägt selbst Alarm, auch ohne WLAN.',
  c8: 'Bei Nässe schließt der Wassersensor sofort das Ventil.',
  c9: 'Es bleibt zu, bis alles trocken ist und jemand es zurücksetzt.',
  c11: 'Fällt einer aus, übernehmen die anderen.',
  c12: 'Eine lokale KI entwirft zu jedem Vorfall einen Bericht, und ein Prüfprogramm kontrolliert jede Zahl.',
  c13: 'Die Leitstelle sieht die Quelle, die Ausbreitung und wen sie zuerst erreichen muss.',
  c14: 'Die Bewohner bekommen Evakuierungsschritte, die an der Gefahr vorbeiführen.',
  c15: 'Ein Tippen meldet „Ich bin in Sicherheit“, und die Zahl der Bewohner ohne Rückmeldung sinkt in Echtzeit.',
  c16: 'Dazu Wiedergaben, Berichte und tägliche Übersichten zur Luftqualität, auf Englisch und Rumänisch.',
  c17: 'Canary.',
  c18: 'Vom ersten Messwert bis zum letzten Bewohner: niemand wird vergessen.',
};
