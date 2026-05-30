'use strict';

/* ── HELPERS ── */
function inr(num){ return Number(num).toLocaleString('en-IN'); }

function safeParse(v){ try{ return JSON.parse(v); }catch{ return null; } }

function setMsg(id, text, show){
  const el = document.getElementById(id);
  if(!el) return;
  el.textContent = text;
  el.style.display = show ? 'flex' : 'none';
}

function getCurrentUserEmail(){
  const user = safeParse(localStorage.getItem('solar_current_user')) || {};
  return user.email || '';
}

async function saveEstimationToServer(data){
  const email = getCurrentUserEmail();
  if(!email) return;

  try{
    const response = await fetch('/api/save-estimation', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email, ...data})
    });
    const json = await response.json();
    if(!json.success) throw new Error('Server returned failure');
  }catch(err){
    console.error('Save estimation to server failed:', err);
  }
}

/* ── SUGGESTION TEXT ── */
function getSuggestionText(){
  const type        = document.getElementById('areaType')?.value;
  const area        = parseFloat(document.getElementById('areaVal')?.value);
  const unit        = document.getElementById('unit')?.value;
  const bill        = parseFloat(document.getElementById('bill')?.value);
  const watt        = parseInt(document.getElementById('panelW')?.value);
  const locVal      = parseFloat(document.getElementById('location')?.value);
  const genThis     = parseFloat(document.getElementById('genThisMonth')?.value);
  const genLast     = parseFloat(document.getElementById('genLastMonth')?.value);

  if(!type||!area||!unit||isNaN(bill)||isNaN(watt)||isNaN(locVal)) return '';

  const sqft      = unit==='acre' ? area*43560 : area;
  const possKW    = sqft/100;
  const reqKW     = bill/700;
  const finalKW   = Math.min(possKW, reqKW);
  const estUse    = bill / 10; // approx. monthly kWh consumption at ₹10/kWh
  const monthly   = Math.round(finalKW * locVal * 0.75 * 30);

  if(!isNaN(genThis) && !isNaN(genLast)){
    if(genThis > genLast && genThis > monthly){
      return '⚡ This month’s generated energy is higher than last month and the estimate. Store excess in batteries, power an EV, or export surplus energy to the grid under net-metering.';
    }
    if(genThis > monthly){
      return '⚡ Actual generation this month is higher than the estimate. Use a battery, charge an EV, or sell surplus energy (≈₹2-4/kWh in many Indian markets).';
    }
  }

  if(monthly > estUse) {
    return '⚡ Your panels may generate more energy than your monthly consumption. Consider battery storage, EV charging, or selling excess back to the grid (₹2-4/kWh is a typical export range in India).';
  }
  if(finalKW < 1)  return '⚠️ Very small system. Consider increasing usable area or reducing bill threshold.';
  if(finalKW < 3)  return '💡 Compact system. More rooftop area or higher-watt panels will improve savings.';
  if(finalKW >= 10) return '🏭 Large system detected. Consider commercial-grade panels and a professional installer.';
  return '✅ Good system size. Strong ROI expected with proper south-facing installation.';
}

/* ── LIVE SUGGESTION on input ── */
function attachLiveSuggestion(){
  ['areaType','areaVal','unit','bill','panelW','location','genThisMonth','genLastMonth'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.addEventListener('change', updateSuggestionBox);
  });
}

function updateSuggestionBox(){
  const msg = getSuggestionText();
  const box = document.getElementById('suggestionBox');
  const txt = document.getElementById('suggestionMsg');
  if(!box||!txt) return;
  if(msg){ txt.textContent = msg; box.style.display='flex'; }
  else    { box.style.display='none'; }
}

/* ══════════════════════════════════════════════
   ESTIMATION PAGE — calculateEstimation()
══════════════════════════════════════════════ */
function calculateEstimation(){
  const type          = document.getElementById('areaType').value;
  const area          = parseFloat(document.getElementById('areaVal').value);
  const unit          = document.getElementById('unit').value;
  const bill          = parseFloat(document.getElementById('bill').value);
  const watt          = parseInt(document.getElementById('panelW').value);
  const locVal        = parseFloat(document.getElementById('location').value);
  const locText       = document.querySelector('#location option:checked')?.textContent || '';
  const genThisMonth  = parseFloat(document.getElementById('genThisMonth').value);
  const genLastMonth  = parseFloat(document.getElementById('genLastMonth').value);

  // ── VALIDATE ──
  if(!type||isNaN(area)||!unit||isNaN(bill)||isNaN(watt)||isNaN(locVal)){
    setMsg('errorMsg','⚠️ Please fill in all fields before estimating.',true);
    return;
  }
  if(bill<=0||watt<=0){
    setMsg('errorMsg','⚠️ Monthly bill and panel wattage must be greater than zero.',true);
    return;
  }

  setMsg('errorMsg','',false);

  // ── CALCULATE ──
  const sqft      = unit==='acre' ? area*43560 : area;
  const possKW    = Math.round((sqft/100)*100)/100;
  const reqKW     = Math.round((bill/700)*100)/100;
  const finalKW   = Math.round(Math.min(possKW,reqKW)*100)/100;

  const panelCost = Math.round(finalKW*1000*40);
  const invCost   = Math.round(finalKW*15000);
  const instCost  = Math.round(finalKW*12000);
  const labour    = Math.round(finalKW*8000);
  const total     = panelCost+invCost+instCost+labour;
  const subsidy   = Math.round(total*0.3);
  const finalCost = total-subsidy;
  const panelCount= finalKW>0 ? Math.max(1, Math.ceil(finalKW*1000/watt)) : 0;
  const costPerKW = finalKW>0 ? Math.round(finalCost/finalKW) : 0;

  const PR        = 0.75; // performance ratio
  const monthly   = Math.round(finalKW*locVal*PR*30);
  const annual    = Math.round(finalKW*locVal*PR*365);

  const saving    = bill;
  const payback   = finalCost>0&&saving>0 ? parseFloat((finalCost/(saving*12)).toFixed(1)) : 0;
  const lifetime  = Math.round(saving*12*25);

  // CO2 saved (0.82 kg per kWh, India grid average)
  const co2Annual = Math.round(annual*0.82);
  const co2Life   = Math.round(co2Annual*25);

  // Equivalent trees (1 tree absorbs ~21 kg CO2/yr)
  const trees     = Math.round(co2Annual/21);

  const isLargeHome = type==='home' && ((unit==='acre'?area*43560:area) > 1000);
  const isLargeLand = type==='land' && ((unit==='sqft'?area/43560:area) > 10);

  const result = {
    date: new Date().toLocaleString('en-IN',{hour12:false}),
    created_at: new Date().toISOString(),
    type, area, unit, bill,
    panelW: watt,
    panel_w: watt,
    locationText: locText,
    location_text: locText,
    locationValue: locVal,
    location_value: locVal,
    genThisMonth: isNaN(genThisMonth) ? 0 : genThisMonth,
    genLastMonth: isNaN(genLastMonth) ? 0 : genLastMonth,
    possKW,
    possible_kw: possKW,
    reqKW,
    required_kw: reqKW,
    finalKW,
    final_kw: finalKW,
    panelCost,
    panel_cost: panelCost,
    invCost,
    inv_cost: invCost,
    instCost,
    inst_cost: instCost,
    labour,
    labour_cost: labour,
    total,
    total_cost: total,
    subsidy,
    finalCost,
    final_cost: finalCost,
    panelCount,
    panel_count: panelCount,
    costPerKW,
    cost_per_kw: costPerKW,
    monthly,
    annual,
    saving,
    payback,
    lifetime,
    co2Annual,
    co2Life,
    trees
  };

  // Store current estimate for result page
  try { sessionStorage.setItem('solarData', JSON.stringify(result)); }
  catch(e){ console.error('Session storage error:',e); }

  // Also save to reports history in localStorage
  try{
    const hist = safeParse(localStorage.getItem('estReports')) || [];
    hist.unshift(result);
    localStorage.setItem('estReports', JSON.stringify(hist.slice(0,50)));
  } catch(e) {
    console.error('Local report save failed:', e);
  }

  // Save to server database (SQLite) when available
  saveEstimationToServer(result);

  // Show inline summary
  renderInlineSummary(result);

  // Show "View Report" button
  const btn = document.getElementById('viewReportBtn');
  if(btn) btn.style.display='block';

  // Show suggestion
  const box = document.getElementById('suggestionBox');
  const txt = document.getElementById('suggestionMsg');
  if(box&&txt){
    let msg = getSuggestionText();
    if(isLargeHome){
      msg = '⚠️ This is larger than a typical rooftop system. The calculation will still work but please verify rooftop feasibility and structural support.' + (msg ? ' ' + msg : '');
    }
    if(isLargeLand){
      msg = '⚠️ This is larger than a typical open land solar plot. The calculation will still work but consider commercial-scale planning.' + (msg ? ' ' + msg : '');
    }
    txt.textContent = msg;
    box.style.display=msg?'flex':'none';
  }
}

function renderInlineSummary(d){
  const sec = document.getElementById('estimationResults');
  if(!sec) return;
  sec.style.display='block';
  document.getElementById('summaryFinalKW').textContent   = d.finalKW.toFixed(2)+' kW';
  document.getElementById('summaryMonthly').textContent  = inr(d.monthly)+' kWh';
  document.getElementById('summaryAnnual').textContent   = inr(d.annual)+' kWh';
  document.getElementById('summaryFinalCost').textContent= '₹'+inr(d.finalCost);
  document.getElementById('summaryThisMonth').textContent = d.genThisMonth ? inr(d.genThisMonth)+' kWh' : '--';
  document.getElementById('summaryLastMonth').textContent = d.genLastMonth ? inr(d.genLastMonth)+' kWh' : '--';
  const summaryNetEl = document.getElementById('summaryNetMetering');
  if(summaryNetEl){
    const info = getNetMeteringInfo(d);
    summaryNetEl.textContent = info.summaryText;
    summaryNetEl.className = info.className;
  }
  document.getElementById('summaryPayback').textContent  = d.payback+' yrs';
}

function goToResultPage(){
  window.location.href = 'estimation-result.html';
}

/* ══════════════════════════════════════════════
   RESULT PAGE — renders on window.onload
══════════════════════════════════════════════ */
window.addEventListener('load', function(){

  // Only run on result page
  if(!location.pathname.includes('result')) {
    attachLiveSuggestion();
    return;
  }

  const d = safeParse(sessionStorage.getItem('solarData'));
  if(!d){ window.location.href='estimation.html'; return; }

  const loaderEl  = document.getElementById('loader');
  const contentEl = document.getElementById('content');

  // Show suggestion in loader
  const loaderSug = document.getElementById('loaderSuggestion');
  if(loaderSug){
    if(d.finalKW>=10) loaderSug.textContent='Large system detected — reviewing commercial-scale data...';
    else if(d.finalKW>=3) loaderSug.textContent='Great system size — calculating ROI and savings...';
    else loaderSug.textContent='Compact system — optimising recommendations for you...';
  }

  setTimeout(function(){
    loaderEl.style.display='none';
    contentEl.style.display='block';

    // ── SYSTEM SIZE ──
    document.getElementById('required').textContent = d.reqKW.toFixed(2)+' kW';
    document.getElementById('possible').textContent = d.possKW.toFixed(2)+' kW';
    document.getElementById('final').textContent    = d.finalKW.toFixed(2)+' kW';

    // ── COST ──
    document.getElementById('panelCost').textContent  = '₹'+inr(d.panelCost);
    document.getElementById('invCost').textContent    = '₹'+inr(d.invCost);
    document.getElementById('instCost').textContent   = '₹'+inr(d.instCost);
    document.getElementById('labour').textContent     = '₹'+inr(d.labour);
    document.getElementById('panelCount').textContent = d.panelCount+' panels';
    document.getElementById('costPerKW').textContent  = '₹'+inr(d.costPerKW)+' / kW';
    document.getElementById('total').textContent      = '₹'+inr(d.total);
    document.getElementById('subsidy').textContent    = '₹'+inr(d.subsidy)+' (30% Govt)';
    document.getElementById('finalCost').textContent  = '₹'+inr(d.finalCost);

    // ── ENERGY ──
    document.getElementById('monthly').textContent = inr(d.monthly)+' kWh';
    document.getElementById('annual').textContent  = inr(d.annual)+' kWh';
    const netInfo = getNetMeteringInfo(d);
    const netAmountEl = document.getElementById('netMeteringAmount');
    if(netAmountEl){
      netAmountEl.textContent = netInfo.amountText;
      netAmountEl.className = netInfo.className;
    }
    const netMsgEl = document.getElementById('netMeteringMsg');
    if(netMsgEl) netMsgEl.textContent = netInfo.detailText;

    // ── ROI ──
    document.getElementById('saving').textContent   = '₹'+inr(d.saving)+' / month';
    document.getElementById('payback').textContent  = d.payback+' years';
    document.getElementById('lifetime').textContent = '₹'+inr(d.lifetime);

    // ── ENV ──
    const co2El   = document.getElementById('co2Annual');
    const co2LEl  = document.getElementById('co2Life');
    const treesEl = document.getElementById('trees');
    if(co2El)  co2El.textContent  = inr(d.co2Annual)+' kg CO₂ / year';
    if(co2LEl) co2LEl.textContent = inr(d.co2Life)+' kg CO₂ over 25 yrs';
    if(treesEl)treesEl.textContent= d.trees+' trees equivalent / year';

    // ── SUGGESTIONS ──
    buildSuggestions(d);

    // ── CHARTS ──
    buildCharts(d);

  }, 1200);
});

/* ── SUGGESTIONS ── */
function getNetMeteringInfo(d){
  const exportRate = 3; // ₹ per kWh for net-metering credit estimate
  const gridRate   = 10; // ₹ per kWh approximate retail purchase rate
  const generation = d.genThisMonth > 0 ? d.genThisMonth : d.monthly;
  const estimatedUse = d.bill ? d.bill / 10 : d.monthly;
  const diff = Math.round((generation - estimatedUse) * 100) / 100;

  if(diff > 0){
    const amount = Math.round(diff * exportRate);
    return {
      amountText: '+₹'+inr(amount),
      summaryText: 'Profit: +₹'+inr(amount),
      detailText: 'Estimated surplus of '+inr(diff)+' kWh. Potential net-metering credit is approximately ₹'+inr(amount)+' at ₹'+exportRate+'/kWh.',
      className: 'net-metering-positive'
    };
  }

  if(diff < 0){
    const shortfall = Math.abs(diff);
    const cost = Math.round(shortfall * gridRate);
    return {
      amountText: '-₹'+inr(cost),
      summaryText: 'Loss: -₹'+inr(cost),
      detailText: 'Estimated deficit of '+inr(shortfall)+' kWh. You may need about ₹'+inr(cost)+' of grid power to cover remaining consumption.',
      className: 'net-metering-negative'
    };
  }

  return {
    amountText: '₹0',
    summaryText: 'Break-even',
    detailText: 'Your generation and estimated consumption are equal. No net-metering profit or loss is expected.',
    className: 'net-metering-neutral'
  };
}

function getNetMeteringSummary(d){
  const info = getNetMeteringInfo(d);
  return info.summaryText;
}

function buildSuggestions(d){
  const el = document.getElementById('suggest');
  if(!el) return;

  const items = [];

  const estimatedUse = d.saving ? Math.round(d.saving / 10) : 0;
  if(d.monthly > estimatedUse && estimatedUse > 0) {
    items.push('⚡ <strong>Excess energy expected.</strong> Your system may generate more monthly energy than your household uses. Consider battery storage, EV charging, or selling surplus power to the grid.');
  }

  if(d.finalKW < 3)
    items.push('🔸 <strong>System is compact.</strong> Increasing usable rooftop area or choosing 450–500W panels will significantly boost output and improve payback period.');
  else if(d.finalKW >= 10)
    items.push('🏭 <strong>Large-scale system.</strong> Consider commercial-grade bifacial panels and hire a MNRE-certified installer for best results.');
  else
    items.push('✅ <strong>Optimal system size</strong> for a residential or small commercial setup. South-facing installation at 10–15° tilt is recommended for India.');

  if(d.payback <= 4)
    items.push('🚀 <strong>Excellent ROI</strong> — payback under 4 years is outstanding. You\'ll be in pure savings mode for 20+ years.');
  else if(d.payback <= 7)
    items.push('📈 <strong>Good ROI</strong> — payback in '+d.payback+' years is well within the industry average of 5–8 years for India.');
  else
    items.push('⏳ <strong>Payback is '+d.payback+' years.</strong> Consider applying for PM Surya Ghar Muft Bijli Yojana subsidy to reduce upfront cost.');

  if(d.panelW >= 450)
    items.push('⚡ <strong>High-efficiency '+d.panelW+'W panels</strong> selected. These deliver more energy per sqft — ideal for space-constrained rooftops.');
  else
    items.push('💡 <strong>Tip:</strong> Upgrading to 450W or 500W panels can reduce the number of panels needed and lower installation cost per kW.');

  items.push('🌿 <strong>Environmental impact:</strong> Your system will offset approx. <strong>'+inr(d.co2Annual)+' kg of CO₂</strong> annually — equivalent to planting <strong>'+d.trees+' trees</strong> every year.');

  items.push('🔧 <strong>Maintenance tip:</strong> Clean panels monthly (morning or evening), check inverter LED indicators weekly, and schedule an annual professional inspection for maximum efficiency.');

  if(d.locVal >= 5.0)
    items.push('☀️ <strong>High solar irradiance region</strong> ('+d.locText+'). Your location is ideal for solar — expect consistent energy generation year-round.');
  else
    items.push('🌤️ <strong>Moderate solar irradiance</strong> ('+d.locText+'). Consider mono-PERC or bifacial panels for better low-light performance.');

  el.innerHTML = '<ul style="padding-left:18px;line-height:2;">'+items.map(i=>'<li>'+i+'</li>').join('')+'</ul>';
}

/* ── CHARTS ── */
function buildCharts(d){

  // 1. Cost Doughnut
  new Chart(document.getElementById('costChart'),{
    type:'doughnut',
    data:{
      labels:['Panels','Inverter','Installation','Labour'],
      datasets:[{
        data:[d.panelCost, d.invCost, d.instCost, d.labour],
        backgroundColor:['#f5c400','#4caf50','#2196f3','#ff5722'],
        borderColor:'#fff',
        borderWidth:3,
        hoverOffset:14
      }]
    },
    options:{
      responsive:true,
      animation:{duration:1800, easing:'easeOutQuart'},
      plugins:{
        legend:{position:'bottom', labels:{boxWidth:14, padding:14, font:{size:12}}},
        tooltip:{callbacks:{label:ctx=>' ₹'+inr(ctx.raw)+' ('+Math.round(ctx.raw/d.total*100)+'%)'}}
      }
    }
  });

  // 2. Energy Bar
  new Chart(document.getElementById('energyChart'),{
    type:'bar',
    data:{
      labels:['Monthly Output','Annual Output'],
      datasets:[{
        label:'kWh',
        data:[d.monthly, d.annual],
        backgroundColor:['rgba(76,175,80,0.85)','rgba(33,150,243,0.85)'],
        borderColor:['#388e3c','#1976d2'],
        borderWidth:2,
        borderRadius:10,
        maxBarThickness:60
      }]
    },
    options:{
      responsive:true,
      animation:{duration:1800, easing:'easeOutBounce'},
      plugins:{
        legend:{display:false},
        tooltip:{callbacks:{label:ctx=>' '+inr(ctx.parsed.y)+' kWh'}}
      },
      scales:{
        y:{beginAtZero:true, grid:{color:'rgba(0,0,0,0.06)'}, ticks:{callback:v=>inr(v)}},
        x:{grid:{display:false}}
      }
    }
  });

  // 3. Monthly savings line chart (projected 12 months)
  const savingsEl = document.getElementById('savingsChart');
  if(savingsEl){
    const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    // slight seasonal variation
    const factors=[0.90,0.92,0.98,1.05,1.08,1.10,1.05,1.03,1.00,0.97,0.93,0.89];
    const monthlySavings = factors.map(f=>Math.round(d.saving*f));
    new Chart(savingsEl,{
      type:'line',
      data:{
        labels:months,
        datasets:[{
          label:'Monthly Savings (₹)',
          data:monthlySavings,
          fill:true,
          backgroundColor:'rgba(245,196,0,0.15)',
          borderColor:'#f5c400',
          borderWidth:3,
          pointBackgroundColor:'#f5c400',
          pointRadius:5,
          pointHoverRadius:8,
          tension:0.4
        }]
      },
      options:{
        responsive:true,
        animation:{duration:1800, easing:'easeOutQuart'},
        plugins:{
          legend:{display:false},
          tooltip:{callbacks:{label:ctx=>' ₹'+inr(ctx.parsed.y)}}
        },
        scales:{
          y:{beginAtZero:false, grid:{color:'rgba(0,0,0,0.06)'}, ticks:{callback:v=>'₹'+inr(v)}},
          x:{grid:{display:false}}
        }
      }
    });
  }

  // 4. ROI cumulative bar (year 1–10)
  const roiEl = document.getElementById('roiChart');
  if(roiEl){
    const years = Array.from({length:10},(_,i)=>'Yr '+(i+1));
    let cum = -d.finalCost;
    const roiData = years.map(()=>{ cum+=d.saving*12; return Math.round(cum); });
    const colors = roiData.map(v=>v>=0?'rgba(76,175,80,0.85)':'rgba(244,67,54,0.75)');
    new Chart(roiEl,{
      type:'bar',
      data:{
        labels:years,
        datasets:[{
          label:'Cumulative Savings (₹)',
          data:roiData,
          backgroundColor:colors,
          borderRadius:8,
          maxBarThickness:50
        }]
      },
      options:{
        responsive:true,
        animation:{duration:1800, easing:'easeOutQuart'},
        plugins:{
          legend:{display:false},
          tooltip:{callbacks:{label:ctx=>' ₹'+inr(ctx.parsed.y)}}
        },
        scales:{
          y:{grid:{color:'rgba(0,0,0,0.06)'}, ticks:{callback:v=>'₹'+inr(v)}},
          x:{grid:{display:false}}
        }
      }
    });
  }

  // 5. CO2 savings gauge (simple doughnut)
  const co2El = document.getElementById('co2Chart');
  if(co2El){
    const indiaAvg = 1500; // avg Indian household annual kg CO2
    const pct = Math.min(Math.round(d.co2Annual/indiaAvg*100),100);
    new Chart(co2El,{
      type:'doughnut',
      data:{
        labels:['CO₂ Offset','Remaining'],
        datasets:[{
          data:[pct, 100-pct],
          backgroundColor:['#4caf50','#e0e0e0'],
          borderWidth:0,
          hoverOffset:8
        }]
      },
      options:{
        responsive:true,
        cutout:'72%',
        animation:{duration:1800, easing:'easeOutQuart'},
        plugins:{
          legend:{display:false},
          tooltip:{callbacks:{label:ctx=>ctx.label+': '+ctx.raw+'%'}},
          // center text via afterDraw plugin
        }
      },
      plugins:[{
        id:'centerText',
        afterDraw(chart){
          const {ctx,chartArea:{top,bottom,left,right}}=chart;
          ctx.save();
          ctx.font='bold 22px Poppins,sans-serif';
          ctx.fillStyle='#2d7a4f';
          ctx.textAlign='center';
          ctx.textBaseline='middle';
          ctx.fillText(pct+'%',(left+right)/2,(top+bottom)/2);
          ctx.restore();
        }
      }]
    });
  }
}

/* ── BACK ── */
function goBack(){ window.location.href='estimation.html'; }

/* ══════════════════════════════════════════════
   PDF DOWNLOAD  (jsPDF + html2canvas)
══════════════════════════════════════════════ */
async function downloadReport(){
  const d = safeParse(sessionStorage.getItem('solarData'));
  if(!d){ alert('No report data found. Please go back and estimate first.'); return; }

  const btn = document.querySelector('button[onclick="downloadReport()"]');
  if(btn){ btn.textContent='⏳ Generating PDF...'; btn.disabled=true; }

  try{
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' });
    const W = 210; // A4 width mm
    const margin = 14;
    let y = 0;

    // ── colour helpers ──
    const setFill = (r,g,b) => pdf.setFillColor(r,g,b);
    const setFont = (style,size,r=30,g=30,b=30) => {
      pdf.setFont('helvetica',style);
      pdf.setFontSize(size);
      pdf.setTextColor(r,g,b);
    };

    // ── HEADER BAND ──
    const reportTitle = 'Solar Estimation Report';
    setFill(245,196,0);
    pdf.rect(0,0,W,28,'F');
    setFont('bold',20,30,30,30);
    pdf.text(reportTitle,W/2,11,{align:'center'});
    pdf.setProperties({ title: reportTitle, subject: 'Generated solar estimation report' });
    setFont('normal',9,60,60,60);
    pdf.text('Generated: '+d.date,W/2,18,{align:'center'});
    pdf.text('Location: '+d.locText,W/2,23,{align:'center'});
    y=34;

    // ── SECTION helper ──
    function section(title){
      setFill(245,196,0);
      pdf.rect(margin,y,W-margin*2,7,'F');
      setFont('bold',11,30,30,30);
      pdf.text(title, margin+3, y+5);
      y+=10;
    }

    // ── ROW helper ──
    function row(label,value,alt){
      if(alt){ setFill(245,250,245); pdf.rect(margin,y,W-margin*2,6,'F'); }
      setFont('normal',10,80,80,80);
      pdf.text(label, margin+3, y+4.5);
      setFont('bold',10,30,30,30);
      pdf.text(String(value), W-margin-3, y+4.5, {align:'right'});
      y+=6;
    }

    // ── SYSTEM SIZE ──
    section('System Size');
    row('Required System Size',       d.reqKW.toFixed(2)+' kW',  false);
    row('Possible System Size',       d.possKW.toFixed(2)+' kW', true);
    row('Final System Size (Used)',   d.finalKW.toFixed(2)+' kW',false);
    row('Number of Panels',           d.panelCount+' panels',     true);
    row('Panel Wattage',              d.panelW+'W per panel',     false);
    row('Cost per kW',                'Rs.'+inr(d.costPerKW),     true);
    y+=4;

    // ── COST BREAKDOWN ──
    section('Cost Breakdown');
    row('Panel Cost',                 'Rs.'+inr(d.panelCost),     false);
    row('Inverter Cost',              'Rs.'+inr(d.invCost),       true);
    row('Installation Cost',          'Rs.'+inr(d.instCost),      false);
    row('Labour Cost',                'Rs.'+inr(d.labour),        true);
    // divider
    pdf.setDrawColor(200,200,200);
    pdf.line(margin,y,W-margin,y);
    y+=3;
    row('Total Before Subsidy',       'Rs.'+inr(d.total),         false);
    row('Government Subsidy (30%)',   '- Rs.'+inr(d.subsidy),     true);
    // highlight final
    setFill(39,174,96);
    pdf.rect(margin,y,W-margin*2,8,'F');
    setFont('bold',12,255,255,255);
    pdf.text('FINAL COST AFTER SUBSIDY', margin+3, y+5.5);
    pdf.text('Rs.'+inr(d.finalCost), W-margin-3, y+5.5,{align:'right'});
    y+=12;

    // ── ENERGY OUTPUT ──
    section('Energy Output');
    row('Monthly Energy Generation',  inr(d.monthly)+' kWh',     false);
    row('Annual Energy Generation',   inr(d.annual)+' kWh',      true);
    row('Solar Irradiance Used',      d.locVal+' kWh/m2/day',    false);
    row('Performance Ratio',          '75%',                      true);
    y+=4;

    // ── ROI ──
    section('Return on Investment');
    row('Monthly Bill Savings',       'Rs.'+inr(d.saving),       false);
    row('Annual Bill Savings',        'Rs.'+inr(d.saving*12),    true);
    row('Estimated Payback Period',   d.payback+' years',         false);
    row('25-Year Total Savings',      'Rs.'+inr(d.lifetime),     true);
    y+=4;

    // ── ENVIRONMENT ──
    section('Environmental Impact');
    row('CO2 Offset per Year',        inr(d.co2Annual)+' kg',    false);
    row('CO2 Offset over 25 Years',   inr(d.co2Life)+' kg',      true);
    row('Equivalent Trees Planted',   d.trees+' trees/year',     false);
    y+=4;

    // ── PRO SUGGESTIONS (wrap text) ──
    // new page if needed
    if(y > 230){ pdf.addPage(); y=14; }
    section('Pro Recommendations');
    const tips = [
      '1. Install panels south-facing at 10-15 degrees tilt for maximum irradiance in India.',
      '2. Use mono-PERC or bifacial panels for 5-10% higher efficiency in shaded or low-light conditions.',
      '3. Apply for PM Surya Ghar Muft Bijli Yojana subsidy before installation to reduce upfront cost.',
      '4. Clean panels monthly in morning/evening; dirt can reduce output by up to 25%.',
      '5. Schedule an annual professional inspection of wiring, inverter, and mounting brackets.',
      '6. Install a smart energy monitor to track daily generation and spot performance drops early.',
      '7. Consider a battery storage system if grid outages are frequent in your area.'
    ];
    setFont('normal',9.5,50,50,50);
    tips.forEach(tip=>{
      if(y>270){ pdf.addPage(); y=14; }
      const lines = pdf.splitTextToSize(tip, W-margin*2-4);
      lines.forEach(line=>{ pdf.text(line, margin+3, y); y+=5; });
      y+=2;
    });

    // ── FOOTER ──
    pdf.setFont('helvetica','italic');
    pdf.setFontSize(8);
    pdf.setTextColor(150,150,150);
    const pages = pdf.getNumberOfPages();
    for(let i=1;i<=pages;i++){
      pdf.setPage(i);
      pdf.text('Solar Estimation Report  |  AI Solar Tracking System  |  Page '+i+' of '+pages, W/2, 292,{align:'center'});
    }

    pdf.save('solar-estimation-report.pdf');

  }catch(err){
    console.error('PDF error:',err);
    alert('PDF generation failed. Please try again.');
  }finally{
    if(btn){ btn.textContent='⬇️ Download PDF Report'; btn.disabled=false; }
  }
}