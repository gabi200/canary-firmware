import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../i18n.dart';
import '../../state/providers.dart';

/// RO / EN / DE switch. Segment labels are language codes, or endonyms
/// ("Română", "English", "Deutsch") when [expanded]; spoken names are always
/// endonyms, so none of it is translated.
class LanguageToggle extends ConsumerWidget {
  const LanguageToggle({super.key, this.expanded = false});

  /// Full width with endonym labels (Settings); compact codes otherwise (app bar).
  final bool expanded;

  static const _endonyms = {'ro': 'Română', 'en': 'English', 'de': 'Deutsch'};

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final code = ref.watch(localeProvider).languageCode;
    return Semantics(
      container: true,
      label: context.l10n.language,
      child: SegmentedButton<String>(
        showSelectedIcon: false,
        style: expanded ? null : const ButtonStyle(visualDensity: VisualDensity.compact),
        segments: [
          for (final MapEntry(key: code, value: name) in _endonyms.entries)
            ButtonSegment(
              value: code,
              label: expanded ? Text(name) : Text(code.toUpperCase(), semanticsLabel: name),
              tooltip: expanded ? null : name,
            ),
        ],
        selected: {code},
        onSelectionChanged: (selection) =>
            ref.read(localeProvider.notifier).setLanguage(selection.first),
      ),
    );
  }
}
