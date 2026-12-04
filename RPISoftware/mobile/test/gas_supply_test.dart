import 'package:canary_resident/src/i18n.dart';
import 'package:canary_resident/src/models/gas_supply.dart';
import 'package:canary_resident/src/ui/widgets/home_status_section.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('partly_closed and closed count as shut off', () {
    final g = GasSupply.fromJson({'applicable': true, 'state': 'partly_closed', 'nodes': []});
    expect(g.anyClosed, isTrue);
    expect(g.applicable, isTrue);
    expect(GasSupply.fromJson({'applicable': true, 'state': 'closed', 'nodes': []}).anyClosed, isTrue);
  });

  test('open and no_valves do not', () {
    expect(GasSupply.fromJson({'applicable': true, 'state': 'no_valves', 'nodes': []}).anyClosed, isFalse);
    expect(GasSupply.fromJson({'applicable': true, 'state': 'open', 'nodes': [{'node_id': 'n1'}]}).anyClosed, isFalse);
  });

  test('seismic and gas valve indicators have their own icon and fallback label', () {
    expect(indicatorIcon('seismic'), Icons.vibration);
    expect(indicatorIcon('gas_valve'), Icons.gas_meter_outlined);
    final en = lookupAppLocalizations(const Locale('en'));
    final ro = lookupAppLocalizations(const Locale('ro'));
    expect([en.indicatorLabel('seismic'), en.indicatorLabel('gas_valve')], ['Shaking', 'Gas valve']);
    expect([ro.indicatorLabel('seismic'), ro.indicatorLabel('gas_valve')], ['Seism', 'Robinet de gaz']);
  });
}
