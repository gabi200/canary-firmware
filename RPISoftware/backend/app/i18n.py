"""Romanian / English / German for backend-generated, user-facing text.

REST: clients send `Accept-Language`; a value starting with `ro` selects Romanian, `de`
German, anything else (or none) English (tr). German is for REST text (the dashboard);
notification preferences stay ro | en. Stored notifications use each recipient's own
preference (user_prefs, default Romanian; translate). WebSocket events stay English.
Room, floor and flat names are building data, stored in Romanian; English and German JSON
responses and messages carry them in that language (app/place_names.py).
The English source strings are the keys; templated strings are looked up by their
`str.format` template and formatted after translation, so whole sentences are
translated, never fragments. Text without a translation passes through unchanged.
"""

from __future__ import annotations

from contextvars import ContextVar

from starlette.datastructures import Headers, MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app import place_names

_lang: ContextVar[str] = ContextVar("canary_lang", default="en")
LANGUAGES = ("ro", "en")
DEFAULT_USER_LANGUAGE = "ro"  # a user's notifications when they have not chosen one

RO: dict[str, str] = {
    # indicator labels
    "Air quality": "Calitatea aerului",
    "Carbon monoxide": "Monoxid de carbon",
    "Combustible gas": "Gaz combustibil",
    "Comfort": "Confort",
    "Occupancy": "Ocupare",
    "Sensor health": "Starea senzorului",
    "Water leak": "Scurgere de apă",
    "Water valve": "Robinet de apă",
    # indicator values
    "No data": "Fără date",
    "Sensor fault": "Senzor defect",
    "Good": "Bună",
    "Moderate": "Moderată",
    "Unhealthy for sensitive groups": "Nesănătoasă pentru grupurile sensibile",
    "Unhealthy": "Nesănătoasă",
    "Very unhealthy": "Foarte nesănătoasă",
    "Hazardous": "Periculoasă",
    "Particulate alarm": "Alarmă de particule",
    "Particulate warning": "Avertizare de particule",
    "AQI {aqi}": "AQI {aqi}",
    "Safe": "Sigur",
    "Elevated": "Ridicat",
    "Dangerous": "Periculos",
    "Warming up": "Se încălzește",
    "Comfortable": "Confortabil",
    "Too cold": "Prea frig",
    "Too warm": "Prea cald",
    "Too dry": "Prea uscat",
    "Too humid": "Prea umed",
    "Occupied": "Ocupat",
    "Empty": "Liber",
    "Unknown": "Necunoscut",
    "Online": "Online",
    "Offline": "Deconectat",
    "Stale": "Date învechite",
    "Weak Wi-Fi": "Wi-Fi slab",
    "{minutes} min left": "încă {minutes} min",
    "Sensor not ready": "Senzor nepregătit",
    "Leak detected": "Scurgere detectată",
    "Leak cleared — inspect": "Scurgere oprită — verificați",
    "No leak": "Nicio scurgere",
    "Open": "Deschis",
    "Closed": "Închis",
    "Shaking": "Seism",
    "Gas valve": "Robinet gaz",
    "Earthquake shaking detected": "Seism detectat",
    "Drop, cover and hold on. When the shaking stops, check for gas smell and damage.":
        "Aplecați-vă, adăpostiți-vă și țineți-vă bine. După ce se oprește, verificați mirosul de gaz și avariile.",
    # node headlines
    "Sensor offline": "Senzor deconectat",
    "No recent data from the sensor": "Nu există date recente de la senzor",
    "Dangerous carbon monoxide level": "Nivel periculos de monoxid de carbon",
    "Gas leak detected": "Scurgere de gaz detectată",
    "Hazardous air: smoke or heavy particulates": "Aer periculos: fum sau multe particule",
    "Carbon monoxide is elevated": "Nivel ridicat de monoxid de carbon",
    "Gas level is elevated": "Nivel ridicat de gaz",
    "Air quality is unhealthy": "Calitatea aerului e nesănătoasă",
    "Uncomfortable: {conditions}": "Disconfort: {conditions}",
    "Weak Wi-Fi signal": "Semnal Wi-Fi slab",
    "Sensor warming up": "Senzorul se încălzește",
    "Air is good": "Calitatea aerului e bună",
    "Air quality is moderate": "Calitatea aerului e moderată",
    "No air quality data yet": "Încă nu există date despre calitatea aerului",
    "Water leak detected": "Scurgere de apă detectată",
    "Leak cleared — inspect the area": "Scurgere oprită — verificați zona",
    "Water supply is shut off": "Alimentarea cu apă e oprită",
    "Leak sensor not ready": "Senzorul de scurgere nu e pregătit",
    # advice
    "Check the sensor's power and Wi-Fi connection": "Verificați alimentarea senzorului și conexiunea Wi-Fi",
    "Move the sensor closer to the Wi-Fi router": "Mutați senzorul mai aproape de routerul Wi-Fi",
    "Leave the area now and call 112": "Părăsiți imediat zona și sunați la 112",
    "Do not use flames or switches; leave the area and call 112":
        "Nu folosiți flacără deschisă sau întrerupătoare; părăsiți zona și sunați la 112",
    "Check for smoke or fire; if there is a fire, leave and call 112":
        "Verificați dacă există fum sau foc; dacă e un incendiu, ieșiți și sunați la 112",
    "Open windows and turn off fuel-burning appliances":
        "Deschideți ferestrele și opriți aparatele care ard combustibil",
    "Ventilate and check the stove and gas connections": "Aerisiți și verificați aragazul și racordurile de gaz",
    "Ventilate if the outdoor air is clean, or run an air purifier":
        "Aerisiți dacă aerul de afară e curat sau porniți un purificator de aer",
    "Have the sensor checked by the installer": "Cereți instalatorului să verifice senzorul",
    "turn up the heating": "măriți încălzirea",
    "cool the room down": "răciți încăperea",
    "use a humidifier": "folosiți un umidificator",
    "ventilate to lower the humidity": "aerisiți pentru a reduce umiditatea",
    "Water supply was shut off automatically. Fix the leak and dry the sensor, then reopen the valve on the device.":
        "Alimentarea cu apă a fost oprită automat. Remediați scurgerea și uscați senzorul, "
        "apoi redeschideți robinetul de pe dispozitiv.",
    "Shut off the water supply and fix the leak": "Opriți alimentarea cu apă și remediați scurgerea",
    "Make sure the leak is fixed and the area is dry, then reopen the valve on the device":
        "Asigurați-vă că scurgerea e remediată și zona e uscată, apoi redeschideți robinetul de pe dispozitiv",
    "Reopen the valve on the device when it is safe": "Redeschideți robinetul de pe dispozitiv când e sigur",
    "Check that the leak sensor is connected": "Verificați dacă senzorul de scurgere e conectat",
    # building summary
    "All clear": "Totul e în regulă",
    "No sensors connected": "Niciun senzor conectat",
    # incident titles (building summary headline)
    "Gas leak": "Scurgere de gaz",
    "Smoke / particulates": "Fum / particule",
    "Earthquake": "Cutremur",
    "{hazard} ALARM": "ALARMĂ: {hazard}",
    "EVACUATE NOW — {hazard}": "EVACUAȚI ACUM — {hazard}",
    "{hazard} escalated": "{hazard} — incident escaladat",
    "{hazard} — all clear": "{hazard} — totul e în regulă",
    "{hazard} — stand down": "{hazard} — alarmă anulată",
    "normal": "normal",
    "detection": "detectare",
    "verification": "verificare",
    # notification bodies (stored per recipient, in their language)
    "{hazard} detected. Prepare to evacuate. Follow guidance.":
        "Pericol detectat: {hazard}. Pregătiți-vă de evacuare și urmați instrucțiunile.",
    "Water leak detected. If a shut-off valve is fitted, it closed automatically. "
    "Avoid the area and check the unit.":
        "Scurgere de apă detectată. Dacă este montat un robinet de închidere, acesta s-a închis automat. "
        "Evitați zona și verificați apartamentul.",
    "Smoke or heavy particulates detected. Check for smoke or fire and ventilate if safe. "
    "If there is a fire, leave and call 112.":
        "Fum sau multe particule detectate. Verificați dacă există fum sau foc și aerisiți dacă e sigur. "
        "Dacă e un incendiu, ieșiți și sunați la 112.",
    "Earthquake shaking detected across the building. Drop, cover and hold on. "
    "When the shaking stops, use the stairs, not the lift, and leave if there is damage. "
    "Gas may have been shut off as a precaution.":
        "Seism detectat în toată clădirea. Aplecați-vă, adăpostiți-vă și țineți-vă bine. "
        "După ce se oprește, folosiți scările, nu liftul, și ieșiți dacă există avarii. "
        "Gazul poate fi oprit ca măsură de precauție.",
    "The earthquake incident was closed by the building manager. "
    "Gas stays off until it is checked and reopened on site.":
        "Incidentul seismic a fost închis de administrator. "
        "Gazul rămâne oprit până este verificat și redeschis la fața locului.",
    "Evacuate via the safe route to the assembly point. Check in when safe.":
        "Evacuați pe traseul sigur până la punctul de adunare. Confirmați în aplicație când sunteți în siguranță.",
    "Earthquake escalated to the monitoring centre. Peak shaking {peak} g across {rooms} rooms.":
        "Cutremur escaladat către dispecerat. Seism maxim {peak} g în {rooms} camere.",
    "Incident escalated to monitoring/emergency partners.":
        "Incidentul a fost transmis dispeceratului de monitorizare și urgență.",
    "The hazard has cleared. It is safe to return per instructions.":
        "Pericolul a trecut. Vă puteți întoarce conform instrucțiunilor.",
    "The leak sensor is dry again. Once the leak is fixed, reopen the shut-off valve if one is fitted.":
        "Senzorul de scurgere e din nou uscat. După remedierea scurgerii, redeschideți robinetul de închidere, "
        "dacă există.",
    "Particulate levels are back to normal.": "Nivelul de particule a revenit la normal.",
    "The alert was a false alarm. No action needed.": "Alerta a fost o alarmă falsă. Nu e nevoie de nicio acțiune.",
    "Incident is now in state {state}.": "Incidentul este acum în starea: {state}.",
    "alarm": "alarmă",
    "escalation": "escaladare",
    "evacuation": "evacuare",
    "resolution": "rezolvat",
    "false_alarm": "alarmă falsă",
    # incident brief template (app.ai.brief): sentences, then the words put into them
    "{hazard} in {zone} since {time}; state: {state}, severity: {severity}.":
        "{hazard} în {zone} din {time}; stare: {state}, severitate: {severity}.",
    "Estimated source: {zone}, confidence {confidence}%.": "Sursa estimată: {zone}, încredere {confidence}%.",
    "The sensor pattern resembles {signature}.": "Tiparul senzorilor seamănă cu {signature}.",
    "People present (estimate): {present_estimate}; confirmed safe: {confirmed_safe}; "
    "need help: {need_help}; unaccounted: {unaccounted}.":
        "Persoane prezente (estimare): {present_estimate}; în siguranță: {confirmed_safe}; "
        "cer ajutor: {need_help}; neconfirmate: {unaccounted}.",
    "an unknown zone": "o zonă necunoscută",
    "false alarm": "alarmă falsă",
    "info": "informare",
    "warning": "avertizare",
    "critical": "critică",
    "a smouldering fire": "un foc mocnit",
    "a flaming fire": "un incendiu cu flacără",
    "a gas leak": "o scurgere de gaz",
    "steam": "abur",
    "cooking fumes": "fumul de la gătit",
    "an aerosol spray": "un spray cu aerosoli",
}


DE: dict[str, str] = {
    # indicator labels
    "Air quality": "Luftqualität",
    "Carbon monoxide": "Kohlenmonoxid",
    "Combustible gas": "Brennbares Gas",
    "Comfort": "Komfort",
    "Occupancy": "Belegung",
    "Sensor health": "Sensorzustand",
    "Water leak": "Wasserleck",
    "Water valve": "Wasserventil",
    # indicator values
    "No data": "Keine Daten",
    "Sensor fault": "Sensorfehler",
    "Good": "Gut",
    "Moderate": "Mäßig",
    "Unhealthy for sensitive groups": "Ungesund für empfindliche Gruppen",
    "Unhealthy": "Ungesund",
    "Very unhealthy": "Sehr ungesund",
    "Hazardous": "Gefährlich",
    "Particulate alarm": "Feinstaubalarm",
    "Particulate warning": "Feinstaubwarnung",
    "AQI {aqi}": "AQI {aqi}",
    "Safe": "Sicher",
    "Elevated": "Erhöht",
    "Dangerous": "Gefährlich",
    "Warming up": "Wärmt auf",
    "Comfortable": "Angenehm",
    "Too cold": "Zu kalt",
    "Too warm": "Zu warm",
    "Too dry": "Zu trocken",
    "Too humid": "Zu feucht",
    "Occupied": "Belegt",
    "Empty": "Leer",
    "Unknown": "Unbekannt",
    "Online": "Online",
    "Offline": "Offline",
    "Stale": "Veraltet",
    "Weak Wi-Fi": "Schwaches WLAN",
    "{minutes} min left": "noch {minutes} Min.",
    "Sensor not ready": "Sensor nicht bereit",
    "Leak detected": "Leck erkannt",
    "Leak cleared — inspect": "Leck behoben — prüfen",
    "No leak": "Kein Leck",
    "Open": "Offen",
    "Closed": "Geschlossen",
    "Shaking": "Erschütterung",
    "Gas valve": "Gasventil",
    "Earthquake shaking detected": "Erdbebenerschütterung erkannt",
    "Drop, cover and hold on. When the shaking stops, check for gas smell and damage.":
        "Auf den Boden, Deckung suchen, festhalten. Wenn das Beben aufhört, auf Gasgeruch und Schäden prüfen.",
    # node headlines
    "Sensor offline": "Sensor offline",
    "No recent data from the sensor": "Keine aktuellen Daten vom Sensor",
    "Dangerous carbon monoxide level": "Gefährlicher Kohlenmonoxidwert",
    "Gas leak detected": "Gasleck erkannt",
    "Hazardous air: smoke or heavy particulates": "Gefährliche Luft: Rauch oder viel Feinstaub",
    "Carbon monoxide is elevated": "Kohlenmonoxid ist erhöht",
    "Gas level is elevated": "Gaswert ist erhöht",
    "Air quality is unhealthy": "Luftqualität ist ungesund",
    "Uncomfortable: {conditions}": "Unbehaglich: {conditions}",
    "Weak Wi-Fi signal": "Schwaches WLAN-Signal",
    "Sensor warming up": "Sensor wärmt auf",
    "Air is good": "Die Luft ist gut",
    "Air quality is moderate": "Luftqualität ist mäßig",
    "No air quality data yet": "Noch keine Daten zur Luftqualität",
    "Water leak detected": "Wasserleck erkannt",
    "Leak cleared — inspect the area": "Leck behoben — Bereich prüfen",
    "Water supply is shut off": "Wasserzufuhr ist abgesperrt",
    "Leak sensor not ready": "Lecksensor nicht bereit",
    # advice
    "Check the sensor's power and Wi-Fi connection": "Stromversorgung und WLAN-Verbindung des Sensors prüfen",
    "Move the sensor closer to the Wi-Fi router": "Den Sensor näher an den WLAN-Router stellen",
    "Leave the area now and call 112": "Den Bereich sofort verlassen und 112 anrufen",
    "Do not use flames or switches; leave the area and call 112":
        "Kein offenes Feuer, keine Schalter betätigen; den Bereich verlassen und 112 anrufen",
    "Check for smoke or fire; if there is a fire, leave and call 112":
        "Auf Rauch oder Feuer prüfen; bei einem Brand das Gebäude verlassen und 112 anrufen",
    "Open windows and turn off fuel-burning appliances":
        "Fenster öffnen und Geräte mit Verbrennung ausschalten",
    "Ventilate and check the stove and gas connections": "Lüften und Herd sowie Gasanschlüsse prüfen",
    "Ventilate if the outdoor air is clean, or run an air purifier":
        "Lüften, wenn die Außenluft sauber ist, oder einen Luftreiniger einschalten",
    "Have the sensor checked by the installer": "Den Sensor vom Installateur prüfen lassen",
    "turn up the heating": "die Heizung höher stellen",
    "cool the room down": "den Raum abkühlen",
    "use a humidifier": "einen Luftbefeuchter verwenden",
    "ventilate to lower the humidity": "lüften, um die Luftfeuchtigkeit zu senken",
    "Water supply was shut off automatically. Fix the leak and dry the sensor, then reopen the valve on the device.":
        "Die Wasserzufuhr wurde automatisch abgesperrt. Leck beheben und Sensor trocknen, "
        "dann das Ventil am Gerät wieder öffnen.",
    "Shut off the water supply and fix the leak": "Wasserzufuhr absperren und das Leck beheben",
    "Make sure the leak is fixed and the area is dry, then reopen the valve on the device":
        "Sicherstellen, dass das Leck behoben und der Bereich trocken ist, dann das Ventil am Gerät wieder öffnen",
    "Reopen the valve on the device when it is safe": "Das Ventil am Gerät wieder öffnen, sobald es sicher ist",
    "Check that the leak sensor is connected": "Prüfen, ob der Lecksensor angeschlossen ist",
    # building summary
    "All clear": "Alles in Ordnung",
    "No sensors connected": "Keine Sensoren verbunden",
    # incident titles (building summary headline)
    "Gas leak": "Gasleck",
    "Smoke / particulates": "Rauch / Feinstaub",
    "Earthquake": "Erdbeben",
    "{hazard} ALARM": "ALARM: {hazard}",
    "EVACUATE NOW — {hazard}": "SOFORT EVAKUIEREN — {hazard}",
    "{hazard} escalated": "{hazard} — eskaliert",
    "{hazard} — all clear": "{hazard} — Entwarnung",
    "{hazard} — stand down": "{hazard} — Alarm aufgehoben",
    "normal": "normal",
    "detection": "Erkennung",
    "verification": "Überprüfung",
    # notification bodies (stored per recipient, in their language)
    "{hazard} detected. Prepare to evacuate. Follow guidance.":
        "Gefahr erkannt: {hazard}. Bereiten Sie sich auf die Evakuierung vor und folgen Sie den Anweisungen.",
    "Water leak detected. If a shut-off valve is fitted, it closed automatically. "
    "Avoid the area and check the unit.":
        "Wasserleck erkannt. Falls ein Absperrventil eingebaut ist, wurde es automatisch geschlossen. "
        "Meiden Sie den Bereich und prüfen Sie die Wohnung.",
    "Smoke or heavy particulates detected. Check for smoke or fire and ventilate if safe. "
    "If there is a fire, leave and call 112.":
        "Rauch oder viel Feinstaub erkannt. Prüfen Sie auf Rauch oder Feuer und lüften Sie, wenn es sicher ist. "
        "Bei einem Brand verlassen Sie das Gebäude und rufen 112 an.",
    "Earthquake shaking detected across the building. Drop, cover and hold on. "
    "When the shaking stops, use the stairs, not the lift, and leave if there is damage. "
    "Gas may have been shut off as a precaution.":
        "Erdbebenerschütterung im ganzen Gebäude erkannt. Auf den Boden, Deckung suchen, festhalten. "
        "Wenn das Beben aufhört, die Treppe statt des Aufzugs nehmen und bei Schäden das Gebäude verlassen. "
        "Das Gas wurde möglicherweise vorsorglich abgesperrt.",
    "The earthquake incident was closed by the building manager. "
    "Gas stays off until it is checked and reopened on site.":
        "Der Erdbebenvorfall wurde von der Hausverwaltung geschlossen. "
        "Das Gas bleibt abgesperrt, bis es vor Ort geprüft und wieder geöffnet wird.",
    "Evacuate via the safe route to the assembly point. Check in when safe.":
        "Evakuieren Sie über den sicheren Weg zur Sammelstelle. Melden Sie sich in der App, sobald Sie in Sicherheit sind.",
    "Earthquake escalated to the monitoring centre. Peak shaking {peak} g across {rooms} rooms.":
        "Erdbeben an die Leitstelle eskaliert. Maximale Erschütterung {peak} g in {rooms} Räumen.",
    "Incident escalated to monitoring/emergency partners.":
        "Vorfall an die Leitstelle und die Notdienste weitergeleitet.",
    "The hazard has cleared. It is safe to return per instructions.":
        "Die Gefahr ist vorüber. Sie können gemäß den Anweisungen zurückkehren.",
    "The leak sensor is dry again. Once the leak is fixed, reopen the shut-off valve if one is fitted.":
        "Der Lecksensor ist wieder trocken. Sobald das Leck behoben ist, das Absperrventil wieder öffnen, "
        "falls vorhanden.",
    "Particulate levels are back to normal.": "Die Feinstaubwerte sind wieder normal.",
    "The alert was a false alarm. No action needed.": "Die Warnung war ein Fehlalarm. Nichts zu tun.",
    "Incident is now in state {state}.": "Der Vorfall ist jetzt im Status: {state}.",
    "alarm": "Alarm",
    "escalation": "Eskalation",
    "evacuation": "Evakuierung",
    "resolution": "behoben",
    "false_alarm": "Fehlalarm",
    # incident brief template (app.ai.brief): sentences, then the words put into them
    "{hazard} in {zone} since {time}; state: {state}, severity: {severity}.":
        "{hazard} in {zone} seit {time}; Status: {state}, Schweregrad: {severity}.",
    "Estimated source: {zone}, confidence {confidence}%.": "Geschätzte Quelle: {zone}, Konfidenz {confidence} %.",
    "The sensor pattern resembles {signature}.": "Das Sensormuster ähnelt {signature}.",
    "People present (estimate): {present_estimate}; confirmed safe: {confirmed_safe}; "
    "need help: {need_help}; unaccounted: {unaccounted}.":
        "Anwesende Personen (Schätzung): {present_estimate}; bestätigt in Sicherheit: {confirmed_safe}; "
        "brauchen Hilfe: {need_help}; nicht gemeldet: {unaccounted}.",
    "an unknown zone": "einem unbekannten Bereich",
    "false alarm": "Fehlalarm",
    "info": "Info",
    "warning": "Warnung",
    "critical": "kritisch",
    "a smouldering fire": "einem Schwelbrand",
    "a flaming fire": "einem offenen Feuer",
    "a gas leak": "einem Gasleck",
    "steam": "Dampf",
    "cooking fumes": "Kochdunst",
    "an aerosol spray": "einem Aerosolspray",
}


_CATALOGS: dict[str, dict[str, str]] = {"ro": RO, "de": DE}


def language(accept_language: str | None) -> str:
    """`ro` / `de` when the header starts with it (e.g. `ro`, `de-DE,en;q=0.5`), else `en`."""
    value = (accept_language or "").strip().lower()
    return next((lang for lang in _CATALOGS if value.startswith(lang)), "en")


def translate(lang: str, text: str, **values: object) -> str:
    """`text` in `lang` (ro | en | de), then formatted with `values`."""
    template = _CATALOGS[lang].get(text, text) if lang in _CATALOGS else text
    if values and lang in place_names.LANGUAGES:  # "Smoke in Bucătărie" -> "Smoke in Kitchen"
        values = {k: place_names.localize(v, lang) if isinstance(v, str) else v for k, v in values.items()}
    return template.format(**values) if values else template


def tr(text: str, **values: object) -> str:
    """`text` in the current request's language, then formatted with `values`."""
    return translate(_lang.get(), text, **values)


def current_language() -> str:
    """The current request's language (ro | en | de), for text written elsewhere (e.g. on the AI node)."""
    return _lang.get()


class LanguageMiddleware:
    """Sets the language for one HTTP request from its `Accept-Language` header."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        lang = language(Headers(scope=scope).get("accept-language"))
        token = _lang.set(lang)
        try:
            await self.app(scope, receive, _localized_places(send, lang) if lang in place_names.LANGUAGES else send)
        finally:
            _lang.reset(token)


def _localized_places(send: Send, lang: str) -> Send:
    """`send` with the place names of a JSON response in `lang` (place_names.localize).
    The JSON body is held until it is complete; other responses pass straight through."""
    start: Message | None = None
    chunks: list[bytes] = []

    async def wrapped(message: Message) -> None:
        nonlocal start
        if message["type"] == "http.response.start":
            headers = Headers(raw=message.get("headers", []))
            is_json = headers.get("content-type", "").startswith("application/json")
            if is_json and "content-encoding" not in headers:
                start = message
                return
        elif message["type"] == "http.response.body" and start is not None:
            chunks.append(message.get("body", b""))
            if message.get("more_body"):
                return
            body = place_names.localize(b"".join(chunks).decode("utf-8"), lang).encode("utf-8")
            MutableHeaders(scope=start)["content-length"] = str(len(body))
            await send(start)
            await send({"type": "http.response.body", "body": body})
            return
        await send(message)

    return wrapped
