import type { RollGroup } from "./runtime-5e.js";
import type { HistoryCard } from "./session-5e.js";

// One answer can include several actions. Keep damage tied to the same
// attack line, including riders, without picking up the enemy's reply.
export function diceSequence(
  cards: readonly HistoryCard[],
  character: string,
  mode: string,
) {
  const sequence: { group: RollGroup; damage: number | undefined }[] = [];
  if (mode === "off") {
    return sequence;
  }
  for (const { lines } of cards) {
    for (const { rolls } of lines) {
      for (const group of rolls) {
        if (
          !group.dice.length ||
          !group.dice.every((die) => [4, 6, 8, 10, 12, 20].includes(die.sides))
        ) {
          continue;
        }
        if (mode === "all") {
          if (
            ["attack", "check", "save", "damage", "initiative"].includes(
              group.purpose,
            )
          ) {
            sequence.push({ group, damage: undefined });
          }
          continue;
        }
        if (
          group.roller !== character ||
          !["attack", "check", "save"].includes(group.purpose)
        ) {
          continue;
        }
        const hits =
          group.purpose === "attack"
            ? rolls.filter(
                (roll) =>
                  roll.purpose === "damage" &&
                  roll.roller === character &&
                  roll.target === group.target,
              )
            : [];
        return [
          {
            group,
            damage: hits.length
              ? hits.reduce((sum, roll) => sum + roll.total, 0)
              : undefined,
          },
        ];
      }
    }
  }
  return sequence;
}

// Sent to the browser as a self-contained function with the page script.
export function diceRenderer() {
  type Point = [number, number, number];
  const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = ([x, y, z]: Point, [a, b, c]: Point): Point => [
    y * c - z * b,
    z * a - x * c,
    x * b - y * a,
  ];
  const unit = (p: Point): Point => {
    const length = Math.hypot(...p);
    return [p[0] / length, p[1] / length, p[2] / length];
  };

  // Face normals are the vertices of the dual solid. The d10 uses a
  // pentagonal antiprism, giving it ten kite-shaped faces.
  function normals(sides: number) {
    const points: Point[] = [];
    const phi = (1 + Math.sqrt(5)) / 2;
    for (const a of [-1, 1]) {
      if (sides === 6) {
        points.push([a, 0, 0], [0, a, 0], [0, 0, a]);
      }
      for (const b of [-1, 1]) {
        if (sides === 4) {
          points.push([a, b, a * b]);
        }
        if (sides === 8 || sides === 20) {
          points.push([a, b, 1], [a, b, -1]);
        }
        if (sides === 12 || sides === 20) {
          const x = sides === 12 ? a : a / phi,
            y = b * phi;
          points.push([0, x, y], [y, 0, x], [x, y, 0]);
        }
      }
    }
    if (sides === 10) {
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5;
        points.push([Math.cos(angle), Math.sin(angle), i % 2 ? 0.55 : -0.55]);
      }
    }
    return points.map(unit);
  }

  // Clip each tangent plane against all the other face planes.
  function solid(sides: number) {
    const axes = normals(sides);
    return axes.map((normal, index) => {
      const right = unit(
        cross(Math.abs(normal[1]) < 0.99 ? [0, 1, 0] : [0, 0, 1], normal),
      );
      const down = cross(normal, right);
      let corners: Point[] = [
        [-5, -5],
        [5, -5],
        [5, 5],
        [-5, 5],
      ].map(([x, y]) => [
        normal[0] + x! * right[0] + y! * down[0],
        normal[1] + x! * right[1] + y! * down[1],
        normal[2] + x! * right[2] + y! * down[2],
      ]);
      for (const axis of axes) {
        if (axis === normal) {
          continue;
        }
        const clipped: Point[] = [];
        corners.forEach((p, i) => {
          const q = corners[(i + 1) % corners.length]!;
          const a = dot(axis, p) - 1,
            b = dot(axis, q) - 1;
          if (a <= 0) {
            clipped.push(p);
          }
          if (a > 0 !== b > 0) {
            const t = a / (a - b);
            clipped.push([
              p[0] + t * (q[0] - p[0]),
              p[1] + t * (q[1] - p[1]),
              p[2] + t * (q[2] - p[2]),
            ]);
          }
        });
        corners = clipped;
      }
      return { normal, right, down, corners, value: index + 1 };
    });
  }
  const cache = new Map<number, ReturnType<typeof solid>>();
  return (
    ctx: CanvasRenderingContext2D,
    sides: number,
    value: number,
    remaining: number,
  ) => {
    const faces = cache.get(sides) ?? solid(sides);
    cache.set(sides, faces);
    const top = faces[value - 1];
    if (!top) {
      return;
    }
    // At rest the selected face's own basis is the camera basis.
    const spin = remaining * 9,
      tilt = remaining * 6;
    const project = (p: Point): Point => {
      const x = dot(p, top.right),
        y = dot(p, top.down),
        z = dot(p, top.normal);
      const depth = z * Math.cos(tilt) - y * Math.sin(tilt);
      return [
        x * Math.cos(spin) + depth * Math.sin(spin),
        y * Math.cos(tilt) + z * Math.sin(tilt),
        depth * Math.cos(spin) - x * Math.sin(spin),
      ];
    };
    const radius = Math.max(
      ...faces.flatMap((f) => f.corners.map((p) => Math.hypot(...p))),
    );
    ctx.scale(1 / radius, 1 / radius);
    ctx.lineJoin = "round";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const face of faces) {
      const [x, y, z] = project(face.normal);
      if (z < 0.001) {
        continue;
      }
      ctx.beginPath();
      for (const corner of face.corners) {
        const [u, v] = project(corner);
        ctx.lineTo(u, v);
      }
      ctx.closePath();
      const light = 54 + 34 * z - 15 * y - 9 * x;
      ctx.fillStyle = "hsl(40 47% " + light + "%)";
      ctx.fill();
      ctx.strokeStyle = "#715231";
      ctx.lineWidth = 0.027;
      ctx.stroke();
      ctx.save();
      const [a, b] = project(face.right),
        [c, d] = project(face.down);
      ctx.transform(a, b, c, d, x, y);
      const size =
        sides === 20
          ? 0.48
          : sides === 12 || sides === 10
            ? 0.74
            : sides === 4
              ? 1.7
              : 1.05;
      ctx.scale(size, size);
      ctx.font = "bold 100px Georgia";
      ctx.scale(0.01, 0.01);
      ctx.fillStyle = "#302315";
      ctx.fillText(String(face.value), 0, 5);
      if (face.value === 6 || face.value === 9) {
        ctx.fillRect(-19, 45, 38, 4);
      }
      ctx.restore();
    }
  };
}
