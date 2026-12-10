import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../models/me.dart';
import 'providers.dart';

/// The signed-in account (`GET /me`), in memory for the session; null on a hub
/// without the endpoint. Rebuilt on login / logout.
class MeController extends AsyncNotifier<MeProfile?> {
  @override
  Future<MeProfile?> build() async {
    final session = ref.watch(sessionProvider);
    if (session == null) return null;
    return (await ref.watch(apiClientProvider).me())?.forBuilding(session.buildingId);
  }

  /// `PATCH /me` with only [changes]; the hub's answer (normalized phone, ...)
  /// becomes the new state. Throws [ApiException] (422 with field messages).
  Future<MeProfile> save(Map<String, String> changes) async {
    var me = await ref.read(apiClientProvider).updateMe(changes);
    final building = ref.read(sessionProvider)?.buildingId;
    if (building != null) me = me.forBuilding(building);
    state = AsyncData(me);
    return me;
  }
}

final meProvider = AsyncNotifierProvider<MeController, MeProfile?>(MeController.new);

/// Tells the hub the app language (`PATCH /me {"language"}`) after login and on
/// every language switch, so server-side notifications arrive in that language.
/// The hub speaks only ro / en, so German asks for English (it would answer 422
/// and keep sending Romanian). Older hubs answer 404 / 422: ignored.
final languageSyncProvider = Provider<void>((ref) {
  if (ref.watch(sessionProvider) == null) return;
  final language = ref.watch(languageCodeProvider.select((code) => code == 'ro' ? 'ro' : 'en'));
  ref.read(apiClientProvider).updateMe({'language': language}).then((_) {}, onError: (Object _) {});
});

/// Units of the resident's other buildings (from `/me`), to keep their care
/// profiles and household out of this building's screens. Empty on a hub
/// without `/me` (it answers null). A failing `/me` throws, so the caller's
/// provider shows its error and retry instead of listing both buildings.
Future<Set<String>> otherBuildingUnitIds(Ref ref) async =>
    (await ref.watch(meProvider.future))?.otherUnitIds ?? const {};
