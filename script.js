const STATE = {
  gestationalAge: "term",
  apgarScore: 7,
  spo2: 98,
  crp: 0,
  respiratoryRate: 40,
  wbc: 12000,
  weight: 3000,
  seizures: false,
  grunting: false,
  bloodCultures: false,
  resuscitate: false,
  icscrRetractions: false
};

let history = JSON.parse(localStorage.getItem("neonatal_history")) || [];

/* ---------- INIT ---------- */
document.getElementById("year").textContent = new Date().getFullYear();
renderHistory();

/* ---------- INPUTS ---------- */
document.getElementById("apgar").oninput = e => {
  STATE.apgarScore = +e.target.value;
  document.getElementById("apgar-display").innerText = e.target.value;
};

document.getElementById("spo2").oninput = e => {
  STATE.spo2 = +e.target.value;
  document.getElementById("spo2-display").innerText = e.target.value + "%";
};

document.getElementById("crp").oninput = e => STATE.crp = +e.target.value;
document.getElementById("rr").oninput = e => STATE.respiratoryRate = +e.target.value;
document.getElementById("wbc").oninput = e => STATE.wbc = +e.target.value;
document.getElementById("weight").oninput = e => STATE.weight = +e.target.value;

/* ---------- GESTATIONAL AGE ---------- */
document.querySelectorAll(".ga-tab").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".ga-tab").forEach(b => {
      b.classList.remove("bg-white","text-primary","shadow-sm");
      b.classList.add("text-slate-500");
    });

    btn.classList.add("bg-white","text-primary","shadow-sm");
    btn.classList.remove("text-slate-500");

    STATE.gestationalAge = btn.dataset.val;
  };
});

/* ---------- CLINICAL SIGNS ---------- */
document.querySelectorAll(".switch-row").forEach(row => {
  row.onclick = () => {
    const key = row.dataset.key;
    STATE[key] = !STATE[key];
    row.classList.toggle("on");
  };
});

/* ---------- MAIN PREDICT ---------- */
function handlePredict() {

  const results = [
    {
      name: "Neonatal Sepsis",
      short: "Sepsis",
      icon: "🦠",
      value: sepsisRisk()
    },
    {
      name: "Respiratory Distress Syndrome",
      short: "RDS",
      icon: "🫁",
      value: rdsRisk()
    },
    {
      name: "Perinatal Asphyxia",
      short: "PA",
      icon: "🧠",
      value: paRisk()
    },
    {
      name: "Necrotizing Enterocolitis",
      short: "NEC",
      icon: "🔬",
      value: necRisk()
    }
  ];

  renderResults(results);
  saveHistory(results);
}

/* ---------- RISK ENGINE ---------- */
function sepsisRisk() {
  let x = 4;
  if (STATE.crp > 10) x += 20;
  if (STATE.wbc > 20000 || STATE.wbc < 4000) x += 18;
  if (STATE.bloodCultures) x += 25;
  if (STATE.weight < 2000) x += 12;
  return limit(x);
}

function rdsRisk() {
  let x = 3;
  if (STATE.gestationalAge === "preterm") x += 28;
  if (STATE.respiratoryRate > 60) x += 18;
  if (STATE.spo2 < 95) x += 18;
  if (STATE.grunting) x += 15;
  if (STATE.icscrRetractions) x += 15;
  return limit(x);
}

function paRisk() {
  let x = 2;
  if (STATE.apgarScore < 5) x += 35;
  if (STATE.resuscitate) x += 20;
  if (STATE.seizures) x += 22;
  if (STATE.spo2 < 90) x += 12;
  return limit(x);
}

function necRisk() {
  let x = 2;
  if (STATE.weight < 1800) x += 20;
  if (STATE.gestationalAge === "preterm") x += 16;
  if (STATE.crp > 15) x += 10;
  return limit(x);
}

function limit(v) {
  return Math.max(1, Math.min(99, Math.round(v)));
}

/* ---------- RESULTS UI ---------- */
function renderResults(list) {

  const box = document.getElementById("results-grid");

  box.innerHTML = list.map(item => `
    <div class="bg-white rounded-3xl p-8 shadow-xl border border-slate-100">
      <div class="flex flex-col md:flex-row gap-8">

        <div class="flex flex-col items-center">
          ${circle(item.value)}
          <div class="mt-5">${badge(getLevel(item.value))}</div>
        </div>

        <div class="flex-1">
          <h2 class="text-2xl font-bold mb-5">${item.icon} ${item.name}</h2>

          ${meter(item.value)}

          <div class="mt-8 bg-slate-50 rounded-2xl p-6 border border-slate-100">
            <h3 class="text-sm font-bold text-slate-500 mb-4">
              CLINICAL RECOMMENDATIONS
            </h3>

            <ul class="space-y-2 text-slate-700">
              <li>› Continue standard neonatal care</li>
              <li>› Routine monitoring of vitals</li>
            </ul>
          </div>
        </div>

      </div>
    </div>
  `).join("");

  document.getElementById("results-section").classList.remove("hidden");
}

/* ---------- CIRCLE ---------- */
function circle(val) {
  const deg = val * 3.6;

  return `
  <div style="
    width:120px;
    height:120px;
    border-radius:50%;
    background:conic-gradient(#22c55e ${deg}deg,#e5e7eb 0deg);
    display:flex;
    align-items:center;
    justify-content:center;
  ">
    <div style="
      width:95px;
      height:95px;
      background:white;
      border-radius:50%;
      display:flex;
      flex-direction:column;
      align-items:center;
      justify-content:center;
      font-weight:900;
      font-size:34px;
    ">
      ${val}%
      <span style="font-size:12px;color:#94a3b8;">CONF</span>
    </div>
  </div>`;
}

/* ---------- METER ---------- */
function meter(v) {
  return `
  <div>
    <div class="grid grid-cols-4 text-xs font-bold text-slate-400 mb-1">
      <span>LOW</span>
      <span>MOD</span>
      <span>HIGH</span>
      <span>CRIT</span>
    </div>

    <div class="h-3 rounded-full overflow-hidden flex">
      <div class="bg-green-500 w-1/4"></div>
      <div class="bg-yellow-400 w-1/4"></div>
      <div class="bg-orange-400 w-1/4"></div>
      <div class="bg-red-500 w-1/4"></div>
    </div>

    <div class="relative h-4">
      <div style="
        position:absolute;
        left:${v}%;
        top:-2px;
        width:8px;
        height:14px;
        background:#111827;
        border-radius:4px;
      "></div>
    </div>
  </div>`;
}

/* ---------- BADGE ---------- */
function badge(type) {
  if (type === "Low Risk")
    return `<span class="px-4 py-2 rounded-full bg-green-100 text-green-700 text-sm font-bold">Low Risk</span>`;

  if (type === "Moderate Risk")
    return `<span class="px-4 py-2 rounded-full bg-yellow-100 text-yellow-700 text-sm font-bold">Moderate Risk</span>`;

  if (type === "High Risk")
    return `<span class="px-4 py-2 rounded-full bg-orange-100 text-orange-700 text-sm font-bold">High Risk</span>`;

  return `<span class="px-4 py-2 rounded-full bg-red-100 text-red-700 text-sm font-bold">Critical Risk</span>`;
}

function getLevel(v) {
  if (v < 30) return "Low Risk";
  if (v < 60) return "Moderate Risk";
  if (v < 80) return "High Risk";
  return "Critical Risk";
}

/* ---------- HISTORY ---------- */
function saveHistory(results) {

  const top = [...results].sort((a,b) => b.value - a.value)[0];

  history.unshift({
    time: new Date().toLocaleString(),
    ga: STATE.gestationalAge,
    disease: top.short,
    icon: top.icon,
    score: top.value,
    risk: getLevel(top.value)
  });

  history = history.slice(0,5);

  localStorage.setItem("neonatal_history", JSON.stringify(history));
  renderHistory();
}

function renderHistory() {

  const box = document.getElementById("history-container");

  history = history.filter(h =>
    h && h.time && h.ga && h.disease && h.score !== undefined
  );

  localStorage.setItem("neonatal_history", JSON.stringify(history));

  if (history.length === 0) {
    box.innerHTML = "";
    return;
  }

  box.innerHTML = `
  <div class="overflow-x-auto bg-white rounded-2xl shadow border border-slate-200">
    <table class="w-full text-left">
      <thead class="bg-slate-50 text-slate-500 text-sm font-bold">
        <tr>
          <th class="p-4">DATE & TIME</th>
          <th>GESTATIONAL AGE</th>
          <th>HIGHEST RISK</th>
          <th>CONFIDENCE</th>
        </tr>
      </thead>

      <tbody>
        ${history.map(h => `
        <tr class="border-t border-slate-100">
          <td class="p-4">${h.time}</td>
          <td class="capitalize">${h.ga}</td>

          <td>
            <div class="flex items-center gap-2">
              <span>${h.icon}</span>
              <span class="font-semibold">${h.disease}</span>
              ${badge(h.risk)}
            </div>
          </td>

          <td class="font-bold">${h.score}%</td>
        </tr>
        `).join("")}
      </tbody>
    </table>
  </div>`;
}

/* ---------- CSV ---------- */
function exportCSV() {

  if (history.length === 0) {
    alert("No history to export");
    return;
  }

  let csv = "Date & Time,Gestational Age,Highest Risk,Confidence\n";

  history.forEach(h => {
    csv += `"${h.time}","${h.ga}","${h.disease}","${h.score}%"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "prediction_history.csv";
  a.click();

  URL.revokeObjectURL(url);
}

/* ---------- CLEAR ---------- */
function clearHistoryUI() {
  history = [];
  localStorage.removeItem("neonatal_history");
  renderHistory();
}

/* ---------- RESET ---------- */
function handleReset() {
  location.reload();
}