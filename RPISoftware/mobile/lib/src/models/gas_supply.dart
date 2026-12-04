/// Gas-valve state for an incident: `state` is closed | partly_closed | open |
/// no_valves.
class GasSupply {
  const GasSupply({required this.applicable, required this.state, required this.nodes});

  final bool applicable;
  final String state;
  final List<Map<String, dynamic>> nodes;

  factory GasSupply.fromJson(Map<String, dynamic> j) => GasSupply(
        applicable: j['applicable'] == true,
        state: j['state'] is String ? j['state'] as String : 'no_valves',
        nodes: [
          for (final n in (j['nodes'] as List? ?? const []))
            if (n is Map<String, dynamic>) n,
        ],
      );

  bool get anyClosed => state == 'closed' || state == 'partly_closed';
}
