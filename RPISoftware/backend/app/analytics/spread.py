"""Graph-aware Bayesian hazard source localization & front-propagation spread forecast.

Upgrades 2D Euclidean centroid triangulation by reasoning over the building's zone
adjacency graph (corridors, doors, stairwells). Computes:
  1. Bayesian posterior probability per candidate source zone given observed levels
     and first-detection arrival times, plus an honest `uncertainty_radius_m` that
     tightens as more sensors corroborate.
  2. Front-propagation velocity (m/s) and ETA (seconds) for neighboring clear zones.

Pure, deterministic, zero third-party dependencies. Advisory only.
"""

from __future__ import annotations

import heapq
import math
from dataclasses import dataclass, field


@dataclass(frozen=True)
class ZoneNode:
    id: str
    label: str
    x: float = 0.0
    y: float = 0.0


@dataclass(frozen=True)
class ZoneEdge:
    a: str
    b: str
    length_m: float


@dataclass(frozen=True)
class HazardObservation:
    zone_id: str
    value: float
    baseline: float
    detected_ts: float | None = None


@dataclass(frozen=True)
class ZonePosterior:
    zone_id: str
    label: str
    probability: float  # 0..1, sums to 1 across candidates


@dataclass(frozen=True)
class BayesianLocalization:
    source_zone_id: str | None
    confidence: float
    uncertainty_radius_m: float
    n_contributors: int
    posteriors: list[ZonePosterior] = field(default_factory=list)


@dataclass(frozen=True)
class SpreadForecastItem:
    zone_id: str
    label: str
    current_state: str  # compromised | clear
    eta_seconds: int | None
    risk: str  # compromised | imminent | watch | clear
    from_zone_id: str | None


DEFAULT_DIFFUSION_MPS = 0.04  # ~2.4 m/min conservative indoor smoke/gas spread


def build_adjacency(
    nodes: dict[str, ZoneNode],
    edges: list[ZoneEdge],
) -> dict[str, list[tuple[str, float]]]:
    adj: dict[str, list[tuple[str, float]]] = {nid: [] for nid in nodes}
    for e in edges:
        if e.a in adj and e.b in adj and e.length_m > 0:
            adj[e.a].append((e.b, e.length_m))
            adj[e.b].append((e.a, e.length_m))
    # If graph has no explicit edges, connect each zone to its nearest neighbors via coordinates
    if not edges and len(nodes) > 1:
        ids = sorted(nodes)
        for i, a in enumerate(ids):
            na = nodes[a]
            dists = []
            for b in ids:
                if a == b:
                    continue
                nb = nodes[b]
                d = max(1.0, math.hypot(na.x - nb.x, na.y - nb.y))
                dists.append((d, b))
            dists.sort()
            for d, b in dists[:2]:
                if all(nb_id != b for nb_id, _ in adj[a]):
                    adj[a].append((b, round(d, 2)))
                if all(na_id != a for na_id, _ in adj[b]):
                    adj[b].append((a, round(d, 2)))
    return adj


def shortest_distances(adj: dict[str, list[tuple[str, float]]], start: str) -> dict[str, float]:
    dist = {start: 0.0}
    heap = [(0.0, start)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj.get(u, ()):
            nd = d + w
            if nd < dist.get(v, math.inf):
                dist[v] = nd
                heapq.heappush(heap, (nd, v))
    return dist


def localize_bayesian(
    nodes: dict[str, ZoneNode],
    edges: list[ZoneEdge],
    observations: list[HazardObservation],
    *,
    diffusion_scale_m: float = 6.0,
    speed_mps: float = DEFAULT_DIFFUSION_MPS,
) -> BayesianLocalization:
    active = [o for o in observations if o.value >= o.baseline and o.zone_id in nodes]
    if not active:
        return BayesianLocalization(None, 0.0, 0.0, 0, [])

    adj = build_adjacency(nodes, edges)
    ts_list = [o.detected_ts for o in active if o.detected_ts is not None]
    t_first = min(ts_list) if ts_list else None

    log_scores: dict[str, float] = {}
    for cand_id in nodes:
        dists = shortest_distances(adj, cand_id)
        score = 0.0
        for obs in active:
            d = dists.get(obs.zone_id, 50.0)
            excess = max(obs.value - obs.baseline, 0.0) / max(obs.baseline, 1.0)
            # Closer zones explain higher concentrations better
            score -= (d / diffusion_scale_m) * (1.0 + min(excess, 4.0))
            if t_first is not None and obs.detected_ts is not None:
                expected_dt = d / max(speed_mps, 0.01)
                observed_dt = obs.detected_ts - t_first
                score -= abs(observed_dt - expected_dt) / 90.0
        log_scores[cand_id] = score

    max_s = max(log_scores.values())
    exps = {k: math.exp(v - max_s) for k, v in log_scores.items()}
    total = sum(exps.values()) or 1.0
    posteriors = [
        ZonePosterior(zone_id=k, label=nodes[k].label, probability=round(exps[k] / total, 3))
        for k in sorted(exps, key=lambda zid: -exps[zid])
    ]
    top = posteriors[0]
    k_cnt = len(active)
    # Cap confidence honestly based on contributor count
    cap = {1: 0.48, 2: 0.74}.get(k_cnt, 0.92)
    confidence = round(min(cap, top.probability), 3)
    # Uncertainty radius shrinks as more sensors corroborate (6.5m -> 3.8m -> 2.0m)
    radius = round(max(1.8, 7.0 / math.sqrt(k_cnt) * (1.15 - 0.5 * confidence)), 1)
    return BayesianLocalization(
        source_zone_id=top.zone_id,
        confidence=confidence,
        uncertainty_radius_m=radius,
        n_contributors=k_cnt,
        posteriors=posteriors,
    )


def estimate_spread_speed(
    adj: dict[str, list[tuple[str, float]]],
    observations: list[HazardObservation],
) -> float:
    timed = sorted([o for o in observations if o.value >= o.baseline and o.detected_ts is not None], key=lambda o: o.detected_ts or 0.0)
    if len(timed) < 2:
        return DEFAULT_DIFFUSION_MPS
    origin = timed[0]
    dists = shortest_distances(adj, origin.zone_id)
    speeds: list[float] = []
    for obs in timed[1:]:
        dt = (obs.detected_ts or 0.0) - (origin.detected_ts or 0.0)
        d = dists.get(obs.zone_id, 0.0)
        if dt >= 5.0 and d > 0.5:
            speeds.append(d / dt)
    if not speeds:
        return DEFAULT_DIFFUSION_MPS
    avg = sum(speeds) / len(speeds)
    return max(0.015, min(0.5, avg))


def forecast_spread(
    nodes: dict[str, ZoneNode],
    edges: list[ZoneEdge],
    observations: list[HazardObservation],
) -> tuple[float, list[SpreadForecastItem]]:
    """Return (estimated_speed_mps, forecast_items) for every zone in the graph."""
    adj = build_adjacency(nodes, edges)
    active_ids = {o.zone_id for o in observations if o.value >= o.baseline and o.zone_id in nodes}
    if not active_ids:
        return 0.0, [
            SpreadForecastItem(n.id, n.label, "clear", None, "clear", None)
            for n in sorted(nodes.values(), key=lambda x: x.id)
        ]

    speed = estimate_spread_speed(adj, observations)
    items: list[SpreadForecastItem] = []

    # Precompute shortest distances from every compromised zone
    dists_from = {aid: shortest_distances(adj, aid) for aid in active_ids}

    for n in sorted(nodes.values(), key=lambda x: x.id):
        if n.id in active_ids:
            items.append(SpreadForecastItem(n.id, n.label, "compromised", 0, "compromised", n.id))
            continue
        best_d = math.inf
        best_src: str | None = None
        for aid, dmap in dists_from.items():
            d = dmap.get(n.id, math.inf)
            if d < best_d:
                best_d, best_src = d, aid
        if not math.isfinite(best_d):
            items.append(SpreadForecastItem(n.id, n.label, "clear", None, "clear", None))
            continue
        eta = max(15, int(round(best_d / speed)))
        if eta <= 180:
            risk = "imminent"
        elif eta <= 480:
            risk = "watch"
        else:
            risk = "clear"
        items.append(SpreadForecastItem(n.id, n.label, "clear", eta, risk, best_src))

    order = {"compromised": 0, "imminent": 1, "watch": 2, "clear": 3}
    items.sort(key=lambda x: (order[x.risk], x.eta_seconds if x.eta_seconds is not None else 999999))
    return round(speed, 3), items
