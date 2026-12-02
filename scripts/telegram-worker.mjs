import {createClient} from "@supabase/supabase-js";
const {NEXT_PUBLIC_SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY:key,TELEGRAM_BOT_TOKEN:token}=process.env;
if(!url || !key || !token) throw new Error("Worker uchun URL, server kaliti va bot tokenini sozlang.");
const client=createClient(url,key,{auth:{persistSession:false}});
const kinds={call:"Qayta qo‘ng‘iroq",office:"Ofis uchrashuvi",flight:"Uchish",documents:"Hujjat topshirish",meeting:"Guruh yig‘ilishi",return:"Qaytish"};
const clock=new Intl.DateTimeFormat("uz-UZ",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Tashkent"});
async function deliver(){
  const {data}=await client.rpc("claim_travel_reminder").throwOnError();
  const job=data[0];
  if(!job) return false;
  let status="pending", delay=Math.min(3600,2**Math.min(job.attempt,10)*15);
  try {
    const response=await fetch("https://api.telegram.org/bot"+token+"/sendMessage",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:job.chat_id,text:"RAVON OS · "+kinds[job.kind]+"\n"+clock.format(new Date(job.due_at))+" (Toshkent)\nMijoz tafsilotlarini RAVON OS kun tartibidan ko‘ring."}),signal:AbortSignal.timeout(15000)});
    const body=await response.json();
    if(body.ok) status="sent";
    else if(body.parameters?.retry_after) delay=body.parameters.retry_after;
    else if([400,403].includes(response.status)) status="failed";
  } catch { /* Lease and retry cover temporary network failures. */ }
  await client.from("deliveries").update({status,retry_at:status==="pending"?new Date(Date.now()+delay*1000).toISOString():null,lease_until:null})
    .match({task_id:job.task_id,due_at:job.due_at,recipient_id:job.recipient_id,channel:"telegram",attempts:job.attempt}).throwOnError();
  return true;
}
for(;;){
  try{if(await deliver()) continue;}catch{console.error("Eslatma navbatiga ulanishda xatolik.");}
  await new Promise(resolve=>setTimeout(resolve,15000));
}
