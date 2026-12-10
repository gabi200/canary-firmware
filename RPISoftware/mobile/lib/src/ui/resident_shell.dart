import 'package:flutter/material.dart';

import '../i18n.dart';
import 'home_screen.dart';
import 'household_screen.dart';
import 'settings_screen.dart';
import 'widgets/adaptive.dart';

/// The resident's three places: Home, Household and Settings, as bottom tabs on
/// a phone and a side rail on a tablet (from [kMediumWidth]). The tabs stay built
/// (IndexedStack, kept by its key when the device turns), so Home keeps listening
/// for alarms and opens the alarm screen whichever tab is showing.
class ResidentShell extends StatefulWidget {
  const ResidentShell({super.key});

  @override
  State<ResidentShell> createState() => _ResidentShellState();
}

class _ResidentShellState extends State<ResidentShell> {
  var _index = 0;

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final divider = BorderSide(color: Theme.of(context).dividerColor);
    final rail = isMediumWidth(context);
    final places = [
      (icon: Icons.home_outlined, selected: Icons.home, label: l10n.navHome),
      (icon: Icons.group_outlined, selected: Icons.group, label: l10n.navHousehold),
      (icon: Icons.settings_outlined, selected: Icons.settings, label: l10n.settings),
    ];
    void select(int i) => setState(() => _index = i);

    return Scaffold(
      body: Row(children: [
        if (rail)
          DecoratedBox(
            decoration: BoxDecoration(border: Border(right: divider)),
            child: SafeArea(
              right: false,
              child: NavigationRail(
                selectedIndex: _index,
                labelType: NavigationRailLabelType.all,
                onDestinationSelected: select,
                destinations: [
                  for (final p in places)
                    NavigationRailDestination(icon: Icon(p.icon), selectedIcon: Icon(p.selected), label: Text(p.label)),
                ],
              ),
            ),
          ),
        Expanded(
          key: const ValueKey('resident-pages'),
          child: IndexedStack(
            index: _index,
            children: const [HomeScreen(), HouseholdScreen(), SettingsScreen()],
          ),
        ),
      ]),
      bottomNavigationBar: rail
          ? null
          : DecoratedBox(
              decoration: BoxDecoration(border: Border(top: divider)),
              child: NavigationBar(
                selectedIndex: _index,
                labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
                onDestinationSelected: select,
                destinations: [
                  for (final p in places)
                    NavigationDestination(icon: Icon(p.icon), selectedIcon: Icon(p.selected), label: p.label),
                ],
              ),
            ),
    );
  }
}
