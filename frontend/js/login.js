'use strict';

// ================= TOGGLE PASSWORD =================
function togglePw() {
  const pw = document.getElementById('password');
  pw.type = pw.type === 'password' ? 'text' : 'password';
}

// ================= SHOW MESSAGE =================
function showMsg(text, type) {
  const el = document.getElementById('msg');
  el.textContent = text;
  el.className = 'msg ' + type;
  el.style.display = 'block';
}

// ================= LOGIN FUNCTION =================
async function doLogin() {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (!email || !password) {
    showMsg('Please enter email and password', 'err');
    return;
  }

  const btn = document.getElementById('loginBtn');
  btn.innerHTML = 'Logging in... <span class="spin"></span>';
  btn.disabled = true;

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (data.success) {
      // ✅ ONLY CHANGE → store full user object
      localStorage.setItem('solar_current_user', JSON.stringify(data.user));

      showMsg('Login successful! Redirecting...', 'ok');

      setTimeout(() => {
        window.location.href = '/html/home.html';
      }, 800);

    } else {
      showMsg(data.message || 'Invalid email or password', 'err');
      btn.innerHTML = 'Login';
      btn.disabled = false;
    }

  } catch (err) {
    console.error(err);
    showMsg('Server not responding. Make sure Flask is running.', 'err');
    btn.innerHTML = 'Login';
    btn.disabled = false;
  }
}

// ================= ENTER KEY SUPPORT =================
document.addEventListener('DOMContentLoaded', function () {
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') doLogin();
  });
});


// ================= SIGNUP FUNCTION =================
async function doSignup(){
  const first_name = document.getElementById('first_name').value.trim();
  const last_name = document.getElementById('last_name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const confirm = document.getElementById('confirm').value;

  if(!first_name || !last_name || !email || !password || !confirm){
    showMsg('All fields required','err');
    return;
  }

  const nameRegex = /^[A-Za-z]+$/;

  if(!nameRegex.test(first_name) || !nameRegex.test(last_name)){
    showMsg('Only letters allowed in name','err');
    return;
  }

  if(password.length < 6){
    showMsg('Password must be at least 6 characters','err');
    return;
  }

  if(password !== confirm){
    showMsg('Passwords do not match','err');
    return;
  }

  const btn = document.getElementById('signupBtn');
  btn.innerHTML = 'Creating... <span class="spin"></span>';
  btn.disabled = true;

  try {
    const res = await fetch('/api/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        first_name,
        last_name,
        email,
        password
      })
    });

    const data = await res.json();

    if(data.success){
      showMsg('Account created! Redirecting...','ok');

      setTimeout(()=>{
        window.location.href = '/';
      },1000);

    } else {
      showMsg(data.message,'err');
      btn.innerHTML = 'Create Account';
      btn.disabled = false;
    }

  } catch(err){
    console.error(err);
    showMsg('Server error','err');
    btn.innerHTML = 'Create Account';
    btn.disabled = false;
  }
}

// ENTER KEY SUPPORT FOR SIGNUP
document.addEventListener('keydown', function(e){
  if(e.key === 'Enter') doSignup();
});