import 'package:flutter/widgets.dart';

import '../../theme.dart';

/// The Canary logo from the brand kit: the mark (before an app bar title, so
/// decorative) or the lockup with the wordmark (sign-in, read as "Canary").
/// Bitmaps at 1x/2x/3x from brand/scripts/apps-export.mjs, as the app has no
/// SVG package. The outline follows the theme; the bird stays canary yellow.
class CanaryLogo extends StatelessWidget {
  const CanaryLogo({super.key, this.lockup = false});

  final bool lockup;

  @override
  Widget build(BuildContext context) {
    final tone = context.palette.dark ? 'dark' : 'light';
    return Image.asset(
      'assets/brand/${lockup ? 'lockup' : 'mark'}-$tone.png',
      // The kit's minimum on screen is 24 px tall.
      height: lockup ? 48 : 24,
      semanticLabel: 'Canary',
      excludeFromSemantics: !lockup,
    );
  }
}
