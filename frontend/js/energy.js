"use strict";
(function(){ if(!localStorage.getItem('solar_current_user')) window.location.href='login.html'; })();

function calculateEnergy() {
  const angle    = parseFloat(document.getElementById('angle').value);
  const sunlight = parseFloat(document.getElementById('sunlight').value);
  const panelW   = parseFloat(document.getElementById('panelW').value);
  const hours    = parseFloat(document.getElementById('hours').value);
  const loss     = parseFloat(document.getElementById('loss').value);
  const weather  = document.getElementById('sunMode').value;

  if (isNaN(angle) || isNaN(sunlight) || isNaN(panelW) || isNaN(hours) || isNaN(loss) || !weather) {
    alert('Please select all fields before calculating.');
    return;
  }

  // --- Weather factor ---
  const weatherFactors = { sunny: 1.0, partly: 0.8, cloudy: 0.6, rainy: 0.4 };
  const weatherFactor  = weatherFactors[weather] ?? 1.0;

  // --- Efficiency ---
  const anglePenalty  = Math.max(0, Math.abs(angle - 25) * 0.006);
  const lossReduction = (loss / 100) * 0.18;
  const baseEff       = Math.max(0.28, 0.82 - anglePenalty - lossReduction);
  const aiEff         = Math.min(0.98, baseEff + 0.12);

  // --- Power & energy ---
  const irradiance  = sunlight / 1000;
  const systemKw    = panelW / 1000;

  const fixedPower  = systemKw * irradiance * baseEff * weatherFactor;
  const aiPower     = systemKw * irradiance * aiEff  * weatherFactor;

  const fixedDaily  = fixedPower * hours;   // kWh/day
  const aiDaily     = aiPower   * hours;

  const percentGain = fixedDaily > 0 ? ((aiDaily - fixedDaily) / fixedDaily) * 100 : 0;

  // --- Time-based totals (using AI output as the "system output") ---
  const dailyKwh   = aiDaily;
  const monthlyKwh = dailyKwh * 30;
  const yearlyKwh  = dailyKwh * 365;

  // --- Appliance conversion ---
  // Daily energy consumption per appliance (kWh/day):
  //   Bulb  : 10W × 5 hrs  = 0.05 kWh
  //   Fan   : 75W × 8 hrs  = 0.60 kWh
  //   TV    : 100W × 4 hrs = 0.40 kWh
  //   Laptop: 60W × 6 hrs  = 0.36 kWh
  //   Fridge: 150W × 24 hrs= 3.60 kWh
  const appliances = {
    bulb  : { label: 'Bulbs',    icon: '💡', daily: 0.05,  unit: 'bulbs (10W, 5 hrs/day)'    },
    fan   : { label: 'Fans',     icon: '🌀', daily: 0.60,  unit: 'fans (75W, 8 hrs/day)'     },
    tv    : { label: 'TVs',      icon: '📺', daily: 0.40,  unit: 'TVs (100W, 4 hrs/day)'     },
    laptop: { label: 'Laptops',  icon: '💻', daily: 0.36,  unit: 'laptops (60W, 6 hrs/day)'  },
    fridge: { label: 'Fridges',  icon: '🧊', daily: 3.60,  unit: 'fridges (150W, 24 hrs/day)' },
  };

  const applianceCounts = {};
  for (const [key, item] of Object.entries(appliances)) {
    applianceCounts[key] = {
      ...item,
      count: Math.floor(dailyKwh / item.daily),
    };
  }

  // --- Insight ---
  let insight = '';
  if (dailyKwh < 1) {
    insight = 'This setup produces minimal energy — suitable for small lighting or phone charging needs.';
  } else if (dailyKwh < 3) {
    insight = 'This system can handle basic home lighting and small appliances comfortably.';
  } else if (dailyKwh < 6) {
    insight = 'This system can comfortably power a small home\'s daily needs including lights, fans, and a TV.';
  } else {
    insight = 'Excellent output! This system can power a full household including a refrigerator and multiple appliances.';
  }

  // --- Store in localStorage and navigate ---
  const result = {
    inputs: { angle, sunlight, panelW, hours, loss, weather },
    fixed : { daily: fixedDaily },
    ai    : { daily: aiDaily },
    percentGain,
    totals: { daily: dailyKwh, monthly: monthlyKwh, yearly: yearlyKwh },
    appliances: applianceCounts,
    insight,
  };

  localStorage.setItem('energy_result', JSON.stringify(result));
  window.location.href = 'energy-result.html';
}

window.calculateEnergy = calculateEnergy;