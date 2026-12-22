export async function cloud(action,args={},secret){
 const response=await fetch('/api/organizer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,args,secret})})
 const data=await response.json()
 if(!response.ok){
  if(response.status===401 && action!=='login'){
   sessionStorage.clear()
   location.replace('/')
  }
  throw Error(data.error||'Request failed.')
 }
 return data
}
export async function logout(){
 try{await cloud('logout');sessionStorage.clear();location.replace('/')}
 catch(e){alert(e.message)}
}
