// Mesmo nome que você colocou no código do ESP32
const BASE = "sentinela-hidrica/sencor_agua";
document.getElementById("tp").textContent = BASE + "/#";

const $ = id => document.getElementById(id);
const hist = { turb: [], tds: [], ph: [] };
const MAXPTS = 40;
let ultimoAlerta = 0;
let ultimaMsg = 0;
const inicioPainel = Date.now();

setInterval(() => {
  const el = $("ult");
  const seg = Math.floor((Date.now() - (ultimaMsg || inicioPainel)) / 1000);
  const velho = seg > 30;
  el.classList.toggle("warn", velho);
  el.textContent = ultimaMsg
    ? (velho
      ? "⚠ Sem dados há " + seg + " s – o dispositivo pode estar offline"
      : "Última atualização: há " + seg + " s")
    : (velho
      ? "⚠ Nenhum dado recebido há " + seg + " s – o dispositivo pode estar offline"
      : "Aguardando dados do sensor…");
}, 1000);

function drawSpark(canvas, arr, color) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const g = canvas.getContext("2d");
  g.scale(dpr, dpr);
  g.clearRect(0, 0, w, h);
  if (arr.length < 2) return;
  const min = Math.min(...arr), max = Math.max(...arr);
  const span = (max - min) || 1;
  g.strokeStyle = color; g.lineWidth = 2; g.beginPath();
  arr.forEach((v, i) => {
    const x = (i / (arr.length - 1)) * w;
    const y = h - 4 - ((v - min) / span) * (h - 8);
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  });
  g.stroke();
}

function push(arr, v) { arr.push(v); if (arr.length > MAXPTS) arr.shift(); }

function atualizaValores(d) {
  ultimaMsg = Date.now();
  $("vTurb").textContent = d.turbidez_ntu + " NTU";
  $("vTds").textContent  = d.tds_ppm + " ppm";
  $("vPh").textContent   = Number(d.ph).toFixed(1);
  $("vTemp").textContent = d.temp_c === null || d.temp_c === undefined || !Number.isFinite(Number(d.temp_c))
    ? "sensor off"
    : Number(d.temp_c).toFixed(1) + " °C";
  $("vTurb").classList.toggle("bad", d.turbidez_ntu > 100);
  $("vTds").classList.toggle("bad", d.tds_ppm > 500);
  $("vPh").classList.toggle("bad", d.ph < 6 || d.ph > 9);
  push(hist.turb, d.turbidez_ntu); push(hist.tds, d.tds_ppm); push(hist.ph, d.ph);
  const css = getComputedStyle(document.documentElement);
  const c = css.getPropertyValue("--muted").trim();
  drawSpark($("cTurb"), hist.turb, c);
  drawSpark($("cTds"), hist.tds, c);
  drawSpark($("cPh"), hist.ph, c);
}

function registraAlerta(d) {
  const log = $("log");
  if (log.querySelector(".empty")) log.innerHTML = "";
  const row = document.createElement("div");
  row.className = "row";
  const t = document.createElement("span"); t.className = "t"; t.textContent = new Date().toLocaleTimeString("pt-BR");
  const m = document.createElement("span"); m.textContent = d.motivo + " (turb " + d.turbidez_ntu + " NTU, TDS " + d.tds_ppm + " ppm, pH " + Number(d.ph).toFixed(1) + ")";
  const a = document.createElement("a"); a.textContent = "ver local";
  a.href = "https://www.openstreetmap.org/?mlat=" + d.lat + "&mlon=" + d.lon + "#map=17/" + d.lat + "/" + d.lon;
  a.target = "_blank"; a.rel = "noopener";
  row.append(t, m, a);
  log.prepend(row);
}

function mostraBanner(alerta, motivo) {
  const b = $("banner");
  b.classList.toggle("bad", alerta);
  b.innerHTML = "";
  b.append(alerta ? "⚠ ALERTA: alteração nos parâmetros detectada" : "✔ Leituras dentro dos limites configurados");
  const s = document.createElement("small");
  s.textContent = alerta ? "Motivo: " + motivo : "Monitoramento em tempo real ativo";
  b.append(s);
}

const client = mqtt.connect("wss://broker.hivemq.com:8884/mqtt");
client.on("connect", () => {
  $("conn").textContent = "conectado ao broker"; $("conn").classList.add("on");
  client.subscribe(BASE + "/#");
});
client.on("close", () => { $("conn").textContent = "desconectado"; $("conn").classList.remove("on"); });

client.on("message", (topic, payload) => {
  let d;
  try { d = JSON.parse(payload.toString()); } catch (e) { return; }
  if (topic.endsWith("/alerta")) {
    ultimoAlerta = Date.now();
    atualizaValores(d);
    mostraBanner(true, d.motivo);
    registraAlerta(d);
  } else if (topic.endsWith("/dados")) {
    atualizaValores(d);
    // sem alerta recente: o banner segue os valores recebidos
    if (Date.now() - ultimoAlerta > 15000) {
      const fora = d.turbidez_ntu > 100 || d.tds_ppm > 500 || d.ph < 6 || d.ph > 9;
      mostraBanner(fora, "valores acima dos limites definidos neste protótipo");
    }
  }
});
