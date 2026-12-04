import assert from "node:assert/strict";
import test from "node:test";
import { gasSupplyLine, intensityWord } from "../src/lib/seismic.ts";

test("intensity word bands on peak ground acceleration (g)", () => {
  assert.equal(intensityWord(0), "light");
  assert.equal(intensityWord(0.049), "light");
  assert.equal(intensityWord(0.05), "moderate");
  assert.equal(intensityWord(0.149), "moderate");
  assert.equal(intensityWord(0.15), "strong");
  assert.equal(intensityWord(0.299), "strong");
  assert.equal(intensityWord(0.3), "severe");
  assert.equal(intensityWord(1.2), "severe");
});

const node = (state) => ({ node_id: "n", zone_id: "z", label: "Room", state, reason: null });
const supply = (state, states) => ({ incident_id: "i", applicable: true, state, nodes: states.map(node) });

test("gas supply line picks the summary string and counts rooms", () => {
  assert.deepEqual(gasSupplyLine(supply("closed", ["closed", "closed", "closed"])), {
    key: "gas.closedAll", vars: { n: 3 }, tone: "",
  });
  assert.deepEqual(gasSupplyLine(supply("partly_closed", ["closed", "open", "closed"])), {
    key: "gas.partly", vars: { closed: 2, n: 3 }, tone: "t-attention",
  });
  assert.deepEqual(gasSupplyLine(supply("open", ["open", "open"])), {
    key: "gas.open", vars: { n: 2 }, tone: "t-attention",
  });
  assert.deepEqual(gasSupplyLine(supply("no_valves", [])), { key: "gas.noValves", vars: {}, tone: "muted" });
});

test("no gas supply line when the incident is not an earthquake", () => {
  assert.equal(gasSupplyLine({ ...supply("no_valves", []), applicable: false }), null);
});
