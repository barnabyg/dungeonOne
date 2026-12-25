import {
  distinct,
  unique,
  fail,
  exactKeys,
  id,
  integer,
  list,
  text,
} from "./json-shape.js";

type Control = Readonly<{
  id: string;
  positions: readonly string[];
  initial: number;
  solution: number;
  forward: string;
  backward: string;
}>;

export type Mechanism = Readonly<{
  controls: readonly Control[];
  attempt: string;
  success: string;
  failure: string;
  sets: string;
}>;

export type MechanismState = Readonly<{
  id: string;
  revision: number;
  positions: readonly number[];
  failed: boolean;
}>;

export function readMechanism(value: unknown, where: string): Mechanism {
  const source = exactKeys(
    value,
    ["controls", "attempt", "success", "failure", "sets"],
    where,
  );
  const controls = list(source.controls, where + " controls", 3).map(
    (entry, index) => {
      const at = where + " control " + (index + 1);
      const control = exactKeys(
        entry,
        ["id", "positions", "initial", "solution", "forward", "backward"],
        at,
      );
      const positions = list(control.positions, at + " positions", 12, 2).map(
        (position) => text(position, at + " position", 120),
      );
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
        forward: text(control.forward, at + " forward", 60),
        backward: text(control.backward, at + " backward", 60),
      };
    },
  );
  unique(controls, where + " control");
  if (controls.every((control) => control.initial === control.solution)) {
    fail(where + " starts solved.");
  }
  return {
    controls,
    attempt: text(source.attempt, where + " attempt", 60),
    success: text(source.success, where + " success"),
    failure: text(source.failure, where + " failure"),
    sets: id(source.sets, where + " sets"),
  };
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
  const positions = mechanism.controls.map(
    (control, index) => control.positions[state.positions[index]!],
  );
  return [
    solved ? mechanism.success : state.failed ? mechanism.failure : undefined,
    ...positions,
  ]
    .filter(Boolean)
    .join(" ");
}

// The same finite list drives buttons, DM choices and action validation.
// The revision distinguishes a stale command even after moving back.
export function operations(mechanism: Mechanism, state: MechanismState) {
  const prefix = `${state.id}:${state.revision}:`;
  const moves = mechanism.controls.flatMap((control, index) => {
    const current = state.positions[index]!;
    const move = (direction: "forward" | "backward", position: number) => ({
      id: prefix + control.id + ":" + direction,
      name: control[direction],
      positions: state.positions.map((old, i) =>
        i === index ? position : old,
      ),
    });
    return [
      ...(current > 0 ? [move("backward", current - 1)] : []),
      ...(current + 1 < control.positions.length
        ? [move("forward", current + 1)]
        : []),
    ];
  });
  return [
    ...moves.map((move) => ({ ...move, attempt: false })),
    {
      id: prefix + "attempt",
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
