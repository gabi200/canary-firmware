"""Live incident -> dynamic evacuation rerouting & bottleneck analysis.

Connects the building's active incidents and predicted spread zones into the Dijkstra
evacuation graph (`app.scenario.evacuation`), automatically blocking compromised zones
and flagging congested corridors/stairs. Advisory only.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass

from app.scenario import evacuation

# Map bld_007 operational zone IDs onto demo_graph.json node IDs cleanly
_DEMO_ZONE_TO_GRAPH: dict[str, str] = {
    "zone_kitchen": "ap12",
    "zone_bedroom": "ap12",
    "zone_hallway": "corridor_3",
    "zone_boiler": "stair_a",
}


@dataclass(frozen=True)
class LiveEvacuationResult:
    routing_status: str
    graph_id: str | None
    graph_label: str | None
    advisory_label: str
    blocked_zones: list[str]
    at_risk_zones: list[str]
    unmapped_hazard_zones: list[str]
    stranded_people: int | None
    routes: list[dict]
    bottlenecks: list[dict]


def map_zone_to_graph(zone_id: str, graph: evacuation.Graph) -> str | None:
    mapped = _DEMO_ZONE_TO_GRAPH.get(zone_id)
    if mapped and mapped in graph.nodes:
        return mapped
    return None


def compute_live_evacuation(
    *,
    compromised_zone_ids: list[str],
    imminent_zone_ids: list[str] | None = None,
    graph: evacuation.Graph | None = None,
    building_id: str = "bld_007",
    building_zone_ids: set[str] | None = None,
    hazard_zone_ids: list[str] | None = None,
) -> LiveEvacuationResult:
    g = (graph or evacuation.demo_graph()) if building_id == "bld_007" else None
    hazard_zones = set(compromised_zone_ids) | set(imminent_zone_ids or []) | set(hazard_zone_ids or [])
    mapping = {
        zid: map_zone_to_graph(zid, g) if g and (building_zone_ids is None or zid in building_zone_ids) else None
        for zid in hazard_zones
    }
    unmapped = sorted(zid for zid, node_id in mapping.items() if node_id is None)
    if g is None or unmapped or (
        building_zone_ids is not None and not _DEMO_ZONE_TO_GRAPH.keys() <= building_zone_ids
    ):
        return LiveEvacuationResult(
            routing_status="unavailable", graph_id=None, graph_label=None,
            advisory_label="Routing unavailable: verified graph or hazard zone mapping missing",
            blocked_zones=[], at_risk_zones=[], unmapped_hazard_zones=unmapped,
            stranded_people=None, routes=[], bottlenecks=[],
        )

    blocked_nodes = {node for zid in compromised_zone_ids if (node := mapping[zid]) is not None}
    at_risk_nodes = {
        node for zid in imminent_zone_ids or [] if (node := mapping[zid]) is not None
    } - blocked_nodes
    scenario = evacuation.run(g, sorted(blocked_nodes), at_risk=at_risk_nodes)
    routes = []
    for r in scenario.rooms:
        routes.append({
            "room_id": r.room_id,
            "room_label": g.nodes[r.room_id].label if r.room_id in g.nodes else r.room_id,
            "people": r.people,
            "exit_id": r.exit_id,
            "exit_label": g.nodes[r.exit_id].label if (r.exit_id and r.exit_id in g.nodes) else None,
            "path": [g.nodes[nid].label if nid in g.nodes else nid for nid in r.path],
            "path_ids": r.path,
            "length_m": r.length_m,
            "stranded": r.exit_id is None,
            "uses_at_risk_zone": any(nid in at_risk_nodes for nid in r.path),
        })

    bottlenecks = []
    for load in scenario.loads:
        edge = g.edges.get(load.edge_id)
        label = (
            f"{g.nodes[edge.a].label} ↔ {g.nodes[edge.b].label}"
            if edge and edge.a in g.nodes and edge.b in g.nodes
            else load.edge_id
        )
        bottlenecks.append({
            "edge_id": load.edge_id,
            "label": label,
            "people": load.people,
            "capacity_ppm": load.capacity_ppm,
            "minutes_to_clear": load.minutes_to_clear,
            "congested": load.minutes_to_clear >= 1.5,
        })

    return LiveEvacuationResult(
        routing_status="available",
        graph_id=g.id,
        graph_label=g.label,
        advisory_label="Demo simulation with illustrative routes and headcounts",
        blocked_zones=sorted(blocked_nodes),
        at_risk_zones=sorted(at_risk_nodes),
        unmapped_hazard_zones=[],
        stranded_people=scenario.stranded_people,
        routes=routes,
        bottlenecks=bottlenecks,
    )


def to_dict(res: LiveEvacuationResult) -> dict:
    return asdict(res)
