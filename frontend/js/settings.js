'use strict';

const notificationDefaults = {
  simComplete: true,
  subsidyUpdate: true,
  weeklySummary: false,
  priceAlerts: false,
  saveHistory: true,
  analytics: true
};

const themeExcludedPages = ['login.html', 'signup.html', 'forgot.html'];

const translations = {
  en: {
    'nav.home': '🏠 Home',
    'nav.simulation': '🔬 Simulation',
    'nav.estimation': '💰 Estimation',
    'nav.reports': '📄 Reports',
    'nav.energy': '⚡ Energy',
    'nav.settings': '⚙️ Settings',
    'nav.dashboard': '📊 Dashboard',
    'nav.learn': '📘 Learn',
    'settings.title': 'Settings',
    'settings.profile': '👤 My Profile',
    'settings.saveProfile': '💾 Save Profile',
    'settings.activity': '📊 Your Activity',
    'settings.theme': '🎨 Dashboard Theme',
    'settings.language': '🌐 Language',
    'settings.notifications': '🔔 Notifications',
    'settings.simComplete': 'Simulation Complete Alerts',
    'settings.subsidyUpdate': 'Subsidy Update Notifications',
    'settings.weeklySummary': 'Weekly Summary Email',
    'settings.priceAlerts': 'Price Alerts',
    'settings.saveHistory': 'Save Simulation History',
    'settings.analytics': 'Analytics & Usage Data',
    'settings.clearData': '🗑 Clear All Saved Data',
    'settings.logout': '🚪 Logout',
    'settings.about': 'ℹ️ About'
  },
  hi: {
    'nav.home': '🏠 होम',
    'nav.simulation': '🔬 सिमुलेशन',
    'nav.estimation': '💰 अनुमान',
    'nav.reports': '📄 रिपोर्ट',
    'nav.energy': '⚡ ऊर्जा',
    'nav.settings': '⚙️ सेटिंग्स',
    'nav.dashboard': '📊 डैशबोर्ड',
    'nav.learn': '📘 सीखें',
    'settings.title': 'सेटिंग्स',
    'settings.profile': '👤 मेरी प्रोफ़ाइल',
    'settings.saveProfile': '💾 प्रोफ़ाइल सहेजें',
    'settings.activity': '📊 आपकी गतिविधि',
    'settings.theme': '🎨 डैशबोर्ड थीम',
    'settings.language': '🌐 भाषा',
    'settings.notifications': '🔔 सूचनाएँ',
    'settings.simComplete': 'सिमुलेशन पूरा अलर्ट',
    'settings.subsidyUpdate': 'अनुदान अपडेट सूचनाएँ',
    'settings.weeklySummary': 'साप्ताहिक सारांश ईमेल',
    'settings.priceAlerts': 'कीमत अलर्ट',
    'settings.saveHistory': 'सिमुलेशन इतिहास सहेजें',
    'settings.analytics': 'विश्लेषण और उपयोग डेटा',
    'settings.clearData': '🗑 सभी डेटा हटाएँ',
    'settings.logout': '🚪 लॉगआउट',
    'settings.about': 'ℹ️ जानकारी'
  },
  kn: {
    'nav.home': '🏠 ಮನೆ',
    'nav.simulation': '🔬 ಸಿಮ್ಯುಲೇಷನ್',
    'nav.estimation': '💰 ಅಂದಾಜು',
    'nav.reports': '📄 ವರದಿಗಳು',
    'nav.energy': '⚡ ಶಕ್ತಿ',
    'nav.settings': '⚙️ ಸೆಟ್ಟಿಂಗ್ಸ್',
    'nav.dashboard': '📊 ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    'nav.learn': '📘 ಕಲಿಯಿರಿ',
    'settings.title': 'ಸೆಟ್ಟಿಂಗ್ಸ್',
    'settings.profile': '👤 ನನ್ನ ಪ್ರೊಫೈಲ್',
    'settings.saveProfile': '💾 ಪ್ರೊಫೈಲ್ ಉಳಿಸಿ',
    'settings.activity': '📊 ನಿಮ್ಮ ಚಟುವಟಿಕೆ',
    'settings.theme': '🎨 ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಥೀಮ್',
    'settings.language': '🌐 ಭಾಷೆ',
    'settings.notifications': '🔔 ಸೂಚನೆಗಳು',
    'settings.simComplete': 'ಸಿಮ್ಯುಲೇಷನ್ ಪೂರ್ಣ ಅಧಿಸೂಚನೆಗಳು',
    'settings.subsidyUpdate': 'ಸಬ್ಸಿಡಿ ಅಪ್ಡೇಟ್‌ಗಳು',
    'settings.weeklySummary': 'ವಾರದ ಸಾರಾಂಶ ಇಮೇಲ್',
    'settings.priceAlerts': 'ಬೆಲೆ ಎಚ್ಚರಿಕೆಗಳು',
    'settings.saveHistory': 'ಸಿಮ್ಯುಲೇಷನ್ ಇತಿಹಾಸ ಉಳಿಸಿ',
    'settings.analytics': 'ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಉಪಯೋಗ ಡೇಟಾ',
    'settings.clearData': '🗑 ಎಲ್ಲಾ ಡೇಟಾವನ್ನು ಅಳಿಸಿ',
    'settings.logout': '🚪 ಲಾಗ್ ಔಟ್',
    'settings.about': 'ℹ️ ಮಾಹಿತಿ'
  }
};

function shouldApplyTheme(){
  const page = window.location.pathname.split('/').pop();
  return !themeExcludedPages.includes(page);
}

(async function(){
  loadSettings();
  if (window.location.pathname.split('/').pop() === 'settings.html') {
    if(!localStorage.getItem('solar_current_user')){ window.location.href='login.html'; return; }
    loadProfile();
    await loadStats();
  }
})();

function loadProfile(){
  const u=JSON.parse(localStorage.getItem('solar_current_user')||'{}');
  const saved=JSON.parse(localStorage.getItem('solar_profile')||'{}');
  if(document.getElementById('pName'))  document.getElementById('pName').value  = saved.name  || u.name  || '';
  if(document.getElementById('pEmail')) document.getElementById('pEmail').value = u.email || '';
  if(document.getElementById('pLoc'))   document.getElementById('pLoc').value   = saved.loc   || '';
  if(document.getElementById('pPhone')) document.getElementById('pPhone').value = saved.phone || '';
  // Avatar initial
  const av=document.getElementById('avatarIcon');
  if(av){ const n=u.name||'U'; av.textContent=n.charAt(0).toUpperCase(); }
}

function loadSettings(){
  const theme = localStorage.getItem('solar_theme') || 'default';
  const lang = localStorage.getItem('solar_language') || 'en';
  applyTheme(theme, true);
  applyLanguage(lang, true);
  if (document.getElementById('notifSimComplete')) {
    loadNotificationSettings();
  }
  initNotificationEvents();
}

function showToast(message, type = 'ok'){
  try {
    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  } catch (error) {
    console.error('showToast error:', error);
  }
}

function translatePage(lang){
  const map = translations[lang] || translations.en;
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (!key) return;
    const translation = map[key];
    if (translation) {
      el.textContent = translation;
    }
  });
}

function getCurrentUserEmail(){
  const user = JSON.parse(localStorage.getItem('solar_current_user') || '{}');
  return user.email || '';
}

function getNotificationHistory(){
  return JSON.parse(localStorage.getItem('solar_notification_history') || '{}');
}

function setNotificationHistory(history){
  localStorage.setItem('solar_notification_history', JSON.stringify(history));
}

function shouldShowNotification(key, intervalMs = 86400000){
  const history = getNotificationHistory();
  const last = history[key] || 0;
  return Date.now() - last >= intervalMs;
}

function markNotificationShown(key){
  const history = getNotificationHistory();
  history[key] = Date.now();
  setNotificationHistory(history);
}

async function initNotificationEvents(){
  const settings = getNotificationSettings();
  const page = window.location.pathname.split('/').pop();
  const email = getCurrentUserEmail();
  if (!email) return;

  try {
    if (settings.subsidyUpdate) {
      const subsidyPages = ['dashboard.html', 'estimation.html', 'estimation-result.html'];
      if (subsidyPages.includes(page) && shouldShowNotification('subsidyUpdate', 86400000)) {
        const res = await fetch('/api/get-subsidy-info', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const result = await res.json();
        if (result.success && result.message) {
          showToast(result.message, 'ok');
          markNotificationShown('subsidyUpdate');
        }
      }
    }

    if (settings.weeklySummary) {
      const summaryPages = ['dashboard.html', 'home.html'];
      if (summaryPages.includes(page) && shouldShowNotification('weeklySummary', 7 * 86400000)) {
        const res = await fetch('/api/get-weekly-summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const result = await res.json();
        if (result.success && result.message) {
          showToast(result.message, 'ok');
          markNotificationShown('weeklySummary');
        }
      }
    }

    if (settings.priceAlerts) {
      const pricePages = ['energy.html', 'dashboard.html'];
      if (pricePages.includes(page) && shouldShowNotification('priceAlerts', 86400000)) {
        const res = await fetch('/api/get-price-alert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const result = await res.json();
        if (result.success && result.message) {
          showToast(result.message, 'ok');
          markNotificationShown('priceAlerts');
        }
      }
    }
  } catch (error) {
    console.error('Notification fetch failed:', error);
  }
}

async function loadStats(){
  const user = JSON.parse(localStorage.getItem('solar_current_user')||'{}');
  const email = user.email;
  let sims = 0;
  let ests = 0;

  if (email) {
    try {
      const [simRes, estRes] = await Promise.all([
        fetch('/api/get-simulations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        }),
        fetch('/api/get-estimations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        })
      ]);

      const simJson = await simRes.json();
      const estJson = await estRes.json();
      sims = simJson.success ? Number(simJson.count || 0) : 0;
      ests = estJson.success ? Number(estJson.count || 0) : 0;
    } catch (err) {
      console.error('Failed to load stats:', err);
      sims = JSON.parse(localStorage.getItem('simReports')||'[]').length;
      ests = JSON.parse(localStorage.getItem('estReports')||'[]').length;
    }
  }

  if(document.getElementById('s_sim')) document.getElementById('s_sim').textContent=sims;
  if(document.getElementById('s_est')) document.getElementById('s_est').textContent=ests;
  if(document.getElementById('s_rep')) document.getElementById('s_rep').textContent=sims+ests;
}

function saveProfile(){
  const name  = document.getElementById('pName').value.trim();
  const loc   = document.getElementById('pLoc').value.trim();
  const phone = document.getElementById('pPhone').value.trim();
  localStorage.setItem('solar_profile',JSON.stringify({name,loc,phone}));
  // Update session name
  const u=JSON.parse(localStorage.getItem('solar_current_user')||'{}');
  if(name) u.name=name;
  localStorage.setItem('solar_current_user',JSON.stringify(u));
  showSettingMsg('profMsg','Profile saved successfully! ✅','ok');
}

function showSettingMsg(id,text,type){
  const el=document.getElementById(id);
  if(!el) return;
  el.textContent=text; el.className='msg '+type; el.style.display='block';
  setTimeout(()=>el.style.display='none',2800);
}

function setTheme(theme,el){
  document.querySelectorAll('.th').forEach(t=>t.classList.remove('active'));
  el.classList.add('active');
  localStorage.setItem('solar_theme',theme);
  applyTheme(theme);
}

function setLang(btn){
  const lang = btn.dataset.lang;
  if(!lang) return;
  applyLanguage(lang);
}

function applyTheme(theme, silent = false){
  document.body.classList.remove('theme-default','theme-blue','theme-purple','theme-green','theme-dark');
  if (!shouldApplyTheme()) {
    return;
  }
  document.body.classList.add('theme-' + theme);
  document.querySelectorAll('.th').forEach(t => {
    const themeKey = t.getAttribute('onclick')?.match(/setTheme\('(.+?)'/)?.[1];
    t.classList.toggle('active', themeKey === theme);
  });
  if(!silent) showSettingMsg('themeMsg', 'Theme "' + theme + '" saved! ✅', 'ok');
}

function applyLanguage(lang, silent = false){
  document.querySelectorAll('.lb').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === lang));
  localStorage.setItem('solar_language', lang);
  translatePage(lang);
  if(!silent) showSettingMsg('themeMsg','Language preference saved! ✅','ok');
}

function getNotificationSettings(){
  return JSON.parse(localStorage.getItem('solar_notifications') || JSON.stringify(notificationDefaults));
}

function loadNotificationSettings(){
  const settings = getNotificationSettings();
  document.getElementById('notifSimComplete').checked   = settings.simComplete;
  document.getElementById('notifSubsidyUpdate').checked = settings.subsidyUpdate;
  document.getElementById('notifWeeklySummary').checked = settings.weeklySummary;
  document.getElementById('notifPriceAlerts').checked   = settings.priceAlerts;
  document.getElementById('saveHistToggle').checked     = settings.saveHistory;
  document.getElementById('analyticsToggle').checked    = settings.analytics;
}

function saveNotificationSettings(){
  const settings = {
    simComplete: document.getElementById('notifSimComplete').checked,
    subsidyUpdate: document.getElementById('notifSubsidyUpdate').checked,
    weeklySummary: document.getElementById('notifWeeklySummary').checked,
    priceAlerts: document.getElementById('notifPriceAlerts').checked,
    saveHistory: document.getElementById('saveHistToggle').checked,
    analytics: document.getElementById('analyticsToggle').checked
  };
  localStorage.setItem('solar_notifications', JSON.stringify(settings));
  showSettingMsg('notifMsg', 'Notification settings saved ✅', 'ok');
}

async function clearData(){
  if(!confirm('This will delete ALL your simulation and estimation reports. Continue?')) return;

  const user = JSON.parse(localStorage.getItem('solar_current_user')||'{}');
  const email = user.email;

  if (!email) {
    alert('Unable to clear reports: user not signed in.');
    return;
  }

  try {
    await Promise.all([
      fetch('/api/clear-simulations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      }),
      fetch('/api/clear-estimations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })
    ]);
  } catch (err) {
    console.error('Clear data failed:', err);
    alert('Unable to clear server data at this time.');
    return;
  }

  localStorage.removeItem('simReports');
  localStorage.removeItem('estReports');
  loadStats();
  alert('All report data cleared successfully.');
}

function doLogout(){
  localStorage.removeItem('solar_current_user');
  window.location.href='login.html';
}
(function(){
  const links = document.querySelectorAll('.navbar a');
  const currentPage = window.location.pathname.split("/").pop();

  links.forEach(link => {
    const linkPage = link.getAttribute("href");

    if(linkPage === currentPage){
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });
})();