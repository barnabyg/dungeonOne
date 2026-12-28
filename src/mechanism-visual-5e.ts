import {
  distinct,
  exactKeys,
  fail,
  id,
  integer,
  isRecord,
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

function readRotation(value: unknown, controls: Controls, where: string) {
  const control = controls.find((c) => c.id === value);
  if (!control?.disc) {
    fail(where + " must name a disc.");
  }
  return {
    control: control.id,
    disc: control.disc,
    positions: control.positions,
  };
}

// The sample and target are square crops, in thousandths of the
// original image width and height respectively.
function readCrop(value: unknown, where: string) {
  const crop = exactKeys(value, ["x", "y", "width", "height"], where);
  const x = integer(crop.x, where + " x", 0, 999);
  const y = integer(crop.y, where + " y", 0, 999);
  return {
    x,
    y,
    width: integer(crop.width, where + " width", 1, 1000 - x),
    height: integer(crop.height, where + " height", 1, 1000 - y),
  };
}

function readShutter(value: unknown, controls: Controls, where: string) {
  const source = exactKeys(
    value,
    ["kind", "handout", "rotation", "sample", "target"],
    where,
  );
  const rotation = readRotation(source.rotation, controls, where + " rotation");
  if (controls.length !== 1 || rotation.positions.length !== 4) {
    fail(where + " rotation requires a single four-position disc.");
  }
  const sample = readCrop(source.sample, where + " sample");
  const target = readCrop(source.target, where + " target");
  if (
    sample.x < target.x + target.width &&
    target.x < sample.x + sample.width &&
    sample.y < target.y + target.height &&
    target.y < sample.y + sample.height
  ) {
    fail(where + " target overlaps sample.");
  }
  return {
    kind: "shutter",
    handout: id(source.handout, where + " handout"),
    rotation,
    sample,
    target,
    effects: { failure: "projection", success: "projection" },
  } as const;
}

function readDiscs(value: unknown, controls: Controls, where: string) {
  const source = exactKeys(value, ["kind", "handout", "rotations"], where);
  const at = where + " rotations";
  const rotations = list(source.rotations, at, 3, 3).map((entry, index) =>
    readRotation(entry, controls, at + " " + (index + 1)),
  );
  distinct(
    rotations,
    (binding) => binding.control,
    () => at + " must bind each disc exactly once.",
  );
  for (const { control, positions } of rotations) {
    if (
      positions.length !== 3 ||
      !positions.every((symbol) => ["hammer", "pick", "crown"].includes(symbol))
    ) {
      fail(at + " " + control + " requires hammer, pick and crown.");
    }
  }
  return {
    kind: "discs",
    handout: id(source.handout, where + " handout"),
    rotations,
    effects: { failure: "link", success: "withdraw" },
  } as const;
}

export function readVisual(value: unknown, controls: Controls, where: string) {
  if (isRecord(value) && value.kind === "discs") {
    return readDiscs(value, controls, where);
  }
  if (isRecord(value) && value.kind === "shutter") {
    return readShutter(value, controls, where);
  }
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
