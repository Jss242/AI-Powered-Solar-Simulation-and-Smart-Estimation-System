function showMsg(text,type){
  const el=document.getElementById('msg');
  el.textContent=text;
  el.className='msg '+type;
  el.style.display='block';
}

async function resetPassword(){
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const confirm = document.getElementById('confirm').value;

  if(!email || !password || !confirm){
    showMsg("All fields required","err");
    return;
  }

  if(password.length < 6){
    showMsg("Password must be at least 6 characters","err");
    return;
  }

  if(password !== confirm){
    showMsg("Passwords do not match","err");
    return;
  }

  try{
    const res = await fetch('/api/reset-password',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ email, password })
    });

    const data = await res.json();

    if(data.success){
      showMsg("Password updated successfully!","ok");

      setTimeout(()=>{
        window.location.href='/';
      },1000);

    }else{
      showMsg(data.message,"err");
    }

  }catch(err){
    showMsg("Server error","err");
  }
}