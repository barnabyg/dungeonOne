import {
  distinct,
  exactKeys,
  fail,
  id,
  integer,
  list,
  text,
} from "./json-shape.js";
import type { Mechanism } from "./mechanism-5e.js";

type Controls = Mechanism["controls"];

// Coordinates are thousandths of each square panel. The handout supplies
// two equal panels: a turnable reference and a fixed socket bed.
function readAxis(value: unknown, controls: Controls, where: string) {
  const axis = exactKeys(value, ["control", "centres", "labels"], where);
  const control = controls.find((c) => c.id === axis.control);
  if (!control) {
    fail(where + " control is unknown.");
  }
  const count = control.positions.length;
  const centres = list(axis.centres, where + " centres", count, count).map(
    (x) => integer(x, where + " centres", 170, 830),
  );
  if (
    centres.some((x, i) =>
      centres.slice(0, i).some((y) => Math.abs(x - y) < 340),
    )
  ) {
    fail(where + " centres overlap.");
  }
  const labels = list(axis.labels, where + " labels", count, count).map((x) =>
    text(x, where + " labels", 30),
  );
  distinct(
    labels,
    (x) => x.toLowerCase(),
    () => where + " labels must be distinct.",
  );
  return { control: control.id, centres, labels };
}

export function readVisual(value: unknown, controls: Controls, where: string) {
  const source = exactKeys(
    value,
    ["kind", "handout", "warning", "columns", "rows", "effects"],
    where,
  );
  if (source.kind !== "sockets") {
    fail(where + " kind is unsupported.");
  }
  const columns = readAxis(source.columns, controls, where + " columns");
  const rows = readAxis(source.rows, controls, where + " rows");
  if (controls.length !== 2 || columns.control === rows.control) {
    fail(where + " axes must cover both controls once.");
  }
  const effects = exactKeys(
    source.effects,
    ["failure", "disturbance", "success"],
    where + " effects",
  );
  if (effects.failure !== "impression") {
    fail(where + " effects failure must be impression.");
  }
  if (effects.success !== "release") {
    fail(where + " effects success must be release.");
  }
  const at = where + " effects disturbance";
  const dent = exactKeys(effects.disturbance, ["type", "x", "y"], at);
  if (dent.type !== "dent") {
    fail(at + " type must be dent.");
  }
  return {
    kind: source.kind,
    warning: text(source.warning, where + " warning", 180),
    handout: id(source.handout, where + " handout"),
    columns,
    rows,
    effects: {
      failure: effects.failure,
      success: effects.success,
      disturbance: {
        type: dent.type,
        x: integer(dent.x, at + " x", 40, 960),
        y: integer(dent.y, at + " y", 40, 960),
      },
    },
  } as const;
}
