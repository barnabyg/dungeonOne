import {
  distinct,
  exactKeys,
  fail,
  id,
  integer,
  isRecord,
  list,
  knownKeys,
  isOneOf,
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

function readFrame(value: unknown, where: string, confirmed: boolean) {
  if (value === null) {
    return null;
  }
  const frame = knownKeys(
    value,
    ["x", "y", "width", "height", "paint"],
    ["shape", "label", ...(confirmed ? ["description"] : [])],
    where,
  );
  const x = integer(frame.x, where + " x", 1, 999);
  const y = integer(frame.y, where + " y", 1, 599);
  const shape = frame.shape === undefined ? "box" : frame.shape;
  if (!isOneOf(["oval", "box", "text", "line", "rise"] as const, shape)) {
    fail(where + " shape is unsupported.");
  }
  if (
    !isOneOf(
      [
        "brass",
        "iron",
        "wood",
        "stone",
        "ink",
        "paper",
        "red",
        "blue",
        "green",
      ] as const,
      frame.paint,
    )
  ) {
    fail(where + " paint is unsupported.");
  }
  return {
    x,
    y,
    shape,
    paint: frame.paint,
    width: integer(frame.width, where + " width", 1, 2 * Math.min(x, 1000 - x)),
    height: integer(
      frame.height,
      where + " height",
      1,
      2 * Math.min(y, 600 - y),
    ),
    ...(frame.description === undefined
      ? {}
      : { description: text(frame.description, where + " description", 180) }),
    ...(frame.label !== undefined || shape === "text"
      ? { label: text(frame.label, where + " label", 30) }
      : {}),
  };
}

function readBoard(value: unknown, controls: Controls, where: string) {
  const source = exactKeys(
    value,
    [
      "kind",
      "description",
      "warning",
      "handouts",
      "bindings",
      "layers",
      "effects",
    ],
    where,
  );
  const handouts = list(source.handouts, where + " handouts", 8, 0).map((h) =>
    id(h, where + " handouts"),
  );
  distinct(
    handouts,
    (h) => h,
    () => where + " handouts must be distinct.",
  );
  const areas: { x: number; y: number }[] = [];
  function point(location: Record<string, unknown>, site: string) {
    const x = integer(location.x, site + " x", 65, 935);
    const y = integer(location.y, site + " y", 65, 535);
    if (areas.some((p) => Math.abs(p.x - x) < 130 && Math.abs(p.y - y) < 130)) {
      fail(site + " targets overlap.");
    }
    areas.push({ x, y });
    return { x, y };
  }
  function bound(key: unknown, site: string) {
    const control = controls.find((c) => c.id === key);
    if (!control || control.disc) {
      fail(site + " control must name a bounded control.");
    }
    return control;
  }
  const at = where + " bindings";
  const bindings = list(
    source.bindings,
    at,
    controls.length,
    controls.length,
  ).map((entry, i) => {
    const site = at + " " + (i + 1);
    const b = knownKeys(entry, ["control", "stops"], ["target", "name"], site);
    const control = bound(b.control, site);
    const count = control.positions.length;
    const stops = list(b.stops, site + " stops", count, count).map(
      (raw, index) => {
        const field = site + " stops " + (index + 1);
        const stop = exactKeys(raw, ["x", "y", "label"], field);
        return {
          ...point(stop, field),
          label: text(stop.label, field + " label", 30),
        };
      },
    );
    return {
      control: control.id,
      stops,
      ...(b.name === undefined
        ? {}
        : { name: text(b.name, site + " name", 60) }),
      ...(b.target === undefined
        ? {}
        : {
            target: point(
              exactKeys(b.target, ["x", "y"], site + " target"),
              site + " target",
            ),
          }),
    };
  });
  distinct(
    bindings,
    (b) => b.control,
    () => at + " must cover each control once.",
  );
  distinct(
    bindings.flatMap((b) => b.stops),
    (s) => s.label.toLowerCase(),
    () => at + " labels must be distinct.",
  );
  const ids = new Set<string>();
  function layers(raw: unknown, field: string) {
    return list(raw, where + " " + field, 128).map((entry, i) => {
      const site = where + " " + field + " layers " + (i + 1);
      const layer = knownKeys(entry, ["id", "frames"], ["control"], site);
      const key = id(layer.id, site + " id");
      if (ids.has(key)) {
        fail(site + " repeats id " + key);
      }
      ids.add(key);
      const control =
        layer.control === undefined ? undefined : bound(layer.control, site);
      const count = control?.positions.length ?? 1;
      const frames = list(layer.frames, site + " frames", count, count).map(
        (f, index) =>
          readFrame(
            f,
            site + " frames " + (index + 1),
            field === "effects failure",
          ),
      );
      if (!frames.some(Boolean)) {
        fail(site + " frames must include visible artwork.");
      }
      return { id: key, ...(control ? { control: control.id } : {}), frames };
    });
  }
  const effects = knownKeys(
    source.effects,
    ["success", "failure"],
    ["disturbance", "damage", "damageText"],
    where + " effects",
  );
  return {
    kind: "board",
    handouts,
    bindings,
    description: text(source.description, where + " description"),
    warning: text(source.warning, where + " warning", 180),
    layers: layers(source.layers, "base"),
    effects: {
      success: layers(effects.success, "effects success"),
      failure: layers(effects.failure, "effects failure"),
      ...(effects.disturbance === undefined
        ? {}
        : { disturbance: layers(effects.disturbance, "effects disturbance") }),
      ...(effects.damageText === undefined
        ? {}
        : {
            damageText: text(
              effects.damageText,
              where + " effects damageText",
              180,
            ),
          }),
      ...(effects.damage === undefined
        ? {}
        : { damage: layers(effects.damage, "effects damage") }),
    },
  } as const;
}

// An effect may span several layers, each hidden at some stops. At most
// three controls with twelve positions make it cheap to check every still.
export function validateBoardEffects(mechanism: Mechanism, where: string) {
  if (mechanism.visual?.kind !== "board") {
    return;
  }
  const { effects } = mechanism.visual;
  const { controls, disturbance } = mechanism;
  const settings: Record<string, number> = {};
  function visit(index: number) {
    const control = controls[index];
    if (control) {
      for (const i of control.positions.keys()) {
        settings[control.id] = i;
        visit(index + 1);
      }
      return;
    }
    const result = controls.every((c) => settings[c.id] === c.solution)
      ? "success"
      : disturbance && settings[disturbance.control] === disturbance.position
        ? "disturbance"
        : "failure";
    for (const key of [result, "damage"] as const) {
      const layers = effects[key];
      if (
        layers &&
        !layers.some(
          (layer) => layer.frames[layer.control ? settings[layer.control]! : 0],
        )
      ) {
        fail(
          where +
            " effects " +
            key +
            " must show artwork at " +
            JSON.stringify(settings),
        );
      }
    }
  }
  visit(0);
}

export function readVisual(value: unknown, controls: Controls, where: string) {
  if (isRecord(value) && value.kind === "board") {
    return readBoard(value, controls, where);
  }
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
