const code=document.querySelector('#code'),form=document.querySelector('form')
form.onsubmit=async e=>{
 e.preventDefault()
 const button=document.querySelector('#unlock')
 button.disabled=true
 try{
  const res=await fetch('api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:code.value.trim()})})
  if(res.ok){location.replace(location.pathname+location.search);return}
  document.querySelector('p').textContent=res.status===429?'请稍后再试。':'访问码不正确，请重新输入。'
 }catch{document.querySelector('p').textContent='连接中断，请重新进入。'}
 finally{button.disabled=false}
}
if(location.hash.length>4){code.value=location.hash.slice(1);history.replaceState(null,'',location.pathname);form.requestSubmit()}
