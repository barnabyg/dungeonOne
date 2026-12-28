export const MECHANISM_HTML = `
<dialog id="mechanism-dialog" aria-labelledby="mechanism-title" aria-describedby="mechanism-hint">
<header><h3 id="mechanism-title"></h3><button id="mechanism-zoom" type="button" aria-label="Zoom in">+</button><form method="dialog"><button class="secondary" autofocus>Close</button></form></header>
<p id="mechanism-hint">Turn the stamp. Tap any socket or drag the probe to it. Only pressing the stud tests it.</p>
<div id="mechanism-scroll" tabindex="0" role="region" aria-label="Illustrated mechanism"><div id="mechanism-board"></div></div>
<p id="mechanism-fallback" hidden>Picture unavailable. Read the description below or close to use the text controls.</p>
<div id="mechanism-bar"><div id="mechanism-result" role="status" aria-atomic="true"></div>
<button class="primary" id="mechanism-attempt"></button></div>
<details id="mechanism-details"><summary>Read the mechanism</summary><p id="mechanism-description"></p></details>
</dialog>`;

export const MECHANISM_CSS = `
#mechanism-dialog{width:min(1000px,96vw,max(620px,calc(200dvh - 740px)));max-height:96dvh;padding:clamp(8px,2vw,20px);overscroll-behavior:contain;background:radial-gradient(ellipse at top,#183c3b,#081716 85%);color:var(--color-on-dark);overflow:auto;overflow-wrap:anywhere}
#mechanism-dialog header,#mechanism-bar,.stamp-tools{display:flex;align-items:center;justify-content:space-between;gap:8px}
#mechanism-dialog h3,#mechanism-dialog p{margin:0 0 8px;color:inherit}
#mechanism-dialog button{min-width:44px;min-height:44px;background:#193533;color:inherit;border:1px solid #73938c;padding:7px}
#mechanism-dialog button:hover:enabled{filter:brightness(1.35)}
#mechanism-dialog :focus-visible{outline:3px solid white;outline-offset:1px}
#mechanism-dialog #mechanism-attempt{color:var(--color-night);background:linear-gradient(#ffdc8e,#d59a47);padding-inline:16px;font-weight:bold;flex:none}
#mechanism-zoom{margin-left:auto}
#mechanism-scroll{overflow:auto;max-height:60dvh;overscroll-behavior:contain}
#mechanism-board.enlarged{width:180%}
#mechanism-board{display:grid;grid-template-columns:1fr 1fr;gap:clamp(6px,1.5vw,16px);text-align:center}
#mechanism-board section{min-width:0}
#mechanism-board h4{color:#eac17f;font:bold .8rem var(--font-sans);margin:6px 0}
.mechanism-art{position:relative;aspect-ratio:1;overflow:hidden;border-radius:10px;box-shadow:0 0 0 1px #997743;background:#0b1816;user-select:none}
.mechanism-art img{position:absolute;top:0;left:0;max-width:none;width:200%;height:100%;pointer-events:none}
#mechanism-board.shutter{grid-template-columns:repeat(3,1fr)}
.shutter .mechanism-art{background:radial-gradient(#6a4429,#251810);box-shadow:inset 0 0 16px #000,0 0 0 1px #997743}
.shutter-crop{position:absolute;inset:13%;overflow:hidden}
.shutter .sample .shutter-crop,.shutter .stamp-plate .shutter-crop{clip-path:polygon(23% 0,100% 0,100% 100%,0 100%,0 23%)}
.shutter .stamp-tools{margin-inline:-15%}
.shutter .outline{background:radial-gradient(#30404a,#0d1823)}
.shutter .outline .shutter-crop{outline:2px solid #e5dcac33}
.shadow-cast{position:absolute;inset:0;background:radial-gradient(circle at 12% 50%,#fffce0 0 2%,#ffde7c 2.6%,#ffa21f44 4%,transparent 10%),linear-gradient(135deg,#ffdc82dd 11.5%,#0006 11.6%);box-shadow:0 0 18px #ffda8244}
.shadow-cast::after{content:"";position:absolute;inset:0;background:linear-gradient(135deg,#ffe9ac 11.5%,transparent 11.6%);opacity:.4}
@media(max-width:520px){#mechanism-board.shutter{grid-template-columns:repeat(2,1fr)}.shutter section.sample{grid-column:1/-1;justify-self:center;width:32%}.shutter .stamp-tools{margin-inline:0}}
.socket-bed img{left:-100%}
.stamp-plate{position:absolute;inset:0;cursor:grab;touch-action:none}
.stamp-tools{justify-content:center;flex-wrap:wrap;margin:10px 0}
.stamp-angle,.probe-label{font: .86rem var(--font-sans);color:#ffe0a5}
.probe-label{margin:14px 0}
#mechanism-dialog .socket-target,.probe,.dent{position:absolute;transform:translate(-50%,-50%);border-radius:50%;aspect-ratio:1}
#mechanism-dialog .socket-target{width:34%;min-height:0;min-width:0;padding:0;background:transparent;border:2px solid transparent;touch-action:none}
#mechanism-dialog .socket-target:hover:enabled{border-color:white}
#mechanism-dialog .socket-target:focus-visible{outline-offset:-4px}
.probe{width:14%;pointer-events:none;background:radial-gradient(circle at 35% 25%,#fffbdc,#ffcf62 22%,#a5550c 54%,#301801 62%,#fec864 65%,#693509 74%);box-shadow:0 0 0 2px #fff2c2,0 0 0 5px #134f50,0 5px 13px 6px #0009}
.probe svg{width:100%;display:block}
.probe:before{content:"";position:absolute;inset:35%;border-radius:50%;background:#00444a;box-shadow:0 0 0 2px #fff0ad}
.probe.impression{box-shadow:0 0 0 4px #66361e,0 0 0 8px #d59955,0 0 0 10px #743918}
.probe.release{scale:.7;transform-origin:0 0}
.dent{width:8%;background:radial-gradient(ellipse at 65% 70%,#edaf57,#5b2906);box-shadow:0 2px 2px #ffe3a2;pointer-events:none}
#mechanism-bar{padding:10px 0;border-top:1px solid #5a6e60;color:#ffdfa0}
#mechanism-dialog summary{color:inherit;cursor:pointer}
@media(pointer:coarse){#mechanism-dialog{zoom:var(--mechanism-scale,1);width:calc(96vw / var(--mechanism-scale,1));max-height:calc(96dvh / var(--mechanism-scale,1))}}
@media(max-width:600px){#mechanism-bar{flex-direction:column}#mechanism-attempt{width:100%}#mechanism-dialog{font-size:.9rem}.stamp-angle{width:100%}}
@media(prefers-reduced-motion:no-preference){.stamp-plate,.probe{transition:transform .25s,top .2s,left .2s,scale .2s}.mechanism-art .dragging{transition:none}}
`;

export const MECHANISM_SCRIPT = String.raw`
const mechanismDialog = element("mechanism-dialog");
const mechanismBoard = element("mechanism-board");
const attemptButton = element("mechanism-attempt");
let openMechanism;
function zoomMechanism(enlarged) {
  mechanismBoard.classList.toggle("enlarged", enlarged);
  const zoom = element("mechanism-zoom");
  zoom.textContent = enlarged ? "Fit" : "+";
  zoom.setAttribute("aria-label", enlarged ? "Fit" : "Zoom in");
}
element("mechanism-zoom").onclick = () => zoomMechanism(!mechanismBoard.classList.contains("enlarged"));


function mechanismOpener(view) {
  const button = make("button", "Operate " + view.name, "secondary");
  button.disabled = acting;
  button.dataset.mechanism = view.id;
  button.addEventListener("click", () => {
    const handout = session.handouts.find(entry => entry.id === view.visual.handout);
    element("mechanism-title").textContent = view.name;
    element("mechanism-fallback").hidden = true;
    element("mechanism-details").open = false;
    mechanismBoard.replaceChildren();
    mechanismBoard.className = view.visual.kind;
    const panel = view.visual.kind === "shutter" ? shutterPanel : socketPanel;
    openMechanism = { id: view.id, render: panel(view.visual, handout) };
    zoomMechanism(false);
    mechanismDialog.style.setProperty("--mechanism-scale", Math.max(1, 1 / (window.visualViewport?.scale || 1)));
    mechanismDialog.showModal();
    renderMechanism();
  });
  return button;
}

mechanismDialog.addEventListener("close", () => {
  if (mechanismDialog.open) return;
  const id = openMechanism.id;
  openMechanism = undefined;
  mechanismBoard.replaceChildren();
  document.querySelector("[data-mechanism=" + id + "]")?.focus();
});

function sendOperation(id) {
  if (acting || !mechanismDialog.open || openMechanism.aiming) return;
  const option = session.actions.find(a => a.action === "operate" && a.available && a.target.id === id);
  if (!option) return;
  const panel = openMechanism;
  const focused = document.activeElement;
  void perform(option).then(() => {
    if (panel !== openMechanism || !mechanismDialog.open) return;
    if (focused?.disabled || focused?.hidden) mechanismDialog.querySelector("form button").focus();
    else focused?.focus();
  });
}

function renderMechanism() {
  if (!mechanismDialog.open) return;
  const view = session.mechanisms.find(entry => entry.id === openMechanism.id);
  if (!view) return mechanismDialog.close();
  const handout = session.handouts.find(entry => entry.id === view.visual.handout);
  element("mechanism-description").textContent = handout.discovery;
  element("mechanism-hint").textContent = view.solved ? "Released" : view.visual.kind === "shutter"
    ? "Turn the working shutter one quarter turn at a time. Cast the shadow to test the fit."
    : "Turn the stamp. Tap any socket or drag the probe to it. Only pressing the stud tests it.";
  const attempt = session.actions.find(a => a.action === "operate" && a.target.id === view.attempt);
  attemptButton.hidden = !attempt;
  attemptButton.textContent = attempt?.target.name || "";
  attemptButton.disabled = acting || !attempt || Boolean(openMechanism.aiming);
  attemptButton.onclick = () => sendOperation(view.attempt);
  const position = openMechanism.render(view);
  element("mechanism-result").textContent = [position, view.result, view.evidence || (!view.solved && view.visual.warning), element("adventure-error").textContent].filter(Boolean).join(" ");
}

function picturePanel(title, handout, extraClass) {
  const section = make("section");
  const art = make("div", undefined, "mechanism-art " + extraClass);
  const picture = make("img");
  picture.alt = "";
  picture.draggable = false;
  picture.onerror = () => {
    if (!picture.isConnected) return;
    element("mechanism-fallback").hidden = false;
    element("mechanism-details").open = true;
  };
  picture.src = handout.url;
  art.append(picture);
  section.append(make("h4", title), art);
  mechanismBoard.append(section);
  return { section, art, picture };
}

// Capture on the original part so a drop can never click the attempt.
function gesture(node, start) {
  node.addEventListener("pointerdown", down => {
    if (!down.isPrimary || down.button !== 0 || acting) return;
    const drag = start(down);
    if (!drag) return;
    const listener = new AbortController();
    const options = {signal:listener.signal};
    node.setPointerCapture(down.pointerId);
    node.addEventListener("pointermove", event => {
      if (event.pointerId === down.pointerId) drag.preview(event);
    },options);
    function finish(event) {
      if (event.pointerId !== down.pointerId) return;
      listener.abort();
      drag.finish(event.type === "pointerup" && mechanismDialog.open && !acting ? event : null);
    }
    for (const type of ["pointerup","pointercancel","lostpointercapture"]) node.addEventListener(type,finish,options);
  });
}

function stampPanel(handout) {
  const {section, art, picture} = picturePanel("Shipwright’s stamp", handout, "stamp");
  const plate = make("div", undefined, "stamp-plate");
  art.setAttribute("role","img");
  art.setAttribute("aria-label","Shipwright’s stamp");
  art.setAttribute("aria-describedby","mechanism-description");
  plate.append(picture);
  art.append(plate);
  let angle = 0;
  const tools = make("div", undefined, "stamp-tools");
  const readout = make("span", "Upright", "stamp-angle");
  readout.setAttribute("aria-live", "polite");
  function turn(degrees) {
    angle += degrees;
    plate.style.transform = "rotate(" + angle + "deg)";
    const current = (angle % 360 + 360) % 360;
    readout.textContent = current ? current + "° clockwise" : "Upright";
  }
  for (const direction of [-1,1]) {
    const button = make("button", direction < 0 ? "↶ 90°" : "90° ↷");
    button.setAttribute("aria-label", "Turn stamp " + (direction < 0 ? "left" : "right"));
    button.onclick = () => turn(90 * direction);
    tools.append(button);
  }
  rotationGesture(art, plate, () => angle, 90, turn);
  tools.append(readout);
  section.append(tools);
}

function rotationGesture(art, plate, current, step, turn) {
  gesture(plate, down => {
    const angle = current();
    const panel = openMechanism;
    if (angle === undefined || panel.aiming) return;
    panel.aiming = true;
    attemptButton.disabled = true;
    const revision = session.sequence;
    const {x,y,width} = art.getBoundingClientRect();
    const bearing = event => Math.atan2(event.clientY-y-width/2,event.clientX-x-width/2);
    const delta = event => ((bearing(event)-bearing(down))*180/Math.PI + 540) % 360 - 180;
    plate.classList.add("dragging");
    return {
      preview(event) { plate.style.transform = "rotate(" + (angle+delta(event)) + "deg)"; },
      finish(event) {
        plate.classList.remove("dragging");
        if (panel !== openMechanism) return;
        panel.aiming = false;
        renderMechanism();
        if (revision !== session.sequence) return;
        const inside = event && event.clientX >= x && event.clientX <= x+width && event.clientY >= y && event.clientY <= y+width;
        turn(inside ? Math.round(delta(event)/step)*step : 0);
      }
    };
  });
}

function boundRotator(section, art, plate, {control, disc, positions}) {
  const count = positions.length;
  const tools = make("div", undefined, "stamp-tools");
  const buttons = [-1,1].map(direction => {
    const button = make("button", direction < 0 ? "↶ " + 360/count + "°" : 360/count + "° ↷");
    button.setAttribute("aria-label", "Turn " + disc + (direction < 0 ? " left" : " right"));
    tools.append(button);
    return {button, direction};
  });
  section.append(tools);
  art.setAttribute("role","img");
  let previous;
  let angle = 0;
  const step = 360 / count;
  rotationGesture(art, plate, () => buttons.some(({button}) => !button.disabled) ? angle : undefined, step, degrees => {
    plate.style.transform = "rotate(" + angle + "deg)";
    buttons.find(({direction}) => direction * step === degrees)?.button.click();
  });
  return view => {
    const index = view.settings[control];
    const delta = (index - (previous ?? 0) + count) % count;
    angle += (delta > count / 2 ? delta - count : delta) * 360 / count;
    previous = index;
    plate.style.transform = "rotate(" + angle + "deg)";
    for (const {button, direction} of buttons) {
      const destination = (index + direction + count) % count;
      const move = view.moves.find(m => m.settings[control] === destination);
      button.disabled = acting || !move;
      button.onclick = () => sendOperation(move?.target);
    }
    const description = disc.charAt(0).toUpperCase() + disc.slice(1) + ": " + positions[index];
    art.setAttribute("aria-label", description);
    return description + ".";
  };
}

function shutterPanel(visual, handout) {
  function panel(title, crop, kind) {
    const {section, art, picture} = picturePanel(title, handout, kind);
    const frame = make("div", undefined, "shutter-crop");
    picture.style.width = 100000 / crop.width + "%";
    picture.style.height = 100000 / crop.height + "%";
    picture.style.left = -100 * crop.x / crop.width + "%";
    picture.style.top = -100 * crop.y / crop.height + "%";
    frame.append(picture);
    art.append(frame);
    art.setAttribute("role", "img");
    art.setAttribute("aria-label", title);
    art.setAttribute("aria-describedby", "mechanism-description");
    return {section, art, frame};
  }
  const sample = panel("Fixed sample", visual.sample, "sample");
  sample.section.className = "sample";
  const {section, art, frame} = panel("Working shutter", visual.sample, "working");
  const plate = make("div", undefined, "stamp-plate");
  plate.append(frame);
  art.append(plate);
  const target = panel("Chalk outline", visual.target, "outline");
  const shadow = make("div", undefined, "shadow-cast");
  target.frame.append(shadow);
  const rotate = boundRotator(section, art, plate, visual.rotation);
  return view => {
    const index = view.settings[visual.rotation.control];
    shadow.hidden = view.effect !== "projection";
    shadow.style.transform = "rotate(" + index * 90 + "deg)";
    target.art.setAttribute("aria-label", shadow.hidden ? "Chalk outline" : "Projected shadow: " + visual.rotation.positions[index]);
    return rotate(view);
  };
}

function socketPanel(visual, handout) {
  stampPanel(handout);
  const {section,art} = picturePanel("Locker sockets", handout, "socket-bed");
  const probe = make("div", undefined, "probe");
  const collar = document.createElementNS("http://www.w3.org/2000/svg","svg");
  collar.setAttribute("aria-hidden","true");
  collar.setAttribute("viewBox","0 0 100 100");
  const rim = document.createElementNS(collar.namespaceURI,"circle");
  rim.setAttribute("cx","50");
  rim.setAttribute("cy","50");
  rim.setAttribute("r","48");
  rim.setAttribute("stroke","#fff1a5");
  rim.setAttribute("stroke-width","4");
  rim.setAttribute("fill","none");
  collar.append(rim);
  probe.append(collar);
  const dent = make("div", undefined, "dent");
  const label = make("div", undefined, "probe-label");
  section.append(label);
  const {columns, rows} = visual;
  function position(node, x, y) {
    node.style.left = x / 10 + "%";
    node.style.top = y / 10 + "%";
  }
  const sockets = rows.labels.flatMap((row, y) => columns.labels.map((column, x) => {
    const name = row + " " + column;
    const button = make("button", undefined, "socket-target");
    button.setAttribute("aria-label", "Aim at " + name);
    position(button, columns.centres[x], rows.centres[y]);
    art.append(button);
    return {button, name, x, y, matches: settings => settings[columns.control] === x && settings[rows.control] === y};
  }));
  art.append(probe, dent);
  for (const source of sockets) {
    gesture(source.button, () => {
      if (source.button.getAttribute("aria-pressed") !== "true") return;
      const panel = openMechanism;
      if (panel.aiming) return;
      panel.aiming = true;
      attemptButton.disabled = true;
      const revision = session.sequence;
      probe.classList.add("dragging");
      return {
        preview(event) {
          const {x,y,width} = art.getBoundingClientRect();
          position(probe, (event.clientX-x)*1000/width, (event.clientY-y)*1000/width);
        },
        finish(event) {
          probe.classList.remove("dragging");
          if (panel !== openMechanism) return;
          panel.aiming = false;
          renderMechanism();
          if (revision !== session.sequence) return;
          if (!event) return;
          const target = sockets.find(({button}) => {
            const box = button.getBoundingClientRect();
            return Math.hypot(event.clientX-box.x-box.width/2,event.clientY-box.y-box.height/2) <= box.width/2;
          });
          if (target && target !== source && !target.button.disabled) target.button.click();
        }
      };
    });
  }
  return view => {
    const current = sockets.find(socket => socket.matches(view.settings));
    label.textContent = "Probe · " + current.name;
    position(probe, columns.centres[current.x], rows.centres[current.y]);
    probe.className = "probe " + (view.effect || "");
    dent.hidden = !view.mark;
    if (view.mark) position(dent, view.mark.x, view.mark.y);
    for (const socket of sockets) {
      const move = view.moves.find(m => socket.matches(m.settings));
      const button = socket.button;
      button.setAttribute("aria-pressed", String(socket === current));
      button.disabled = acting || (!move && socket !== current) || view.solved;
      button.onclick = () => sendOperation(move?.target);
    }
    return label.textContent + ".";
  };
}
`;
