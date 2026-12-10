// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for German (`de`).
class AppLocalizationsDe extends AppLocalizations {
  AppLocalizationsDe([String locale = 'de']) : super(locale);

  @override
  String get appTitle => 'Canary';

  @override
  String get language => 'Sprache';

  @override
  String get languageHint =>
      'Die Sensoranalyse vom Hub wird auf Englisch angezeigt.';

  @override
  String get settings => 'Einstellungen';

  @override
  String get modeBadge => 'Demo';

  @override
  String get modeRealAlarm => 'Echter Alarm in Canary Live';

  @override
  String get live => 'Live';

  @override
  String get reconnecting => 'Verbindung wird wiederhergestellt…';

  @override
  String get allClear => 'Alles in Ordnung';

  @override
  String get evacuateNow => 'JETZT EVAKUIEREN';

  @override
  String get onboardingTagline => 'Gebäudesicherheit für Bewohner';

  @override
  String get username => 'Benutzername';

  @override
  String get buildingId => 'Gebäude-ID';

  @override
  String get linkMyUnit => 'Meine Wohnung verknüpfen';

  @override
  String serverAddress(String url) {
    return 'Server: $url';
  }

  @override
  String get hubSearching => 'Hub wird gesucht…';

  @override
  String get hubNotFound =>
      'Kein Hub in diesem WLAN gefunden. Prüfen Sie, ob das Telefon mit dem WLAN des Gebäudes verbunden ist.';

  @override
  String get hubRetry => 'Erneut suchen';

  @override
  String get hubManualLabel => 'Hub-Adresse (z. B. 10.0.0.5)';

  @override
  String get hubManualConnect => 'Verbinden';

  @override
  String get hubManualFailed => 'Unter dieser Adresse antwortet kein Hub.';

  @override
  String loginFailed(String reason) {
    return 'Anmeldung fehlgeschlagen: $reason';
  }

  @override
  String get serverUnreachable =>
      'Server nicht erreichbar. Prüfen Sie Ihre Verbindung.';

  @override
  String serverError(int code) {
    return 'Serverfehler ($code)';
  }

  @override
  String get openEvacuationGuidance => 'Evakuierungshinweise öffnen';

  @override
  String get activeIncidents => 'Aktive Vorfälle';

  @override
  String get noActiveIncidents => 'Keine aktiven Vorfälle';

  @override
  String get yourBuildingMonitored => 'Ihr Gebäude wird überwacht.';

  @override
  String get buildingMonitored => 'Das Gebäude wird überwacht.';

  @override
  String get noActiveHazard =>
      'Keine aktive Gefahr. Sie werden sofort gewarnt, wenn etwas erkannt wird.';

  @override
  String get noActiveHazardInBuilding =>
      'Keine aktive Gefahr in diesem Gebäude.';

  @override
  String checkInsQueued(int count) {
    final intl.NumberFormat countNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String countString = countNumberFormat.format(count);

    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$countString Rückmeldungen in der Warteschlange',
      one: '1 Rückmeldung in der Warteschlange',
    );
    return '$_temp0';
  }

  @override
  String get hazardGasLeak => 'Gasleck';

  @override
  String get hazardCarbonMonoxide => 'Kohlenmonoxid';

  @override
  String get hazardWaterLeak => 'Wasserleck';

  @override
  String get hazardSeismic => 'Erdbeben';

  @override
  String get hazardSmoke => 'Rauch / Feinstaub';

  @override
  String get stateNormal => 'normal';

  @override
  String get stateDetection => 'Erkennung';

  @override
  String get stateVerification => 'Überprüfung';

  @override
  String get stateAlarm => 'Alarm';

  @override
  String get stateEscalation => 'Eskalation';

  @override
  String get stateEvacuation => 'Evakuierung';

  @override
  String get stateResolution => 'behoben';

  @override
  String get stateFalseAlarm => 'Fehlalarm';

  @override
  String get levelOk => 'ok';

  @override
  String get levelAttention => 'Achtung';

  @override
  String get levelDanger => 'Gefahr';

  @override
  String get levelUnknown => 'unbekannt';

  @override
  String get statusOffline => 'offline';

  @override
  String get statusNoData => 'keine Daten';

  @override
  String get occupied => 'belegt';

  @override
  String get empty => 'leer';

  @override
  String get homeStatus => 'Zustand der Wohnung';

  @override
  String get buildingSensors => 'Sensoren im Gebäude';

  @override
  String get statusNeedsAttention => 'Bitte prüfen';

  @override
  String get statusDanger => 'Gefahr';

  @override
  String get statusUnknown => 'Zustand unbekannt';

  @override
  String sensorsOnline(int online, int total) {
    final intl.NumberFormat onlineNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String onlineString = onlineNumberFormat.format(online);
    final intl.NumberFormat totalNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String totalString = totalNumberFormat.format(total);

    String _temp0 = intl.Intl.pluralLogic(
      total,
      locale: localeName,
      other: '$onlineString von $totalString Sensoren online',
      one: '$onlineString von 1 Sensor online',
    );
    return '$_temp0';
  }

  @override
  String activeIncidentCount(int count) {
    final intl.NumberFormat countNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String countString = countNumberFormat.format(count);

    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$countString aktive Vorfälle',
      one: '1 aktiver Vorfall',
    );
    return '$_temp0';
  }

  @override
  String get noRecentData => 'Keine aktuellen Daten';

  @override
  String get sensorOffline => 'Offline';

  @override
  String lastSeen(String status, String when) {
    return '$status · zuletzt gesehen $when';
  }

  @override
  String get kindAir => 'Luftsensor';

  @override
  String get kindWater => 'Wassersensor';

  @override
  String get kindSensor => 'Sensor';

  @override
  String get whatToDo => 'Was ist zu tun?';

  @override
  String get indicatorAirQuality => 'Luftqualität';

  @override
  String get indicatorCo => 'Kohlenmonoxid';

  @override
  String get indicatorGas => 'Gas';

  @override
  String get indicatorComfort => 'Raumklima';

  @override
  String get indicatorOccupancy => 'Belegung';

  @override
  String get indicatorLeak => 'Wasserleck';

  @override
  String get indicatorValve => 'Wasserventil';

  @override
  String get indicatorSeismic => 'Erschütterung';

  @override
  String get indicatorGasValve => 'Gasventil';

  @override
  String get trendRising => 'steigend';

  @override
  String get trendFalling => 'fallend';

  @override
  String get trendStable => 'stabil';

  @override
  String get loadingSensorStatus => 'Sensorstatus wird geladen…';

  @override
  String get sensorStatusUnavailable => 'Sensorstatus nicht verfügbar';

  @override
  String get hubUnreachable =>
      'Der Hub ist gerade nicht erreichbar. Zum Aktualisieren nach unten ziehen.';

  @override
  String get noSensorsConnected => 'Keine Sensoren verbunden';

  @override
  String get noSensorsHint =>
      'Der Sensorstatus erscheint hier, sobald sich ein Canary-Gerät mit dem Hub verbindet.';

  @override
  String get refreshFailed => 'Sensorstatus konnte nicht aktualisiert werden';

  @override
  String refreshFailedShowingFrom(String time) {
    return 'Aktualisierung fehlgeschlagen · Stand von $time';
  }

  @override
  String get timeJustNow => 'gerade eben';

  @override
  String minutesAgo(int minutes) {
    final intl.NumberFormat minutesNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String minutesString = minutesNumberFormat.format(minutes);

    return 'vor $minutesString Min.';
  }

  @override
  String hoursAgo(int hours) {
    final intl.NumberFormat hoursNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String hoursString = hoursNumberFormat.format(hours);

    String _temp0 = intl.Intl.pluralLogic(
      hours,
      locale: localeName,
      other: 'vor $hoursString Std.',
    );
    return '$_temp0';
  }

  @override
  String get offlineShowingSavedRoute => 'Offline · gespeicherte Route';

  @override
  String get minimize => 'Minimieren';

  @override
  String get dontGas =>
      'Benutzen Sie keinen Aufzug, keine Lichtschalter und kein offenes Feuer.';

  @override
  String get dontCo =>
      'Bleiben Sie nicht drinnen. Gehen Sie sofort an die frische Luft.';

  @override
  String get dontSmoke =>
      'Bleiben Sie unter dem Rauch in Bodennähe. Benutzen Sie keinen Aufzug.';

  @override
  String get dontWaterLeak =>
      'Berühren Sie keine elektrischen Geräte oder Schalter in der Nähe von Wasser.';

  @override
  String get dontSeismic =>
      'Benutzen Sie keinen Aufzug, kein offenes Feuer und keine elektrischen Schalter, bis Gas und Schäden geprüft sind.';

  @override
  String get doSeismic =>
      'Gehen Sie in Deckung und halten Sie sich fest. Halten Sie Abstand zu Fenstern. Wenn das Beben aufhört und es Schäden gibt, verlassen Sie das Gebäude über die Treppe.';

  @override
  String get gasClosedBanner => 'Gaszufuhr vorsorglich abgesperrt';

  @override
  String get dontDefault => 'Benutzen Sie keinen Aufzug.';

  @override
  String get routeCrossesHazard =>
      'Diese Route führt nahe an der Gefahr vorbei. Nutzen Sie wenn möglich einen anderen gekennzeichneten Ausgang und rufen Sie 112 an.';

  @override
  String get routeUnchecked =>
      'Wir konnten diese Route nicht mit der Gefahr abgleichen. Folgen Sie den gekennzeichneten Ausgängen, halten Sie Abstand zur Gefahr und rufen Sie im Zweifel 112 an.';

  @override
  String get evacuationRoute => 'Fluchtweg';

  @override
  String get useNearestExit =>
      'Nutzen Sie den nächsten gekennzeichneten Ausgang';

  @override
  String get useNearestExitDetail =>
      'Nehmen Sie die Treppe (nicht den Aufzug) zur Sammelstelle im Freien. Gehen Sie nicht zurück ins Gebäude.';

  @override
  String checkInSent(String status) {
    return 'Rückmeldung gesendet: $status';
  }

  @override
  String get checkInQueued =>
      'Offline — Rückmeldung gespeichert, wird automatisch gesendet';

  @override
  String get dial112 => 'Wählen Sie 112 auf Ihrem Telefon';

  @override
  String checkedIn(String status) {
    return 'Rückmeldung: $status';
  }

  @override
  String get change => 'Ändern';

  @override
  String get imOutAndSafe => 'Ich bin draußen und sicher';

  @override
  String get iNeedHelp => 'Ich brauche Hilfe';

  @override
  String get call112 => '112 anrufen';

  @override
  String get imSafeStillInside => 'Ich bin sicher, aber noch drinnen';

  @override
  String get hazardCleared => 'Die Gefahr ist vorüber.';

  @override
  String get returnAction => 'Zurück';

  @override
  String get startHere => 'Hier beginnen';

  @override
  String avoidZone(String zone) {
    return 'Meiden: $zone';
  }

  @override
  String routeStep(int step, int total, String label) {
    return 'Schritt $step von $total: $label.';
  }

  @override
  String get evacuationOrdered => 'Evakuierung angeordnet';

  @override
  String get incidentResolved => 'Vorfall behoben';

  @override
  String get incidentDismissed => 'Vorfall verworfen';

  @override
  String actionFailed(String reason) {
    return 'Aktion fehlgeschlagen: $reason';
  }

  @override
  String get victimAccounting => 'Personenerfassung';

  @override
  String get couldNotLoadAccounting =>
      'Personenerfassung konnte nicht geladen werden';

  @override
  String get metricOccupants => 'Anwesende';

  @override
  String get metricAccounted => 'Erfasst';

  @override
  String get metricUnaccounted => 'Nicht erfasst';

  @override
  String get metricNeedHelp => 'Brauchen Hilfe';

  @override
  String get residentAccountability => 'Rückmeldungen der Bewohner';

  @override
  String get couldNotLoadRoster => 'Bewohnerliste konnte nicht geladen werden';

  @override
  String get noResidentsRegistered => 'Keine Bewohner registriert.';

  @override
  String get rosterNeedsHelp => 'Braucht Hilfe';

  @override
  String get rosterSafeOutside => 'Sicher — draußen';

  @override
  String get rosterSafeInside => 'Sicher — drinnen';

  @override
  String get rosterNoResponse => 'Keine Antwort';

  @override
  String get rosterAwaiting => 'Ausstehend';

  @override
  String get orderEvacuation => 'Evakuierung anordnen';

  @override
  String get resolve => 'Beheben';

  @override
  String get dismiss => 'Verwerfen';

  @override
  String get account => 'Mein Konto';

  @override
  String get roleResident => 'Bewohner';

  @override
  String get roleManager => 'Hausverwaltung';

  @override
  String get roleDispatcher => 'Leitstelle';

  @override
  String get roleAdmin => 'Systemadmin';

  @override
  String get presenceContribution => 'Anwesenheit teilen';

  @override
  String get sharePresence => 'Meine Anwesenheit bei Vorfällen teilen';

  @override
  String get sharePresenceDetail =>
      'Hilft den Einsatzkräften zu erkennen, wer noch im Gebäude ist. Anonym; wird nur während eines aktiven Vorfalls verwendet.';

  @override
  String get about => 'Über';

  @override
  String get aboutAppName => 'Canary für Bewohner';

  @override
  String aboutDisclaimer(String version) {
    return 'v$version — Sicherheits-App mit Hinweischarakter. Kein Ersatz für zertifizierte Melder.';
  }

  @override
  String get server => 'Server';

  @override
  String get signOut => 'Abmelden';

  @override
  String get notificationChannelName => 'Notfallwarnungen';

  @override
  String get notificationChannelDescription =>
      'Kritische Sicherheitsalarme im Gebäude (Gas, CO, Evakuierung).';

  @override
  String notifAlarmTitle(String hazard) {
    return 'ALARM: $hazard';
  }

  @override
  String notifAlarmBody(String hazard) {
    return '$hazard erkannt. Bereiten Sie sich auf die Evakuierung vor. Folgen Sie den Hinweisen.';
  }

  @override
  String get notifAlarmBodyWaterLeak =>
      'Wasserleck erkannt. Falls ein Absperrventil eingebaut ist, wurde es automatisch geschlossen. Meiden Sie den Bereich und prüfen Sie die Wohnung.';

  @override
  String get notifAlarmBodySmoke =>
      'Rauch oder viel Feinstaub erkannt. Prüfen Sie auf Rauch oder Feuer und lüften Sie, wenn es sicher ist. Bei einem Brand verlassen Sie die Wohnung und rufen Sie 112 an.';

  @override
  String get notifAlarmBodySeismic =>
      'Erdbebenerschütterungen im ganzen Gebäude erkannt. Gehen Sie in Deckung und halten Sie sich fest. Wenn das Beben aufhört, nehmen Sie die Treppe, nicht den Aufzug, und verlassen Sie das Gebäude, wenn es Schäden gibt. Das Gas wurde möglicherweise vorsorglich abgesperrt.';

  @override
  String notifEvacuateTitle(String hazard) {
    return 'JETZT EVAKUIEREN — $hazard';
  }

  @override
  String get notifEvacuateBody =>
      'Verlassen Sie das Gebäude über den sicheren Weg zur Sammelstelle. Melden Sie sich, wenn Sie in Sicherheit sind.';

  @override
  String notifEscalatedTitle(String hazard) {
    return '$hazard: eskaliert';
  }

  @override
  String get notifEscalatedBody =>
      'Vorfall an Überwachungs- und Notfallpartner weitergeleitet.';

  @override
  String notifAlertTitle(String hazard) {
    return 'Warnung: $hazard';
  }

  @override
  String get notifOpenForGuidance => 'Öffnen Sie Canary für Hinweise.';

  @override
  String get pushFallbackTitle => 'Canary-Warnung';

  @override
  String get measurements => 'Messwerte';

  @override
  String get rangeHourShort => '1h';

  @override
  String get range24hShort => '24h';

  @override
  String get range7dShort => '7T';

  @override
  String get rangeHour => 'Letzte Stunde';

  @override
  String get range24h => '24 Stunden';

  @override
  String get range7d => '7 Tage';

  @override
  String get inLastHour => 'in der letzten Stunde';

  @override
  String get inLast24h => 'in den letzten 24 Stunden';

  @override
  String get inLast7d => 'in den letzten 7 Tagen';

  @override
  String get tileTemperature => 'Temperatur';

  @override
  String get tileHumidity => 'Luftfeuchtigkeit';

  @override
  String get tileFineParticles => 'Feinstaub (PM2,5)';

  @override
  String get tileParticles => 'Staub (PM10)';

  @override
  String get tileGas => 'Gaswert';

  @override
  String get tileLeak => 'Leck';

  @override
  String get tileValve => 'Ventil';

  @override
  String get chipAir => 'Luft';

  @override
  String get chipWater => 'Wasser';

  @override
  String get noLeaks => 'Keine Lecks';

  @override
  String get gasOfWarning => 'der Warnschwelle';

  @override
  String get verdictGood => 'Gut';

  @override
  String get verdictModerate => 'Mäßig';

  @override
  String get verdictPoor => 'Schlecht';

  @override
  String get verdictDanger => 'Gefahr';

  @override
  String get verdictSafe => 'Sicher';

  @override
  String get verdictElevated => 'Erhöht';

  @override
  String get verdictNormal => 'Normal';

  @override
  String get verdictCool => 'Kühl';

  @override
  String get verdictComfortable => 'Angenehm';

  @override
  String get verdictWarm => 'Warm';

  @override
  String get verdictDryAir => 'Trockene Luft';

  @override
  String get verdictHumidityOk => 'Normal';

  @override
  String get verdictHumid => 'Feucht';

  @override
  String get verdictDry => 'Trocken';

  @override
  String get verdictLeak => 'Leck';

  @override
  String get approx => 'Ca.';

  @override
  String get warmingUp => 'Sensor wärmt sich auf';

  @override
  String get warmingUpShort => 'Wärmt auf';

  @override
  String noReadings(String range) {
    return 'Keine Messwerte $range.';
  }

  @override
  String get historyFailed => 'Die Messwerte konnten nicht geladen werden.';

  @override
  String get retry => 'Erneut versuchen';

  @override
  String lastLeak(String time) {
    return 'Letztes Leck: $time';
  }

  @override
  String noLeakIn(String range) {
    return 'Kein Leck $range';
  }

  @override
  String get approxNote =>
      '≈ Ca.: im Inneren des Sensors gemessen, kann daher leicht vom Raum abweichen.';

  @override
  String get analysisDetails => 'Details der Analyse';

  @override
  String tileSemantics(String label, String value, String word, String min,
      String max, String range) {
    return '$label: $value, $word. Zwischen $min und $max $range.';
  }

  @override
  String spokenTemperature(String value) {
    return 'etwa $value Grad';
  }

  @override
  String spokenHumidity(String value) {
    return 'etwa $value Prozent';
  }

  @override
  String spokenParticles(String value) {
    return '$value Mikrogramm pro Kubikmeter';
  }

  @override
  String spokenCo(String value) {
    return '$value Teile pro Million';
  }

  @override
  String spokenGas(String value) {
    return '$value Prozent der Warnschwelle';
  }

  @override
  String get careProfileTitle => 'Notfallprofil';

  @override
  String get careProfileSettingsSubtitle =>
      'Zuerst Hilfe für alle zu Hause, die nicht allein hinauskommen';

  @override
  String get careEmptyBody =>
      'Wenn jemand bei Ihnen zu Hause im Notfall nicht allein hinauskommt (Großeltern, ein kleines Kind), fügen Sie die Person hier hinzu. Leitstelle und Hausverwaltung sehen diese Angaben nur während eines Notfalls, damit dieser Person zuerst geholfen wird.';

  @override
  String get careAddPerson => 'Person hinzufügen';

  @override
  String get careSelfBadge => 'Ich';

  @override
  String get careForMe => 'Für mich';

  @override
  String get careForOther => 'Eine andere Person zu Hause';

  @override
  String get careName => 'Name';

  @override
  String get careNameRequired => 'Geben Sie einen Namen ein';

  @override
  String get careUnit => 'Wohnung';

  @override
  String get careNeedsLabel => 'Welche Hilfe wird benötigt?';

  @override
  String get careNote => 'Notiz (optional)';

  @override
  String get careNoteHint =>
      'Z. B. nutzt einen Rollator, schläft im hinteren Zimmer';

  @override
  String get careConsent =>
      'Ich bin einverstanden, dass Leitstelle und Hausverwaltung diese Gesundheitsangaben nur während eines Notfalls sehen, damit der Person, die Hilfe braucht, zuerst geholfen wird. Ich kann sie jederzeit löschen. Jeder Zugriff wird protokolliert.';

  @override
  String get careSaveHint =>
      'Zum Speichern: Einwilligung ankreuzen und einen Bedarf wählen oder eine Notiz schreiben.';

  @override
  String get careSave => 'Speichern';

  @override
  String get careNewTitle => 'Neues Profil';

  @override
  String get careEditTitle => 'Profil bearbeiten';

  @override
  String get careDelete => 'Profil löschen';

  @override
  String get careDeleteConfirmTitle => 'Profil löschen?';

  @override
  String get careDeleteConfirmBody => 'Die Angaben werden endgültig gelöscht.';

  @override
  String get cancel => 'Abbrechen';

  @override
  String get delete => 'Löschen';

  @override
  String get careSaved => 'Profil gespeichert';

  @override
  String get careDeleted => 'Profil gelöscht';

  @override
  String get careNotActive => 'Diese Funktion ist auf diesem Hub nicht aktiv.';

  @override
  String get careSelfExists => 'Sie haben bereits ein Profil für sich selbst.';

  @override
  String get careUnitNotYours =>
      'Diese Wohnung ist nicht mit Ihrem Konto verknüpft.';

  @override
  String get careInvalid =>
      'Prüfen Sie die Angaben: Wählen Sie mindestens einen Bedarf oder schreiben Sie eine Notiz.';

  @override
  String get careNoUnit =>
      'Wir konnten Ihre Wohnung nicht finden. Versuchen Sie es später erneut.';

  @override
  String get careLoadFailed =>
      'Die Notfallprofile konnten nicht geladen werden.';

  @override
  String get carePrivacyNote =>
      'Nur auf dem Hub des Gebäudes gespeichert, nicht auf diesem Telefon. Nur während eines Notfalls sichtbar. Sie können es jederzeit löschen.';

  @override
  String get needReducedMobility => 'Eingeschränkt mobil';

  @override
  String get needWheelchair => 'Rollstuhl';

  @override
  String get needBedridden => 'Bettlägerig';

  @override
  String get needHearingImpaired => 'Hört den Alarm nicht';

  @override
  String get needVisuallyImpaired => 'Blind oder sehbehindert';

  @override
  String get needMedicalDevice => 'Sauerstoff oder medizinisches Gerät';

  @override
  String get needYoungChild => 'Kleines Kind';

  @override
  String get needPet => 'Haustier';

  @override
  String get careHintTitle =>
      'Braucht jemand zu Hause Hilfe beim Hinauskommen?';

  @override
  String get careHintAction => 'Notfallprofil hinzufügen';

  @override
  String get householdTitle => 'Wer ist noch zu Hause?';

  @override
  String get householdOut => 'Draußen';

  @override
  String get householdInside => 'Noch drinnen';

  @override
  String get householdNeedsHelp => 'Braucht Hilfe';

  @override
  String householdSent(String status) {
    return 'Gesendet: $status';
  }

  @override
  String get householdSending => 'Wird gesendet…';

  @override
  String get householdFailed => 'Nicht gesendet — keine Verbindung.';

  @override
  String get householdLoadFailed => 'Ihre Wohnung konnte nicht geladen werden.';

  @override
  String householdPersonSemantics(String name) {
    return '$name, wo ist diese Person jetzt?';
  }

  @override
  String get accountName => 'Name';

  @override
  String get accountPhone => 'Telefon';

  @override
  String get accountPhoneHint =>
      'Unter dieser Nummer ruft Sie die Leitstelle im Notfall an';

  @override
  String get accountEmail => 'E-Mail';

  @override
  String get accountRole => 'Rolle';

  @override
  String get accountSaved => 'Konto gespeichert';

  @override
  String get accountNotAvailable =>
      'Das Bearbeiten des Kontos ist auf diesem Hub noch nicht verfügbar.';

  @override
  String get accountLoadFailed => 'Ihr Konto konnte nicht geladen werden.';

  @override
  String get accountPhoneInvalid =>
      'Geben Sie eine gültige Telefonnummer ein, z. B. 0722 123 456';

  @override
  String get accountEmailInvalid => 'Geben Sie eine gültige E-Mail-Adresse ein';

  @override
  String get accountReadOnlyNote =>
      'Benutzername, Rolle und Wohnung legt die Hausverwaltung fest.';

  @override
  String get accountEditHint => 'Name, Telefon und E-Mail bearbeiten';

  @override
  String get chipCoHigh => 'CO erhöht';

  @override
  String get chipCoDanger => 'CO gefährlich';

  @override
  String get chipGasHigh => 'Gaswert erhöht';

  @override
  String get chipGasDanger => 'Gaswert gefährlich';

  @override
  String get verifyingTitle => 'Ein mögliches Problem wird geprüft';

  @override
  String get verifyingCalm =>
      'Sie müssen noch nicht hinaus. Wir sagen Ihnen sofort, wenn doch.';

  @override
  String get attentionBody =>
      'Keine aktive Gefahr. Sehen Sie sich den unten markierten Raum an.';

  @override
  String get dangerBody =>
      'Prüfen Sie den unten markierten Raum und folgen Sie den Hinweisen.';

  @override
  String get statusUnknownBody =>
      'Die Sensoren haben sich noch nicht gemeldet. Ihr Status erscheint hier, sobald sie es tun.';

  @override
  String get healthImportButton => 'Aus Health (Apple) importieren';

  @override
  String get healthImporting => 'Health-Daten werden gelesen…';

  @override
  String get healthFoundTitle => 'In Health gefunden:';

  @override
  String get healthNothingFound =>
      'Keine passenden Daten gefunden. Sie können die Angaben selbst ausfüllen.';

  @override
  String get healthAccessNote =>
      'iOS teilt Apps nicht mit, ob der Zugriff verweigert wurde. Falls Sie ihn nicht erlaubt haben, aktivieren Sie ihn unter Einstellungen > Health > Datenzugriff & Geräte.';

  @override
  String get healthUnavailable =>
      'Health-Daten sind auf diesem Gerät nicht verfügbar.';

  @override
  String get healthReadFailed =>
      'Daten aus Health konnten nicht gelesen werden. Sie können die Angaben selbst ausfüllen.';

  @override
  String get healthFromProfile => 'aus dem Health-Profil';

  @override
  String healthFromSteadiness(String value) {
    return 'Gehstabilität $value %';
  }

  @override
  String healthFromAudiogram(String value) {
    return 'Audiogramm: $value dB auf dem besseren Ohr';
  }

  @override
  String get healthAdd => 'Hinzufügen';

  @override
  String get healthPrivacy =>
      'Wird nur auf diesem Telefon gelesen. Nichts wird gespeichert, bis Sie das Profil mit Ihrer Einwilligung speichern.';

  @override
  String healthSuggestionSemantics(String need, String source) {
    return '$need, $source. Zum Profil hinzufügen?';
  }

  @override
  String get range6hShort => '6h';

  @override
  String get range6h => '6 Stunden';

  @override
  String get inLast6h => 'in den letzten 6 Stunden';

  @override
  String chartThresholdWarn(String value) {
    return 'Warnschwelle $value';
  }

  @override
  String chartThresholdDanger(String value) {
    return 'Gefahrenschwelle $value';
  }

  @override
  String get chartNoData => 'keine Daten';

  @override
  String get chartNow => 'Jetzt';

  @override
  String get chartMin => 'Min.';

  @override
  String get chartMean => 'Durchschnitt';

  @override
  String get chartMax => 'Max.';

  @override
  String get chartWhatMeans => 'Was bedeutet das?';

  @override
  String get chartHint =>
      'Berühren und ziehen Sie im Diagramm, um den genauen Wert zu sehen.';

  @override
  String chartAt(String time, String value) {
    return 'Um $time: $value';
  }

  @override
  String get chartPrevMetric => 'Vorheriger Messwert';

  @override
  String get chartNextMetric => 'Nächster Messwert';

  @override
  String get explainTemperature =>
      'Im Inneren des Sensors gemessen, daher ungefähr; kann etwas wärmer sein als der Raum.';

  @override
  String get explainHumidity =>
      'Im Inneren des Sensors gemessen, ungefähr. Angenehm in Innenräumen: etwa 30–60 %.';

  @override
  String explainPm25(String warn) {
    return 'Feinstaub aus Rauch, vom Kochen oder aus der Außenluft. Je weniger, desto besser; der Sensor warnt ab $warn.';
  }

  @override
  String explainPm10(String warn) {
    return 'Gröberer Staub und Pollen. Der Sensor warnt ab $warn.';
  }

  @override
  String explainCo(String warn) {
    return 'Kohlenmonoxid ist ein geruchloses Gas. Der Sensor warnt Sie ab $warn.';
  }

  @override
  String get explainGas =>
      '% der Warnschwelle des Sensors, keine Konzentration. Über 100 % löst der Sensor Alarm aus.';

  @override
  String get explainLeak =>
      'Trocken oder nass, wie es der Wassersensor am Boden meldet.';

  @override
  String get homeViewList => 'Liste';

  @override
  String get homeViewSketch => 'Skizze';

  @override
  String get sketchCommonArea => 'Gemeinschaftsbereich';

  @override
  String get sketchAvoid => 'Meiden';

  @override
  String sensorCount(int count) {
    final intl.NumberFormat countNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String countString = countNumberFormat.format(count);

    String _temp0 = intl.Intl.pluralLogic(
      count,
      locale: localeName,
      other: '$countString Sensoren',
      one: '1 Sensor',
    );
    return '$_temp0';
  }

  @override
  String get sketchNoPositions =>
      'Die Lage der Räume ist noch nicht bekannt, daher werden sie der Reihe nach angezeigt.';

  @override
  String get sketchHint =>
      'Eine Skizze Ihrer Räume, nicht maßstabsgetreu. Tippen Sie auf einen Raum, um seine Sensoren zu sehen.';

  @override
  String get householdSettingsTitle => 'Meine Wohnung';

  @override
  String get householdSettingsSubtitle => 'Wer hier wohnt, und Einladungen';

  @override
  String get householdMembers => 'Personen mit Konto';

  @override
  String householdMemberSince(String date) {
    return 'seit $date';
  }

  @override
  String get householdPendingInvites => 'Offene Einladungen';

  @override
  String householdExpires(String when) {
    return 'Läuft ab: $when';
  }

  @override
  String householdInviteFor(String name) {
    return 'für $name';
  }

  @override
  String get householdRevoke => 'Einladung zurückziehen';

  @override
  String get householdInviteSomeone => 'Jemanden mit Konto einladen';

  @override
  String get householdLeave => 'Wohnung verlassen';

  @override
  String householdLeaveTitle(String unit) {
    return '$unit verlassen?';
  }

  @override
  String get householdLeaveBody =>
      'Sie sehen die Sensoren dieser Wohnung nicht mehr und erhalten keine Warnungen mehr für sie. Die Notfallprofile, die Sie für sie angelegt haben, werden gelöscht.';

  @override
  String get householdLeaveConfirm => 'Verlassen';

  @override
  String get householdLeft => 'Sie haben die Wohnung verlassen';

  @override
  String get householdEmpty => 'Mit Ihrem Konto ist keine Wohnung verknüpft.';

  @override
  String get householdTooManyInvites =>
      'Es gibt bereits 5 offene Einladungen. Ziehen Sie zuerst eine zurück.';

  @override
  String get inviteSheetTitle => 'Einladungslink';

  @override
  String get inviteCopy => 'Link kopieren';

  @override
  String get inviteCopied => 'Link kopiert';

  @override
  String get inviteSms => 'Per SMS senden';

  @override
  String get inviteEmail => 'Per E-Mail senden';

  @override
  String inviteExpiryHours(int hours) {
    final intl.NumberFormat hoursNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String hoursString = hoursNumberFormat.format(hours);

    String _temp0 = intl.Intl.pluralLogic(
      hours,
      locale: localeName,
      other: 'Läuft in $hoursString Stunden ab, nur einmal nutzbar.',
      one: 'Läuft in 1 Stunde ab, nur einmal nutzbar.',
    );
    return '$_temp0';
  }

  @override
  String inviteMessage(String unit, String url) {
    return 'Tritt unserer Wohnung ($unit) in Canary bei: $url';
  }

  @override
  String get inviteEmailSubject => 'Einladung zu Canary';

  @override
  String get careInviteMember =>
      'Hat die Person ein eigenes Konto? Schicken Sie eine Einladung';

  @override
  String get inviteCodeEntry => 'Ich habe einen Einladungscode';

  @override
  String get inviteCodeLabel => 'Einladungscode';

  @override
  String get inviteCodeHint => 'Code oder ganzen Link einfügen';

  @override
  String get inviteCodeInvalid => 'Das sieht nicht wie ein Einladungscode aus.';

  @override
  String get inviteContinue => 'Weiter';

  @override
  String get inviteTitle => 'Einladung';

  @override
  String inviteFrom(String inviter) {
    return '$inviter lädt Sie zum Beitritt ein';
  }

  @override
  String get inviteBuilding => 'Gebäude';

  @override
  String get inviteFloor => 'Etage';

  @override
  String inviteCareOffer(String inviter, String name) {
    return '$inviter hat ein Notfallprofil für Sie angelegt ($name). Möchten Sie es übernehmen?';
  }

  @override
  String get inviteTakeOver => 'Ja, dieses Profil übernehmen';

  @override
  String get inviteAccept => 'Annehmen';

  @override
  String get inviteDecline => 'Ablehnen';

  @override
  String inviteAccepted(String unit) {
    return 'Sie sind $unit beigetreten';
  }

  @override
  String get inviteInvalid =>
      'Diese Einladung ist nicht mehr gültig (abgelaufen, schon benutzt oder falsch eingegeben).';

  @override
  String get inviteStaff => 'Nur Bewohner können einer Wohnung beitreten.';

  @override
  String get inviteConflict =>
      'Sie können Ihre eigene Einladung nicht annehmen, oder Sie haben bereits ein Notfallprofil für sich selbst.';

  @override
  String get inviteNeedsConsent =>
      'Kreuzen Sie die Einwilligung an, um das Profil zu übernehmen.';

  @override
  String get inviteTooMany =>
      'Zu viele Versuche. Versuchen Sie es später erneut.';

  @override
  String get inviteLoginFirst =>
      'Melden Sie sich an, um die Einladung anzunehmen.';

  @override
  String get inviteLoading => 'Einladung wird geladen…';

  @override
  String get testSectionTitle => 'Sensor testen';

  @override
  String get testAlarmButton => 'Alarm testen (4 s)';

  @override
  String get testAlarmHint => 'Der Sensor piept und blinkt 4 Sekunden lang.';

  @override
  String get silenceAlarmButton => 'Alarm stummschalten';

  @override
  String get closeValveButton => 'Ventil schließen';

  @override
  String get openValveButton => 'Ventil öffnen';

  @override
  String get closeValveConfirmTitle => 'Ventil schließen?';

  @override
  String get closeValveConfirmBody =>
      'Das Ventil sperrt das Wasser in der Wohnung ab, bis Sie es wieder öffnen.';

  @override
  String get commonAreaTestNote =>
      'Nur die Hausverwaltung kann Sensoren in Gemeinschaftsbereichen testen.';

  @override
  String get testOfflineNote =>
      'Der Sensor ist offline. Sie können ihn testen, sobald er wieder verbunden ist.';

  @override
  String get runSent => 'Gesendet…';

  @override
  String get runAccepted => 'Erledigt';

  @override
  String runRejected(String reason) {
    return 'Abgelehnt: $reason';
  }

  @override
  String get runRejectedPlain => 'Abgelehnt';

  @override
  String get runTimeout => 'Keine Antwort';

  @override
  String get runTimeoutHint =>
      'Der Sensor hat nicht innerhalb von 15 Sekunden geantwortet.';

  @override
  String runFailed(String reason) {
    return 'Nicht gesendet: $reason';
  }

  @override
  String get commandTest => 'Alarmtest';

  @override
  String get commandSilence => 'Alarm stumm';

  @override
  String get commandOpen => 'Ventil öffnen';

  @override
  String get commandClose => 'Ventil schließen';

  @override
  String get cmdErrOffline => 'der Sensor ist offline';

  @override
  String get cmdErrTooSoon =>
      'warten Sie ein paar Sekunden zwischen den Befehlen';

  @override
  String get cmdErrNotYours => 'dieser Sensor ist nicht in Ihrer Wohnung';

  @override
  String get cmdErrInvalid => 'dieser Sensor nimmt diesen Befehl nicht an';

  @override
  String get cmdErrForbidden => 'Ihr Konto darf keine Befehle senden';

  @override
  String get detailSelfTest => 'Selbsttest gestartet';

  @override
  String get detailSilenced => 'Alarm stummgeschaltet';

  @override
  String get detailSelfTestBusy => 'ein Selbsttest läuft bereits';

  @override
  String get detailAlarmInactive => 'kein aktiver Alarm';

  @override
  String get detailOpen => 'Ventil offen';

  @override
  String get detailClosed => 'Ventil geschlossen';

  @override
  String get detailBusy => 'der Sensor führt gerade einen anderen Befehl aus';

  @override
  String get detailInvalidCommand => 'der Sensor kennt diesen Befehl nicht';

  @override
  String get detailSensorWet => 'der Sensor erkennt noch Wasser';

  @override
  String get detailSensorUninitialized => 'der Sensor startet noch';

  @override
  String get detailOtaActive => 'der Sensor wird aktualisiert';

  @override
  String get detailCommandRejected => 'der Sensor hat den Befehl abgelehnt';

  @override
  String get detailPersistenceFailed =>
      'der Ventilzustand konnte nicht gespeichert werden';

  @override
  String lastTest(String result, String when) {
    return 'Letzter Test: $result · $when';
  }

  @override
  String get lastTestNone => 'Noch nicht getestet';

  @override
  String get lastTestAccepted => 'bestanden';

  @override
  String get lastTestRejected => 'abgelehnt';

  @override
  String get lastTestTimeout => 'keine Antwort';

  @override
  String get lastTestSent => 'läuft';

  @override
  String get testMySensors => 'Meine Sensoren testen';

  @override
  String get testMySensorsSubtitle => 'Jeden Sensor kurz piepen lassen';

  @override
  String get testBuildingSensors => 'Sensoren testen';

  @override
  String get testBuildingSensorsSubtitle =>
      'Alle Sensoren im Gebäude, nach Raum';

  @override
  String get testAllAlarms => 'Alle Alarme testen';

  @override
  String get testAllHint =>
      'Die Luftsensoren Ihrer Wohnung piepen nacheinander, jeweils 4 Sekunden. Wasserventile werden nie geschlossen.';

  @override
  String testAllRunning(int done, int total) {
    final intl.NumberFormat doneNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String doneString = doneNumberFormat.format(done);
    final intl.NumberFormat totalNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String totalString = totalNumberFormat.format(total);

    return 'Test $doneString von $totalString…';
  }

  @override
  String testAllDone(int passed, int total) {
    final intl.NumberFormat passedNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String passedString = passedNumberFormat.format(passed);
    final intl.NumberFormat totalNumberFormat =
        intl.NumberFormat.decimalPattern(localeName);
    final String totalString = totalNumberFormat.format(total);

    return 'Fertig: $passedString von $totalString bestanden';
  }

  @override
  String get testAllNoAir => 'Keiner Ihrer Luftsensoren ist gerade online.';

  @override
  String get testAllNoAirHere =>
      'Keiner der Luftsensoren hier ist gerade online.';

  @override
  String testAllAlarmsIn(String scope) {
    return 'Alle Alarme testen · $scope';
  }

  @override
  String get testAllPickUnit =>
      'Wählen Sie oben eine Wohnung, um alle ihre Alarme auf einmal zu testen.';

  @override
  String get scopeWholeBuilding => 'Ganzes Gebäude';

  @override
  String get scopeAllHomes => 'Alle';

  @override
  String get scopeAllRooms => 'Alle Räume';

  @override
  String get scopePickUnit => 'Wohnung wählen';

  @override
  String get scopePickRoom => 'Raum wählen';

  @override
  String get checklistWaiting => 'Wartet';

  @override
  String get checklistSkipped => 'Offline, übersprungen';

  @override
  String get noOwnSensors => 'Keine Sensoren in Ihrer Wohnung gefunden.';

  @override
  String get statusOnline => 'online';

  @override
  String lastTestNoTime(String result) {
    return 'Letzter Test: $result';
  }

  @override
  String get cmdErrHubOffline =>
      'der Hub ist gerade nicht mit den Sensoren verbunden';

  @override
  String lastOtherCommand(String command, String result, String when) {
    return '$command: $result · $when';
  }

  @override
  String lastOtherCommandNoTime(String command, String result) {
    return '$command: $result';
  }

  @override
  String lastTestShort(String result, String when) {
    return 'Test: $result · $when';
  }

  @override
  String get homeAllWell => 'Alles in Ordnung';

  @override
  String get homeMonitored => 'Ihre Wohnung wird überwacht';

  @override
  String get homeEvacuateLine =>
      'Verlassen Sie das Gebäude jetzt über die Treppe, nicht mit dem Aufzug.';

  @override
  String get myRooms => 'Meine Räume';

  @override
  String get buildingSection => 'Gebäude';

  @override
  String get buildingNoIncidents => 'Gebäude: keine aktiven Vorfälle';

  @override
  String buildingIncident(String hazard) {
    return 'Gebäude: $hazard';
  }

  @override
  String get allSensors => 'Alle Sensoren';

  @override
  String get showSensors => 'Sensoren anzeigen';

  @override
  String get hideSensors => 'Sensoren ausblenden';

  @override
  String get expandSection => 'Anzeigen';

  @override
  String get collapseSection => 'Ausblenden';

  @override
  String get openRoom => 'Raum öffnen';

  @override
  String get appearance => 'Darstellung';

  @override
  String get themeAuto => 'Auto';

  @override
  String get themeLight => 'Hell';

  @override
  String get themeDark => 'Dunkel';

  @override
  String get themeHint => 'Auto folgt der Einstellung des Telefons.';

  @override
  String whereHome(String room) {
    return 'In Ihrer Wohnung: $room';
  }

  @override
  String whereMyFloor(String unit) {
    return 'Auf Ihrer Etage: $unit';
  }

  @override
  String whereMyFloorCommon(String area) {
    return 'Auf Ihrer Etage: $area (Gemeinschaftsbereich)';
  }

  @override
  String whereOtherFloor(String place) {
    return 'Auf einer anderen Etage: $place';
  }

  @override
  String whereCommonArea(String area) {
    return 'In einem Gemeinschaftsbereich: $area';
  }

  @override
  String whereBuilding(String place) {
    return 'Im Gebäude: $place';
  }

  @override
  String get whereUnknown => 'Im Gebäude (genauer Ort noch nicht bekannt)';

  @override
  String youAre(String home) {
    return 'Ihre Wohnung: $home';
  }

  @override
  String get whereNowQuestion => 'Wo sind Sie jetzt?';

  @override
  String get whereNowWhy => 'Ihre Antwort geht an die Hausverwaltung.';

  @override
  String get whereNowHome => 'Zu Hause';

  @override
  String get whereNowBuilding => 'Woanders im Gebäude';

  @override
  String get whereNowOutside => 'Draußen';

  @override
  String whereYouSaid(String where) {
    return 'Sie sind: $where';
  }

  @override
  String whereSent(String where) {
    return 'Gesendet: $where';
  }

  @override
  String get whereNotSent =>
      'Nicht gesendet: keine Verbindung. Ihre Antwort ist auf dem Telefon gespeichert; tippen Sie erneut darauf, um sie noch einmal zu senden.';

  @override
  String get adviceLeaveHomeNow =>
      'Die Gefahr ist in Ihrer Wohnung. Verlassen Sie sie jetzt, schließen Sie die Tür hinter sich und nehmen Sie die Treppe.';

  @override
  String get adviceLeaveHome =>
      'Nehmen Sie Telefon und Schlüssel mit, schließen Sie die Tür hinter sich und gehen Sie über den Weg unten hinaus.';

  @override
  String get adviceGetReady =>
      'Machen Sie sich bereit zum Gehen: Telefon, Schlüssel, Schuhe. Gehen Sie sofort, wenn Sie dazu aufgefordert werden oder die Gefahr näher kommt.';

  @override
  String get adviceLeaveBuilding =>
      'Verlassen Sie das Gebäude über die nächste Treppe. Gehen Sie nicht zurück, um Sachen zu holen, und benutzen Sie keinen Aufzug.';

  @override
  String adviceStayOut(String point) {
    return 'Bleiben Sie draußen und gehen Sie zur Sammelstelle: $point. Gehen Sie erst wieder hinein, wenn Ihnen gesagt wird, dass es sicher ist.';
  }

  @override
  String get adviceStayOutNoPoint =>
      'Bleiben Sie draußen, mit Abstand zum Gebäude. Gehen Sie erst wieder hinein, wenn Ihnen gesagt wird, dass es sicher ist.';

  @override
  String get dangerPlanTitle => 'Wo die Gefahr ist';

  @override
  String planCaption(String floor) {
    return '$floor · Skizze, nicht maßstabsgetreu';
  }

  @override
  String get planCaptionNoFloor => 'Skizze, nicht maßstabsgetreu';

  @override
  String get planYou => 'Sie';

  @override
  String get planDanger => 'Gefahr';

  @override
  String get planExit => 'Ausgang';

  @override
  String get affectedRoomsTitle => 'Betroffene Räume';

  @override
  String get roomTagSource => 'Ursprung';

  @override
  String get roomTagYours => 'Ihre Wohnung';

  @override
  String get classificationTitle => 'Sensorklassifizierung';

  @override
  String get classificationRule => 'Regelbasierte Bewertung';

  @override
  String get classificationModel => 'Nur zur Bewertung · Modell';

  @override
  String get classificationEvidence => 'Hinweise';

  @override
  String get classificationEstimate =>
      'Nur Schätzungen. Folgen Sie den Anweisungen aktiver Alarme.';

  @override
  String get classificationUnavailable => 'Nicht verfügbar';

  @override
  String get classificationNormal => 'Normales Muster';

  @override
  String get classificationUnknown => 'Unbekanntes Muster';

  @override
  String get classificationSmouldering => 'Schwelbrand';

  @override
  String get classificationFlaming => 'Offener Brand';

  @override
  String get classificationGas => 'Gasleck';

  @override
  String get classificationSteam => 'Dampf';

  @override
  String get classificationCooking => 'Kochen';

  @override
  String get classificationAerosol => 'Spray';

  @override
  String get classificationUpdated => 'Bewertet';

  @override
  String get navHome => 'Start';

  @override
  String get navHousehold => 'Haushalt';

  @override
  String get demoAccount => 'Demo-Konto';

  @override
  String get careHintShort => 'Wer braucht Hilfe beim Hinauskommen?';
}
