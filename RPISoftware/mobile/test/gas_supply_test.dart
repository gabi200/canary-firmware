import 'package:canary_resident/src/models/gas_supply.dart';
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
}
