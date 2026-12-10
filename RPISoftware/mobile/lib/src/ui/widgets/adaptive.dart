import 'dart:math' as math;

import 'package:flutter/material.dart';

/// Width breakpoints for tablets, in logical pixels (Material's window size classes):
/// from [kMediumWidth] the tabs move to a side rail; from [kExpandedWidth] screens with
/// two kinds of content (status and rooms, guidance and check-in) show them side by side.
const kMediumWidth = 600.0;
const kExpandedWidth = 840.0;

/// The widest a column of text, settings or a form gets; wider screens centre it.
const kReadableWidth = 760.0;

/// True when the screen is at least [kMediumWidth] wide (a tablet, or a phone in landscape).
bool isMediumWidth(BuildContext context) => MediaQuery.sizeOf(context).width >= kMediumWidth;

/// Side insets that centre content of at most [maxWidth] in [available] width, never
/// below [min]: give them to a list's padding so it still scrolls from the screen edges.
EdgeInsets readableInsets(double available, {double maxWidth = kReadableWidth, double min = 0}) {
  final side = math.max(min, (available - maxWidth) / 2);
  return EdgeInsets.symmetric(horizontal: side);
}

/// Builds a scrollable body with [readableInsets] for the space it gets: on a phone the
/// insets are [min], on a tablet the content is centred at [maxWidth].
class ReadableWidth extends StatelessWidget {
  const ReadableWidth({super.key, required this.builder, this.maxWidth = kReadableWidth, this.min = 0});
  final Widget Function(BuildContext context, EdgeInsets sides) builder;
  final double maxWidth;
  final double min;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) =>
          builder(context, readableInsets(constraints.maxWidth, maxWidth: maxWidth, min: min)),
    );
  }
}
