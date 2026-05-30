'use strict';
(function(){
  if (!localStorage.getItem('solar_current_user')) window.location.href = 'login.html';
})();

const REPORT_KEYS = { sim: 'simReports', est: 'estReports' };

function fmt(value) {
  return '₹ ' + Number(value).toLocaleString('en-IN');
}

function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function getCurrentUserEmail() {
  const user = JSON.parse(localStorage.getItem('solar_current_user') || '{}');
  return user.email || '';
}

async function fetchReports(endpoint, fallbackKey) {
  const email = getCurrentUserEmail();
  if (!email) return safeParse(localStorage.getItem(fallbackKey)) || [];

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });

    const result = await res.json();
    if (result.success && Array.isArray(result.data)) {
      return result.data;
    }
  } catch (error) {
    console.error('Report fetch failed:', error);
  }

  return safeParse(localStorage.getItem(fallbackKey)) || [];
}

function normalizeSimReport(item) {
  return {
    date: item.created_at ? new Date(item.created_at).toLocaleString('en-IN', { hour12: false }) : item.date,
    angle: item.angle,
    temp: item.temperature,
    loss: item.loss,
    sunlight: item.sunlight,
    fixedEff: item.fixed_eff,
    aiEff: item.ai_eff,
    fixedPow: item.fixed_power,
    aiPow: item.ai_power,
    fixedE: item.fixed_energy,
    aiE: item.ai_energy,
    gain: item.gain
  };
}

function normalizeEstReport(item) {
  return {
    date: item.created_at ? new Date(item.created_at).toLocaleString('en-IN', { hour12: false }) : item.date,
    areaType: item.type || item.areaType,
    areaVal: item.area || item.areaVal,
    unit: item.unit,
    pw: item.panel_w || item.panelW || item.pw,
    panels: item.panel_count || item.panelCount || item.panels,
    cap: item.final_kw || item.finalKW || item.cap,
    panelCost: item.panel_cost || item.panelCost,
    installCost: item.inst_cost || item.installCost || ((item.inv_cost || item.invCost || 0) + (item.inst_cost || item.instCost || 0) + (item.labour_cost || item.labourCost || item.labour || 0)),
    totalCost: item.total_cost || item.totalCost || item.total,
    subsidy: item.subsidy,
    finalCost: item.final_cost || item.finalCost,
    bill: item.bill,
    locationText: item.location_text || item.locationText,
    monthly: item.monthly,
    annual: item.annual,
    saving: item.saving,
    payback: item.payback,
    lifetime: item.lifetime,
    costPerKW: item.cost_per_kw || item.costPerKW,
    co2Annual: item.co2Annual,
    co2Life: item.co2Life,
    trees: item.trees
  };
}

let _simReps = [];
let _estReps = [];

function showTab(tab, btn) {
  document.getElementById('simSection').style.display = tab === 'sim' ? 'block' : 'none';
  document.getElementById('estSection').style.display = tab === 'est' ? 'block' : 'none';
  document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

async function clearAll(type) {
  if (!confirm('Clear all ' + type + ' reports?')) return;

  const email = getCurrentUserEmail();
  if (!email) {
    alert('Please sign in to clear reports.');
    return;
  }

  const endpoint = type === 'sim' ? '/api/clear-simulations' : '/api/clear-estimations';

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const result = await response.json();
    if (!result.success) {
      throw new Error('Server clear failed');
    }
  } catch (error) {
    console.error('Clear reports failed:', error);
    alert('Failed to clear reports on server.');
    return;
  }

  localStorage.removeItem(type === 'sim' ? REPORT_KEYS.sim : REPORT_KEYS.est);
  loadAll();
}

async function loadAll() {
  if (!getCurrentUserEmail()) {
    window.location.href = 'login.html';
    return;
  }

  const [simData, estData] = await Promise.all([
    fetchReports('/api/get-simulations', REPORT_KEYS.sim),
    fetchReports('/api/get-estimations', REPORT_KEYS.est)
  ]);

  _simReps = simData.map(normalizeSimReport);
  _estReps = estData.map(normalizeEstReport);
  renderSim();
  renderEst();
}

function renderSim() {
  const el = document.getElementById('simList');
  if (!_simReps.length) {
    el.innerHTML = `<div class="empty">No simulation reports yet.<br><a href="simulation.html">Run a simulation</a> to generate reports.</div>`;
    return;
  }
  el.innerHTML = _simReps.map((r, i) => `
    <div class="rep-item">
      <div class="rep-num">Simulation Report ${i + 1}</div>
      <div class="rep-line">📅 Date: <span>${r.date}</span></div>
      <div class="rep-line">📐 Angle: <span>${r.angle}°</span> &nbsp;|&nbsp; 🌡 Temp: <span>${r.temp}°C</span> &nbsp;|&nbsp; Loss: <span>${r.loss}%</span></div>
      <div class="rep-line">🔲 Fixed Panel Energy: <span>${r.fixedE} kWh/day</span></div>
      <div class="rep-line">🤖 AI Panel Energy: <span>${r.aiE} kWh/day</span></div>
      <div class="rep-btns">
        <button class="btn-view" onclick="viewSim(${i})">👁 View Details</button>
        <button class="btn-pdf" onclick="downloadSim(${i})">📥 Download PDF</button>
      </div>
    </div>
  `).join('');
}

function renderEst() {
  const el = document.getElementById('estList');
  if (!_estReps.length) {
    el.innerHTML = `<div class="empty">No estimation reports yet.<br><a href="estimation.html">Run an estimation</a> to generate reports.</div>`;
    return;
  }
  el.innerHTML = _estReps.map((r, i) => `
    <div class="rep-item">
      <div class="rep-num">Estimation Report ${i + 1}</div>
      <div class="rep-line">📅 Date: <span>${r.date}</span></div>
      <div class="rep-line">🏠 Type: <span>${r.areaType === 'home' ? 'Home' : 'Open Land'}</span> &nbsp;|&nbsp; Area: <span>${r.areaVal} ${r.unit === 'acre' ? 'Acre' : 'sq ft'}</span></div>
      <div class="rep-line">🔢 Panels: <span>${r.panels}</span> &nbsp;|&nbsp; Capacity: <span>${r.cap} kW</span></div>
      <div class="rep-line">Monthly Bill: <span>${r.bill ? fmt(r.bill) : 'N/A'}</span> &nbsp;|&nbsp; Location: <span>${r.locationText || 'Unknown'}</span></div>
      <div class="rep-line">⚡ Energy: <span>${r.monthly ? r.monthly + ' kWh/mo' : '--'}</span> &nbsp;|&nbsp; Annual: <span>${r.annual ? r.annual + ' kWh' : '--'}</span></div>
      <div class="rep-line">💰 Savings: <span>${r.saving ? fmt(r.saving) : '--'}</span> &nbsp;|&nbsp; Payback: <span>${r.payback ? r.payback + ' yrs' : 'N/A'}</span></div>
      <div class="rep-line">Final Cost: <span>${fmt(r.finalCost)}</span></div>
      <div class="rep-btns">
        <button class="btn-view" onclick="viewEst(${i})">👁 View Details</button>
        <button class="btn-pdf" onclick="downloadEst(${i})">📥 Download PDF</button>
      </div>
    </div>
  `).join('');
}

function viewSim(i) {
  const r = _simReps[i];
  const gain = r.fixedE > 0 ? (((r.aiE - r.fixedE) / r.fixedE) * 100).toFixed(1) : 0;
  document.getElementById('mbox').innerHTML = `
    <h3>🔬 Simulation Report ${i + 1}</h3>
    <div class="mrow"><span class="mk">Date</span><span class="mv">${r.date}</span></div>
    <div class="mrow"><span class="mk">Panel Angle</span><span class="mv">${r.angle}°</span></div>
    <div class="mrow"><span class="mk">Temperature</span><span class="mv">${r.temp}°C</span></div>
    <div class="mrow"><span class="mk">System Loss</span><span class="mv">${r.loss}%</span></div>
    <div class="mrow"><span class="mk">Sunlight</span><span class="mv">${r.sunlight} W/m²</span></div>
    <div class="mrow"><span class="mk">Fixed Efficiency</span><span class="mv">${r.fixedEff}%</span></div>
    <div class="mrow"><span class="mk">AI Efficiency</span><span class="mv">${r.aiEff}%</span></div>
    <div class="mrow"><span class="mk">Fixed Energy/day</span><span class="mv">${r.fixedE} kWh</span></div>
    <div class="mrow"><span class="mk">AI Energy/day</span><span class="mv">${r.aiE} kWh</span></div>
    <div class="mrow"><span class="mk">AI Advantage</span><span class="mv green">+${gain}%</span></div>
    <button class="mclose" onclick="document.getElementById('modal').classList.remove('show')">Close</button>
  `;
  document.getElementById('modal').classList.add('show');
}

function viewEst(i) {
  const r = _estReps[i];
  document.getElementById('mbox').innerHTML = `
    <h3>💰 Estimation Report ${i + 1}</h3>
    <div class="mrow"><span class="mk">Date</span><span class="mv">${r.date}</span></div>
    <div class="mrow"><span class="mk">Area Type</span><span class="mv">${r.areaType === 'home' ? '🏠 Home' : '🌾 Open Land'}</span></div>
    <div class="mrow"><span class="mk">Area</span><span class="mv">${r.areaVal} ${r.unit === 'acre' ? 'Acre' : 'sq ft'}</span></div>
    <div class="mrow"><span class="mk">Panel Wattage</span><span class="mv">${r.pw}W</span></div>
    <div class="mrow"><span class="mk">Total Panels</span><span class="mv">${r.panels}</span></div>
    <div class="mrow"><span class="mk">Capacity</span><span class="mv">${r.cap} kW</span></div>
    <div class="mrow"><span class="mk">Location</span><span class="mv">${r.locationText || 'Unknown'}</span></div>
    <div class="mrow"><span class="mk">Monthly Bill</span><span class="mv">${r.bill ? fmt(r.bill) : 'N/A'}</span></div>
    <div class="mrow"><span class="mk">Monthly Energy</span><span class="mv">${r.monthly ? r.monthly + ' kWh' : 'N/A'}</span></div>
    <div class="mrow"><span class="mk">Annual Energy</span><span class="mv">${r.annual ? r.annual + ' kWh' : 'N/A'}</span></div>
    <div class="mrow"><span class="mk">Estimated Savings</span><span class="mv">${r.saving ? fmt(r.saving) : 'N/A'}</span></div>
    <div class="mrow"><span class="mk">Payback</span><span class="mv">${r.payback ? r.payback + ' yrs' : 'N/A'}</span></div>
    <div class="mrow"><span class="mk">Panel Cost</span><span class="mv">${fmt(r.panelCost)}</span></div>
    <div class="mrow"><span class="mk">Installation Cost</span><span class="mv">${fmt(r.installCost)}</span></div>
    <div class="mrow"><span class="mk">Total Cost</span><span class="mv">${fmt(r.totalCost)}</span></div>
    <div class="mrow"><span class="mk">Govt. Subsidy</span><span class="mv green">${r.subsidy > 0 ? '- ' + fmt(r.subsidy) : 'N/A'}</span></div>
    <div class="mrow"><span class="mk">Final Cost</span><span class="mv">${fmt(r.finalCost)}</span></div>
    <div class="mrow"><span class="mk">Payback Life</span><span class="mv">${r.lifetime ? fmt(r.lifetime) : 'N/A'}</span></div>
    <button class="mclose" onclick="document.getElementById('modal').classList.remove('show')">Close</button>
  `;
  document.getElementById('modal').classList.add('show');
}

function closeModal(e) {
  if (e.target === document.getElementById('modal'))
    document.getElementById('modal').classList.remove('show');
}

function reportPanelHtml(title, lines) {
  return `
    <div style="font-family:Poppins,Arial,sans-serif;background:#ffffff;border-radius:18px;padding:26px;max-width:760px;color:#1a1a1a;">
      <h1 style="font-size:24px;margin-bottom:12px;color:#111;">${title}</h1>
      <h2 style="font-size:16px;margin:0 0 18px;color:#333;">AI Solar Tracking System</h2>
      ${lines.map(line => `<div style="margin-bottom:8px;font-size:14px;color:#333;">${line}</div>`).join('')}
      <div style="margin-top:24px;font-size:12px;color:#555;">Generated by AI Solar Tracking System</div>
    </div>
  `;
}

function downloadSim(i) {
  const r = _simReps[i];
  if (!r || !window.downloadHtmlStringPdf) return;
  const gain = r.fixedE > 0 ? (((r.aiE - r.fixedE) / r.fixedE) * 100).toFixed(1) : 0;
  const html = reportPanelHtml(`Simulation Report #${i + 1}`, [
    `Date: ${r.date}`,
    `Panel Angle: ${r.angle}°`,
    `Temperature: ${r.temp}°C`,
    `System Loss: ${r.loss}%`,
    `Sunlight: ${r.sunlight} W/m²`,
    '',
    'Fixed Panel',
    `Efficiency: ${r.fixedEff}%`,
    `Power Output: ${r.fixedPow} W`,
    `Energy/day: ${r.fixedE} kWh`,
    '',
    'AI Tracking Panel',
    `Efficiency: ${r.aiEff}%`,
    `Power Output: ${r.aiPow} W`,
    `Energy/day: ${r.aiE} kWh`,
    '',
    `AI Advantage: +${gain}%`
  ]);
  downloadHtmlStringPdf(html, `simulation-report-${i + 1}.pdf`);
}

function downloadEst(i) {
  const r = _estReps[i];
  if (!r || !window.downloadHtmlStringPdf) return;
  const html = reportPanelHtml(`Estimation Report #${i + 1}`, [
    `Date: ${r.date}`,
    `Area Type: ${r.areaType === 'home' ? 'Home' : 'Open Land'}`,
    `Area: ${r.areaVal} ${r.unit === 'acre' ? 'Acre' : 'sq ft'}`,
    `Panel Wattage: ${r.pw}W`,
    `Location: ${r.locationText || 'Unknown'}`,
    `Monthly Bill: ${r.bill ? fmt(r.bill) : 'N/A'}`,
    '',
    `Total Panels: ${r.panels}`,
    `Capacity: ${r.cap} kW`,
    '',
    'Energy Output',
    `Monthly: ${r.monthly ? r.monthly + ' kWh' : 'N/A'}`,
    `Annual: ${r.annual ? r.annual + ' kWh' : 'N/A'}`,
    `Estimated Savings: ${r.saving ? fmt(r.saving) : 'N/A'}`,
    `Payback: ${r.payback ? r.payback + ' yrs' : 'N/A'}`,
    '',
    'Cost Breakdown',
    `Panel Cost: ${fmt(r.panelCost)}`,
    `Installation Cost: ${fmt(r.installCost)}`,
    `Total Cost: ${fmt(r.totalCost)}`,
    `Government Subsidy: ${r.subsidy > 0 ? '- ' + fmt(r.subsidy) : 'N/A'}`,
    `Final Cost: ${fmt(r.finalCost)}`,
    `25-Year Savings: ${r.lifetime ? fmt(r.lifetime) : 'N/A'}`
  ]);
  downloadHtmlStringPdf(html, `estimation-report-${i + 1}.pdf`);
}

function triggerDownload(text, filename) {
  const blob = new Blob([text], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}

document.addEventListener('DOMContentLoaded', function() {
  loadAll();
  const links = document.querySelectorAll('.navbar a');
  const currentPage = window.location.pathname.split('/').pop();
  links.forEach(link => {
    const linkPage = link.getAttribute('href');
    if (linkPage === currentPage) link.classList.add('active');
    else link.classList.remove('active');
  });
});
