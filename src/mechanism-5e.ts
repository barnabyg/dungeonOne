import {
  distinct,
  unique,
  fail,
  exactKeys,
  knownKeys,
  isRecord,
  id,
  integer,
  list,
  text,
} from "./json-shape.js";

import { readVisual } from "./mechanism-visual-5e.js";

type Control = Readonly<{
  id: string;
  positions: readonly string[];
  initial: number;
  solution: number;
  disc?: string;
  forward: string;
  backward: string;
}>;

export type Mechanism = Readonly<{
  controls: readonly Control[];
  visual?: ReturnType<typeof readVisual>;
  attempt: string;
  success: string;
  failure: string;
  sets: string;
  disturbance?: Readonly<{
    control: string;
    position: number;
    sets: string;
    failure: string;
    text: string;
  }>;
}>;

export type MechanismState = Readonly<{
  id: string;
  revision: number;
  positions: readonly number[];
  failed: boolean;
}>;

export function readMechanism(value: unknown, where: string): Mechanism {
  const source = knownKeys(
    value,
    ["controls", "attempt", "success", "failure", "sets"],
    ["disturbance", "visual"],
    where,
  );
  const controls = list(source.controls, where + " controls", 3).map(
    (entry, index) => {
      const at = where + " control " + (index + 1);
      const disc =
        isRecord(entry) && "disc" in entry
          ? text(entry.disc, at + " disc", 30)
          : undefined;
      const control = exactKeys(
        entry,
        [
          "id",
          "positions",
          "initial",
          "solution",
          ...(disc ? ["disc"] : ["forward", "backward"]),
        ],
        at,
      );
      const positions = list(
        control.positions,
        at + " positions",
        12,
        disc ? 3 : 2,
      ).map((position) => text(position, at + " position", 120));
      distinct(
        positions,
        (p) => p.toLowerCase(),
        (p) => at + " repeats position " + p,
      );
      return {
        id: id(control.id, at + " id"),
        positions,
        initial: integer(
          control.initial,
          at + " initial",
          0,
          positions.length - 1,
        ),
        solution: integer(
          control.solution,
          at + " solution",
          0,
          positions.length - 1,
        ),
        ...(disc
          ? {
              disc,
              forward: "Turn " + disc + " forward",
              backward: "Turn " + disc + " back",
            }
          : {
              forward: text(control.forward, at + " forward", 60),
              backward: text(control.backward, at + " backward", 60),
            }),
      };
    },
  );
  unique(controls, where + " control");
  if (controls.every((control) => control.initial === control.solution)) {
    fail(where + " starts solved.");
  }
  return {
    controls,
    ...(source.visual === undefined
      ? {}
      : { visual: readVisual(source.visual, controls, where + " visual") }),
    attempt: text(source.attempt, where + " attempt", 60),
    success: text(source.success, where + " success"),
    failure: text(source.failure, where + " failure"),
    sets: id(source.sets, where + " sets"),
    ...(source.disturbance === undefined
      ? {}
      : {
          disturbance: readDisturbance(
            source.disturbance,
            controls,
            where + " disturbance",
          ),
        }),
  };
}

function readDisturbance(
  value: unknown,
  controls: readonly Control[],
  where: string,
) {
  const source = exactKeys(
    value,
    ["control", "position", "sets", "failure", "text"],
    where,
  );
  const control = controls.find((entry) => entry.id === source.control);
  if (!control) {
    fail(where + " names an unknown control.");
  }
  const position = integer(
    source.position,
    where + " position",
    0,
    control.positions.length - 1,
  );
  if (position === control.solution) {
    fail(where + " must name a wrong position.");
  }
  return {
    control: control.id,
    position,
    sets: id(source.sets, where + " sets"),
    failure: text(source.failure, where + " failure"),
    text: text(source.text, where + " text"),
  };
}

export function failedDisturbance(mechanism: Mechanism, state: MechanismState) {
  const { disturbance, controls } = mechanism;
  if (
    state.failed &&
    disturbance &&
    state.positions[controls.findIndex((c) => c.id === disturbance.control)] ===
      disturbance.position
  ) {
    return disturbance;
  }
  return undefined;
}

export function currentMechanism(
  states: readonly MechanismState[],
  id: string,
  mechanism: Mechanism,
): MechanismState {
  return (
    states.find((entry) => entry.id === id) ?? {
      id,
      revision: 0,
      positions: mechanism.controls.map((c) => c.initial),
      failed: false,
    }
  );
}

export function mechanismStatus(
  mechanism: Mechanism,
  state: MechanismState,
  solved: boolean,
): string {
  const positions = mechanism.controls.map((control, index) => {
    const position = control.positions[state.positions[index]!]!;
    const label = control.disc;
    return label
      ? label.charAt(0).toUpperCase() + label.slice(1) + ": " + position + "."
      : position;
  });
  return [
    solved
      ? mechanism.success
      : state.failed
        ? (failedDisturbance(mechanism, state)?.failure ?? mechanism.failure)
        : undefined,
    ...positions,
  ]
    .filter(Boolean)
    .join(" ");
}

function moveName(
  control: Control,
  direction: "forward" | "backward",
  position: number,
) {
  return (
    control[direction] +
    (control.disc ? " to " + control.positions[position] : "")
  );
}

// Socket axes each have two stops. Single-axis destinations already
// have slide operations, so only the opposite corner needs another.
function sockets(mechanism: Mechanism) {
  const visual = mechanism.visual;
  if (visual?.kind !== "sockets") {
    return [];
  }
  const { columns, rows } = visual;
  return rows.labels.flatMap((row, y) =>
    columns.labels.map((column, x) => ({
      name: "Move probe to " + row + " " + column,
      positions: mechanism.controls.map((c) =>
        c.id === columns.control ? x : y,
      ),
    })),
  );
}

// Neighbouring pieces already have text steps. Reserve direct moves
// for destinations that can be more than one step away.
function placements(mechanism: Mechanism) {
  const visual = mechanism.visual;
  if (visual?.kind !== "board") {
    return [];
  }
  return visual.bindings.flatMap(({ control, stops, target }) => {
    if (!target) {
      return [];
    }
    const index = mechanism.controls.findIndex((c) => c.id === control);
    return stops.flatMap(({ label }, position) =>
      position > 1 || position < stops.length - 2
        ? [{ index, position, name: "Place " + label }]
        : [],
    );
  });
}

// Reserve each disc's own directions as well as its displayed choices.
// Even discs with disjoint sets of symbols need distinct names.
export function mechanismLabels(mechanism: Mechanism) {
  return [
    mechanism.attempt,
    ...placements(mechanism).map((piece) => piece.name),
    ...sockets(mechanism).map((socket) => socket.name),
    ...mechanism.controls.flatMap((control) => [
      control.forward,
      control.backward,
      ...(control.disc
        ? control.positions.flatMap((_, i) => [
            moveName(control, "forward", i),
            moveName(control, "backward", i),
          ])
        : []),
    ]),
  ];
}

// The same finite list drives buttons, DM choices and action validation.
// The revision distinguishes a stale command even after moving back.
export function operations(mechanism: Mechanism, state: MechanismState) {
  const identify = (key: string) => ({
    id: `${state.id}:${state.revision}:${key}`,
    control: { featureId: state.id, focusKey: `${state.id}:${key}` },
  });
  const moves = mechanism.controls.flatMap((control, index) => {
    const current = state.positions[index]!;
    const move = (direction: "forward" | "backward", position: number) => ({
      ...identify(control.id + ":" + direction),
      name: moveName(control, direction, position),
      positions: state.positions.map((old, i) =>
        i === index ? position : old,
      ),
    });
    if (control.disc) {
      const count = control.positions.length;
      return [
        move("backward", (current + count - 1) % count),
        move("forward", (current + 1) % count),
      ];
    }
    return [
      ...(current > 0 ? [move("backward", current - 1)] : []),
      ...(current + 1 < control.positions.length
        ? [move("forward", current + 1)]
        : []),
    ];
  });
  for (const { index, position, name } of placements(mechanism)) {
    if (Math.abs(state.positions[index]! - position) > 1) {
      moves.push({
        ...identify("place:" + index + ":" + position),
        name,
        positions: state.positions.map((old, i) =>
          i === index ? position : old,
        ),
      });
    }
  }
  for (const socket of sockets(mechanism)) {
    if (
      socket.positions.every((position, i) => position !== state.positions[i])
    ) {
      moves.push({
        ...identify("socket:" + socket.positions.join(":")),
        ...socket,
      });
    }
  }
  return [
    ...moves.map((move) => ({ ...move, attempt: false })),
    {
      ...identify("attempt"),
      name: mechanism.attempt,
      positions: state.positions,
      attempt: true,
    },
  ];
}

export function atSolution(mechanism: Mechanism, positions: readonly number[]) {
  return mechanism.controls.every(
    (control, index) => positions[index] === control.solution,
  );
}
