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
    graph_id: str
    graph_label: str
    advisory_label: str
    blocked_zones: list[str]
    at_risk_zones: list[str]
    stranded_people: int
    routes: list[dict]
    bottlenecks: list[dict]


def map_zone_to_graph(zone_id: str, graph: evacuation.Graph) -> str | None:
    if zone_id in graph.nodes:
        return zone_id
    mapped = _DEMO_ZONE_TO_GRAPH.get(zone_id)
    if mapped and mapped in graph.nodes:
        return mapped
    return None


def compute_live_evacuation(
    *,
    compromised_zone_ids: list[str],
    imminent_zone_ids: list[str] | None = None,
    graph: evacuation.Graph | None = None,
) -> LiveEvacuationResult:
    g = graph or evacuation.demo_graph()
    blocked_nodes: list[str] = []
    for zid in compromised_zone_ids:
        nid = map_zone_to_graph(zid, g)
        if nid and nid not in blocked_nodes:
            blocked_nodes.append(nid)

    at_risk_nodes: list[str] = []
    for zid in imminent_zone_ids or []:
        nid = map_zone_to_graph(zid, g)
        if nid and nid not in blocked_nodes and nid not in at_risk_nodes:
            at_risk_nodes.append(nid)

    scenario = evacuation.run(g, blocked_nodes)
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
        graph_id=g.id,
        graph_label=g.label,
        advisory_label="advisory dynamic rerouting — not a certified life-safety guarantee",
        blocked_zones=blocked_nodes,
        at_risk_zones=at_risk_nodes,
        stranded_people=scenario.stranded_people,
        routes=routes,
        bottlenecks=bottlenecks,
    )


def to_dict(res: LiveEvacuationResult) -> dict:
    return asdict(res)
