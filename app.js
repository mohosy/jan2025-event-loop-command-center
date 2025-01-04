const addSyncBtn = document.getElementById("addSync");
const addMicroBtn = document.getElementById("addMicro");
const addMacroBtn = document.getElementById("addMacro");
const stepBtn = document.getElementById("step");
const autoBtn = document.getElementById("auto");
const resetBtn = document.getElementById("reset");
const statusEl = document.getElementById("status");

const stackEl = document.getElementById("stack");
const microEl = document.getElementById("micro");
const macroEl = document.getElementById("macro");
const timelineEl = document.getElementById("timeline");

let uid = 1;
let tick = 0;
let autoTimer = null;

const callStack = [];
const microQueue = [];
const macroQueue = [];

function addLog(text) {
  const div = document.createElement("div");
  div.className = "log";
  div.textContent = `[t${tick}] ${text}`;
  timelineEl.prepend(div);
  while (timelineEl.children.length > 80) {
    timelineEl.removeChild(timelineEl.lastChild);
  }
}

function makeTask(kind, depth = 0) {
  return {
    id: uid++,
    kind,
    label: `${kind.toUpperCase()}-${uid - 1}`,
    depth,
  };
}

function randomFollowups(task) {
  const chance = Math.random();

  if (task.kind === "sync") {
    if (chance < 0.42) microQueue.push(makeTask("micro", task.depth + 1));
    if (chance >= 0.42 && chance < 0.72) macroQueue.push(makeTask("macro", task.depth + 1));
  }

  if (task.kind === "macro" && chance < 0.35) {
    microQueue.push(makeTask("micro", task.depth + 1));
  }
}

function renderColumn(el, items, cls) {
  el.innerHTML = "";
  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "card";
    empty.textContent = "(empty)";
    el.appendChild(empty);
    return;
  }

  items.forEach((task, idx) => {
    const card = document.createElement("div");
    card.className = `card ${cls}`;
    const extra = task.depth ? ` depth:${task.depth}` : "";
    card.textContent = `${idx + 1}. ${task.label}${extra}`;
    el.appendChild(card);
  });
}

function render() {
  renderColumn(stackEl, [...callStack].reverse(), "sync");
  renderColumn(microEl, microQueue, "micro");
  renderColumn(macroEl, macroQueue, "macro");

  const mode = autoTimer ? "AUTO" : "STEP";
  statusEl.textContent = `${mode} | tick ${tick} | stack:${callStack.length} micro:${microQueue.length} macro:${macroQueue.length}`;
}

function executeTask(task) {
  callStack.push(task);
  render();

  addLog(`start ${task.label}`);
  randomFollowups(task);

  callStack.pop();
  addLog(`end ${task.label}`);
}

function stepLoop() {
  tick += 1;

  if (callStack.length > 0) {
    addLog("stack busy; waiting");
    render();
    return;
  }

  if (microQueue.length > 0) {
    const task = microQueue.shift();
    executeTask(task);
    while (microQueue.length > 0) {
      const next = microQueue.shift();
      executeTask(next);
    }
    render();
    return;
  }

  if (macroQueue.length > 0) {
    const task = macroQueue.shift();
    executeTask(task);
    while (microQueue.length > 0) {
      const next = microQueue.shift();
      executeTask(next);
    }
    render();
    return;
  }

  addLog("frame render + idle callbacks");
  if (Math.random() < 0.2) macroQueue.push(makeTask("macro"));
  render();
}

function stopAuto() {
  if (!autoTimer) return;
  clearInterval(autoTimer);
  autoTimer = null;
  autoBtn.textContent = "Auto Run";
}

function toggleAuto() {
  if (autoTimer) {
    stopAuto();
    render();
    return;
  }

  autoTimer = setInterval(stepLoop, 450);
  autoBtn.textContent = "Stop Auto";
  render();
}

function resetAll() {
  stopAuto();
  uid = 1;
  tick = 0;
  callStack.length = 0;
  microQueue.length = 0;
  macroQueue.length = 0;
  timelineEl.innerHTML = "";

  macroQueue.push(makeTask("macro"));
  microQueue.push(makeTask("micro"));
  addLog("simulation reset");
  render();
}

addSyncBtn.addEventListener("click", () => {
  const task = makeTask("sync");
  executeTask(task);
  render();
});

addMicroBtn.addEventListener("click", () => {
  microQueue.push(makeTask("micro"));
  addLog("queued microtask");
  render();
});

addMacroBtn.addEventListener("click", () => {
  macroQueue.push(makeTask("macro"));
  addLog("queued macrotask");
  render();
});

stepBtn.addEventListener("click", stepLoop);
autoBtn.addEventListener("click", toggleAuto);
resetBtn.addEventListener("click", resetAll);

resetAll();
