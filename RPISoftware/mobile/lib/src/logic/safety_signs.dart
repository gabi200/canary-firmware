/// Official ISO 7010 safety signs, the pictograms the EU mandates through
/// Directive 92/58/EEC and Romania through HG 971/2006 (SR EN ISO 7010).
///
/// `assets/signs/<code>.png` are Wikimedia Commons' renders of the public-domain
/// `File:ISO_7010_<code>.svg`, unmodified; the dashboard ships the same SVGs.
/// ISO 7010 signs carry no words; `en` / `ro` / `de` name them in tooltips and for
/// screen readers, in the app language (see [nameFor]).
enum SafetySign {
  e002('E002', 'Emergency exit', 'Ieșire de urgență', 'Notausgang'),
  e004('E004', 'Emergency telephone', 'Telefon de urgență', 'Notruftelefon'),
  e007('E007', 'Evacuation assembly point', 'Punct de adunare', 'Sammelstelle'),
  p001('P001', 'Prohibited', 'Interzis', 'Allgemeines Verbotszeichen'),
  p003('P003', 'No open flame', 'Interzis focul deschis', 'Keine offene Flamme'),
  p020('P020', 'Do not use lift in the event of fire', 'Nu folosiți liftul în caz de incendiu', 'Aufzug im Brandfall nicht benutzen'),
  p031('P031', 'Do not alter the state of the switch', 'Nu acționați întrerupătorul', 'Schalten verboten'),
  w001('W001', 'Warning', 'Atenție, pericol', 'Allgemeines Warnzeichen'),
  w011('W011', 'Slippery surface', 'Atenție, suprafață alunecoasă', 'Warnung vor Rutschgefahr'),
  w016('W016', 'Toxic material', 'Atenție, substanțe toxice', 'Warnung vor giftigen Stoffen'),
  w021('W021', 'Flammable material', 'Atenție, materiale inflamabile', 'Warnung vor feuergefährlichen Stoffen');

  const SafetySign(this.code, this.en, this.ro, this.de);
  final String code;
  final String en;
  final String ro;
  final String de; // DIN EN ISO 7010 designation; E002 and P003 shortened

  String get asset => 'assets/signs/$code.png';

  /// The sign's name for an app language code ('ro' | 'en' | 'de').
  String nameFor(String languageCode) => switch (languageCode) {
        'ro' => ro,
        'de' => de,
        _ => en,
      };
}

/// The ISO 7010 warning sign for a hazard type.
SafetySign hazardSign(String hazardType) => switch (hazardType) {
      'combustible_gas' => SafetySign.w021,
      'co' => SafetySign.w016,
      'water_leak' => SafetySign.w011,
      'seismic' => SafetySign.w001,
      // ISO 7010 has no smoke sign; ISO 3864-1 says use the general warning.
      _ => SafetySign.w001,
    };

/// Signs that back up `hazardDont()` for the same hazard type.
List<SafetySign> hazardAdviceSigns(String hazardType) => switch (hazardType) {
      'combustible_gas' => const [SafetySign.p020, SafetySign.p031, SafetySign.p003],
      'co' => const [SafetySign.e002],
      'water_leak' => const [SafetySign.p031],
      'seismic' => const [SafetySign.p020, SafetySign.p003, SafetySign.e002],
      _ => const [SafetySign.p020],
    };
