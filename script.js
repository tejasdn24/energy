const ranges = {
  voltage: { min: 218, max: 236, color: "#2563eb", unit: "V" },
  current: { min: 4.8, max: 12.1, color: "#13a667", unit: "A" },
  energy: { min: 0.4, max: 8.7, color: "#0891b2", unit: "kWh" },
};

const charts = {
  voltage: document.querySelector("#voltageChart"),
  current: document.querySelector("#currentChart"),
  energy: document.querySelector("#energyChart"),
};

const state = {
  voltage: makeSeries(24, 226, 7),
  current: makeSeries(24, 8.6, 3.2),
  energy: makeEnergySeries(24),
};

const values = {
  voltage: document.querySelector("#voltageValue"),
  current: document.querySelector("#currentValue"),
  energy: document.querySelector("#energyValue"),
  carbon: document.querySelector("#carbonValue"),
  temperature: document.querySelector("#temperatureValue"),
  humidity: document.querySelector("#humidityValue"),
  meterLoad: document.querySelector("#meterLoad"),
  homeLoad: document.querySelector("#homeLoad"),
  updatedAt: document.querySelector("#updatedAt"),
};

const trends = {
  voltage: document.querySelector("#voltageTrend"),
  current: document.querySelector("#currentTrend"),
  energy: document.querySelector("#energyTrend"),
  carbon: document.querySelector("#carbonTrend"),
};

function makeSeries(count, center, spread) {
  return Array.from({ length: count }, (_, index) => {
    const wave = Math.sin(index / 2.4) * spread * 0.55;
    const drift = Math.cos(index / 5.8) * spread * 0.25;
    return round(center + wave + drift + random(-spread * 0.18, spread * 0.18), 1);
  });
}

function makeEnergySeries(count) {
  let total = 0;
  return Array.from({ length: count }, (_, index) => {
    const step = index < 6 ? random(0.12, 0.22) : random(0.22, 0.55);
    total += step;
    return round(total, 1);
  });
}

function random(min, max) {
  return Math.random() * (max - min) + min;
}

function round(value, places = 0) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function drawChart(canvas, data, options) {
  const ctx = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const width = rect.width;
  const height = rect.height;
  const pad = { top: 16, right: 14, bottom: 28, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const min = Math.min(options.min, ...data);
  const max = Math.max(options.max, ...data);
  const span = max - min || 1;

  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#d9e3ea";
  ctx.fillStyle = "#637281";
  ctx.font = "700 11px Inter, system-ui, sans-serif";

  for (let i = 0; i <= 3; i += 1) {
    const y = pad.top + (plotH / 3) * i;
    const label = round(max - (span / 3) * i, options.unit === "V" ? 0 : 1);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
    ctx.fillText(String(label), 8, y + 4);
  }

  const points = data.map((value, index) => {
    const x = pad.left + (plotW / (data.length - 1)) * index;
    const y = pad.top + plotH - ((value - min) / span) * plotH;
    return { x, y };
  });

  const gradient = ctx.createLinearGradient(0, pad.top, 0, height - pad.bottom);
  gradient.addColorStop(0, `${options.color}40`);
  gradient.addColorStop(1, `${options.color}00`);

  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.lineTo(points[points.length - 1].x, height - pad.bottom);
  ctx.lineTo(points[0].x, height - pad.bottom);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.beginPath();
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = options.color;
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.stroke();

  points.slice(-1).forEach((point) => {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = options.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  ctx.fillStyle = "#637281";
  ctx.font = "800 11px Inter, system-ui, sans-serif";
  ["12 AM", "6 AM", "12 PM", "6 PM"].forEach((label, index) => {
    const x = pad.left + (plotW / 3) * index - 14;
    ctx.fillText(label, x, height - 8);
  });
}

function renderCharts() {
  drawChart(charts.voltage, state.voltage, ranges.voltage);
  drawChart(charts.current, state.current, ranges.current);
  drawChart(charts.energy, state.energy, ranges.energy);
}

function updateReadings() {
  const voltage = state.voltage.at(-1);
  const current = state.current.at(-1);
  const energy = state.energy.at(-1);
  const load = round((voltage * current) / 1000, 2);
  const carbon = round(energy * 0.74, 1);
  const temperature = round(26 + random(-1.2, 1.4));
  const humidity = round(58 + random(-4, 5));

  values.voltage.textContent = voltage.toFixed(0);
  values.current.textContent = current.toFixed(1);
  values.energy.textContent = energy.toFixed(1);
  values.carbon.textContent = carbon.toFixed(1);
  values.temperature.textContent = temperature;
  values.humidity.textContent = humidity;
  values.meterLoad.textContent = `${load.toFixed(2)} kW`;
  values.homeLoad.textContent = load < 1.6 ? "Light" : load < 2.8 ? "Moderate" : "High";
  values.updatedAt.textContent = `Updated ${new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;

  trends.voltage.textContent = voltage > 234 ? "Slightly high" : voltage < 220 ? "Watch dip" : "Stable";
  trends.current.textContent = current > 10 ? "Peak appliance draw" : "Normal draw";
  trends.energy.textContent = energy < 9 ? "18% below limit" : "Near daily limit";
  trends.carbon.textContent = carbon < 7 ? "Saved 1.2 kg today" : "Reduce peak usage";
}

function tick() {
  const latestVoltage = round(226 + Math.sin(Date.now() / 18000) * 5 + random(-1.6, 1.6), 1);
  const latestCurrent = round(8.5 + Math.cos(Date.now() / 16000) * 2.1 + random(-0.8, 0.8), 1);
  const nextEnergy = round(state.energy.at(-1) + random(0.04, 0.16), 1);

  state.voltage.push(latestVoltage);
  state.current.push(Math.max(2.5, latestCurrent));
  state.energy.push(nextEnergy);

  Object.keys(state).forEach((key) => {
    state[key] = state[key].slice(-24);
  });

  updateReadings();
  renderCharts();
}

document.querySelectorAll(".segmented button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(".segmented .active").classList.remove("active");
    button.classList.add("active");
  });
});

document.querySelectorAll(".device-row input").forEach((toggle) => {
  toggle.addEventListener("change", () => {
    const activeDevices = document.querySelectorAll(".device-row input:checked").length;
    const reduction = 10 + (4 - activeDevices) * 3;
    trends.carbon.textContent = `Automation saving ${reduction}%`;
  });
});

window.addEventListener("resize", renderCharts);

updateReadings();
renderCharts();
setInterval(tick, 3500);
