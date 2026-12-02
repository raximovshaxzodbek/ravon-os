"use client";
import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import {Bell,CalendarDays,Check,Clock3,Compass,LayoutDashboard,MapPin,Plane,UsersRound,Plus,Phone,BriefcaseBusiness,Files,Flag,PlaneLanding,X} from "lucide-react";
import {db} from "../lib/supabase";
import {Hotel,Tickets,Handshake,ShieldCheck} from "lucide-react";
import {Catalog} from "./catalog";
import {Staff} from "./staff";
import type {Access,Person} from "./sales-ui";
import {pages} from "../lib/pages";
import {Dashboard} from "./dashboard";

const segments={umra:"Umra",travel:"Xorijiy tur",domestic:"Ichki tur"};
const kinds={call:"Qayta qo‘ng‘iroq",office:"Ofis uchrashuvi",flight:"Uchish",documents:"Hujjat topshirish",meeting:"Guruh yig‘ilishi",return:"Qaytish"};
const icons={call:Phone,office:BriefcaseBusiness,flight:Plane,documents:Files,meeting:Flag,return:PlaneLanding};
type Segment=keyof typeof segments;

type Trip={id:string;customer_id:string;destination:string;segment:Segment;guide:string;group_name:string;passport_ready:boolean;visa_ready:boolean};
type Task={id:string;customer_id:string;trip_id:string|null;kind:keyof typeof kinds;title:string;due_at:string;lead_minutes:number};
type View="Turpaketlar"|"Aviachiptalar"|"Takliflar"|"Xodimlar"|"Kun tartibi"|"Mijozlar"|"Safarlar"|"Kalendar";
type FormKind="trip"|"event"|"edit"|"move";
const day=(d:Date)=>new Date(d.getTime()+5*3600000).toISOString().slice(0,10);
const clock=(s:string)=>new Intl.DateTimeFormat("uz-UZ",{timeZone:"Asia/Tashkent",hour:"2-digit",minute:"2-digit"}).format(new Date(s));
const months=["yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentabr","oktabr","noyabr","dekabr"];
const when=(s:string)=>{
  const local=day(new Date(s)).split("-");
  return Number(local[2])+" "+months[Number(local[1])-1];
};
export function Planner({userId}:{userId:string}){
  const [view,setView]=useState<View>("Kun tartibi"),[segment,setSegment]=useState("all"),[date,setDate]=useState(day(new Date()));
  const [access,setAccess]=useState<Access|null>(null);
  const [customers,setCustomers]=useState<Person[]>([]),[trips,setTrips]=useState<Trip[]>([]),[tasks,setTasks]=useState<Task[]>([]);
  const [error,setError]=useState(""),[ok,setOk]=useState(""),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false);
  const [form,setForm]=useState<FormKind>("event"),[customer,setCustomer]=useState(""),[trip,setTrip]=useState(""),[type,setType]=useState<Segment>("umra"),[editTask,setEditTask]=useState<Task|null>(null);
  const [now,setNow]=useState(Date.now()),[refresh,setRefresh]=useState(0);
  const [formVersion,setFormVersion]=useState(0);
  const dialog=useRef<HTMLDialogElement>(null);
  const reload=useCallback(()=>setRefresh(n=>n+1),[]);
  useEffect(()=>{
    let active=true;
    async function load(){
      const client=db!;
      const business=await client.from("businesses").select("id").eq("code","ravon-travel").single().throwOnError();
      const id=business.data.id;
      const [membership,people,journeys,events]=await Promise.all([
        client.from("members").select("business_id,role,can_create,can_edit,can_delete,can_catalog").eq("business_id",id).eq("user_id",userId).single().throwOnError(),
        pages<Person>((a,b)=>client.from("customers").select("*").eq("business_id",id).order("id").range(a,b)),
        pages<Trip>((a,b)=>client.from("trips").select("*,customers!inner(business_id)").eq("customers.business_id",id).order("created_at",{ascending:false}).order("id").range(a,b)),
        pages<Task>((a,b)=>client.from("tasks").select("*,customers!inner(business_id)").eq("customers.business_id",id).is("completed_at",null).order("due_at").order("id").range(a,b))
      ]);
      if(active){setAccess(membership.data);setCustomers(people);setTrips(journeys);setTasks(events);setLoaded(true);setError("");}
    }
    load().catch(()=>{if(active){setAccess(null);setCustomers([]);setTrips([]);setTasks([]);setLoaded(false);setError("Rejani yuklab bo‘lmadi. Ulanish, faol a’zolik va uchinchi SQL migratsiyasini tekshiring.");}});
    return ()=>{active=false;};
  },[refresh,userId]);
  useEffect(()=>{
    const tick=setInterval(()=>setNow(Date.now()),10000), poll=setInterval(reload,60000);
    window.addEventListener("focus",reload);
    return ()=>{clearInterval(tick);clearInterval(poll);window.removeEventListener("focus",reload);};
  },[reload]);
  const person=(id:string)=>customers.find(c=>c.id===id)?.name ?? "Mijoz";
  const journey=(id:string|null)=>trips.find(t=>t.id===id);
  const filtered=tasks.filter(t=>segment==="all" || journey(t.trip_id)?.segment===segment);
  const visibleTrips=trips.filter(t=>segment==="all"||t.segment===segment);
  const due=(t:Task)=>Date.parse(t.due_at);
  const alerts=tasks.filter(t=>customers.find(c=>c.id===t.customer_id)?.manager_id===userId && due(t)-t.lead_minutes*60000<=now);
  const today=day(new Date(now)),shown=view==="Kalendar"?filtered.filter(t=>day(new Date(t.due_at))===date):filtered;
  function open(which:FormKind,chosen?:Trip,task?:Task){
    setFormVersion(v=>v+1);setForm(which);setCustomer(chosen?.customer_id ?? task?.customer_id ?? customers[0]?.id ?? "");
    setTrip(chosen?.id ?? task?.trip_id ?? "");setType(chosen?.segment ?? (segment==="all"?"umra":segment as Segment));
    setEditTask(task ?? null);setOk("");setError("");dialog.current?.showModal();
  }
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(busy)return;
    const fields=new FormData(e.currentTarget),value=(k:string)=>String(fields.get(k)??"").trim();
    setBusy(true);setError("");
    try{
      if(form==="trip"||form==="edit"){
        const details={group_name:value("group"),guide:value("guide"),passport_ready:fields.has("passport"),visa_ready:fields.has("visa")};
        if(form==="trip") await db!.from("trips").insert({...details,customer_id:customer,segment:type,destination:value("destination")}).throwOnError();
        else await db!.from("trips").update(details).eq("id",trip).select("id").single().throwOnError();
      }else{
        const due_at=new Date(value("time")+":00+05:00").toISOString();
        if(Date.parse(due_at)<=Date.now())throw Error("Kelajakdagi sana va vaqtni tanlang.");
        const schedule={due_at,lead_minutes:Number(value("lead"))};
        if(form==="move" && editTask) await db!.from("tasks").update(schedule).eq("id",editTask.id).is("completed_at",null).select("id").single().throwOnError();
        else await db!.from("tasks").insert({...schedule,customer_id:customer,trip_id:trip||null,kind:value("kind"),title:value("title")||kinds[value("kind") as keyof typeof kinds]}).throwOnError();
      }
      dialog.current?.close();setOk("O‘zgarishlar saqlandi.");reload();
    }catch(err){setError(err instanceof Error?err.message:"Saqlashda xatolik. Ruxsat va ulanishni tekshiring.");}finally{setBusy(false);}
  }
  async function complete(id:string){
    setBusy(true);
    try{await db!.from("tasks").update({completed_at:new Date().toISOString()}).eq("id",id).select("id").single().throwOnError();setOk("Vazifa bajarildi.");reload();}
    catch{setError("Vazifani yakunlashda xatolik.");}finally{setBusy(false);}
  }
  const calendarStart=new Date((date||today)+"T12:00:00+05:00");
  const weekStart=calendarStart.getTime()-((calendarStart.getUTCDay()+6)%7)*86400000;
  const week=Array.from({length:7},(_,i)=>day(new Date(weekStart+i*86400000)));
  const selected=journey(trip), nav=[["Kun tartibi",LayoutDashboard],["Mijozlar",UsersRound],["Safarlar",Compass],["Kalendar",CalendarDays],["Turpaketlar",Hotel],["Aviachiptalar",Tickets],["Takliflar",Handshake],["Xodimlar",ShieldCheck]] as const;
  return <div className="workspace"><aside><nav aria-label="Ish joyi">{nav.filter(([v])=>v!=="Xodimlar"||access?.role==="admin").map(([v,I])=><button aria-current={view===v?"page":undefined} key={v} onClick={()=>{setView(v);reload();}}><I size={19}/>{v}</button>)}</nav><span className="zone"><Clock3 size={15}/> Toshkent · UTC+5</span></aside>
  <div className="desk"><div className="heading"><div><span className="eyebrow">{when(new Date(now).toISOString())} · RAVON TRAVEL</span><h1>{view}</h1></div>{["Safarlar","Kun tartibi","Kalendar"].includes(view) && <button disabled={!customers.length} onClick={()=>open(view==="Safarlar"?"trip":"event")}><Plus size={17}/>{view==="Safarlar"?"Safar qo‘shish":"Vaqt belgilash"}</button>}</div>
  {error && <p role="alert" className="notice">{error} <button onClick={reload}>Yangilash</button></p>}{ok && <p role="status">{ok}</p>}
  {alerts.length>0 && <section className="alarm" role="status"><Bell/><div><b>Eslatmalar · {alerts.length}</b><p>{person(alerts[0].customer_id)} · {alerts[0].title} · {when(alerts[0].due_at)}, {clock(alerts[0].due_at)}</p></div><button className="quiet" onClick={()=>{setView("Kalendar");setSegment("all");setDate(day(new Date(alerts[0].due_at)));}}>Ko‘rish</button></section>}
  {!access?<p role="status">{error?"":"Yuklanmoqda…"}</p>:view==="Xodimlar"?(access.role==="admin"&&<Staff/>):["Turpaketlar","Aviachiptalar","Takliflar"].includes(view)?<Catalog key={view} view={view} access={access} people={customers}/>:view==="Mijozlar"?<Dashboard userId={userId} access={access} people={customers} reload={reload}/>:<>
  <div className="filters" aria-label="Turizm yo‘nalishi">{Object.entries({all:"Barchasi",...segments}).map(([k,v])=><button key={k} aria-pressed={segment===k} onClick={()=>setSegment(k)}>{v}</button>)}</div>
  {view==="Kun tartibi" && <><div className="metrics">{[[CalendarDays,"Bugungi ishlar",filtered.filter(t=>day(new Date(t.due_at))===today).length],[Clock3,"Muddati o‘tgan",filtered.filter(t=>due(t)<now).length],[Plane,"Rejadagi parvozlar",filtered.filter(t=>t.kind==="flight"&&due(t)>=now).length]].map(([Icon,label,count])=>{const I=Icon as typeof Plane;return <article key={String(label)}><I/><span>{String(label)}</span><strong>{loaded?String(count):"…"}</strong></article>;})}</div>
  <button className="umra-card" onClick={()=>{setSegment("umra");setView("Safarlar");}}><span><MapPin size={16}/> Makka</span><strong>Umra safarlari</strong><small>Guruhlar va ziyoratchilar</small></button></>}
  {view==="Safarlar"?<section className="tripgrid">{visibleTrips.map(t=><article key={t.id}><span className="pill">{segments[t.segment]}</span><h2>{t.destination}</h2><b>{person(t.customer_id)}</b>{t.segment==="umra"&&<p>Guruh: {t.group_name||"Belgilanmagan"}<br/>Guruh rahbari: {t.guide||"Belgilanmagan"}<br/>Pasport: {t.passport_ready?"Tayyor":"Kutilmoqda"} · Viza: {t.visa_ready?"Tayyor":"Kutilmoqda"}</p>}<div className="actions"><button onClick={()=>open("event",t)}>Vaqt belgilash</button>{t.segment==="umra" && <button className="quiet" onClick={()=>open("edit",t)}>Tahrirlash</button>}</div></article>)}{loaded&&!visibleTrips.length&&<p>Bu yo‘nalishda hozircha safar yo‘q.</p>}</section>:
  <section className="panel"><div className="heading"><h2>{view==="Kalendar"?"Kunlik reja":"Navbatdagi ishlar"}</h2>{view==="Kalendar"&&<input aria-label="Kalendar kuni" type="date" value={date} onChange={e=>setDate(e.target.value||today)}/>}</div>
  {view==="Kalendar" && <div className="week">{week.map((d,i)=>{const n=filtered.filter(t=>day(new Date(t.due_at))===d).length;return <button key={d} aria-pressed={date===d} onClick={()=>setDate(d)}><span>{["Du","Se","Ch","Pa","Ju","Sh","Ya"][i]}</span><b>{Number(d.slice(-2))}</b><small>{n?n+" ish":"—"}</small></button>;})}</div>}
  {shown.map(t=>{const I=icons[t.kind],j=journey(t.trip_id);return <div className="event" key={t.id}><div className="iconbox"><I size={19}/></div><div><b>{person(t.customer_id)}</b><p>{kinds[t.kind]}{t.title!==kinds[t.kind]?" · "+t.title:""}{j?" · "+segments[j.segment]+" / "+j.destination:""}</p></div><time>{when(t.due_at)} · {clock(t.due_at)}</time><button className="quiet" aria-label={t.title+" vaqtini o‘zgartirish"} onClick={()=>open("move",undefined,t)}><Clock3 size={16}/></button><button className="quiet" aria-label={t.title+" bajarildi"} disabled={busy} onClick={()=>complete(t.id)}><Check size={16}/></button></div>;})}
  {loaded&&!shown.length&&<p>{customers.length?"Bu ro‘yxatda hozircha belgilangan ish yo‘q.":"Boshlash uchun Mijozlar bo‘limida birinchi mijozni qo‘shing."}</p>}</section>}</>}
  </div><dialog ref={dialog} onClose={()=>setError("")}><div className="heading"><h2>{{trip:"Yangi safar",event:"Vaqt belgilash",edit:"Umra tayyorgarligi",move:"Vaqtni o‘zgartirish"}[form]}</h2><button aria-label="Yopish" className="quiet" onClick={()=>dialog.current?.close()}><X size={18}/></button></div>
  <form key={formVersion} onSubmit={save}>
  {["trip","event"].includes(form)&&<label>Mijoz<select value={customer} onChange={e=>{setCustomer(e.target.value);setTrip("");}} required>{customers.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>}
  {form==="trip"&&<><label>Yo‘nalish<select value={type} onChange={e=>setType(e.target.value as Segment)}>{Object.entries(segments).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Manzil<input required name="destination" maxLength={160} placeholder={type==="umra"?"Makka va Madina":"Shahar yoki mamlakat"}/></label></>}
  {(form==="edit"||(form==="trip"&&type==="umra"))&&<><label>Guruh nomi<input name="group" defaultValue={form==="edit"?selected?.group_name:""}/></label><label>Guruh rahbari<input name="guide" defaultValue={form==="edit"?selected?.guide:""}/></label><label className="tick"><input type="checkbox" name="passport" defaultChecked={form==="edit"&&selected?.passport_ready}/>Pasport tayyor</label><label className="tick"><input type="checkbox" name="visa" defaultChecked={form==="edit"&&selected?.visa_ready}/>Viza tayyor</label></>}
  {form==="event"&&<><label>Safar<select value={trip} onChange={e=>setTrip(e.target.value)}><option value="">Umumiy aloqa</option>{trips.filter(t=>t.customer_id===customer).map(t=><option key={t.id} value={t.id}>{segments[t.segment]} · {t.destination} {t.group_name}</option>)}</select></label><label>Amal<select name="kind">{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label>Izoh<input name="title" placeholder="Masalan, ofis manzili yoki reys raqami"/></label></>}
  {(form==="event"||form==="move")&&<><label>Sana va vaqt (Toshkent)<input required type="datetime-local" name="time" defaultValue={editTask?new Date(due(editTask)+5*3600000).toISOString().slice(0,16):""}/></label><label>Eslatish<select name="lead" defaultValue={editTask?.lead_minutes??15}>{[[0,"Belgilangan vaqtda"],[15,"15 daqiqa oldin"],[30,"30 daqiqa oldin"],[60,"1 soat oldin"],[180,"3 soat oldin"],[1440,"1 kun oldin"]].map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></>}
  {error&&<p role="alert">{error}</p>}<button disabled={busy}>{busy?"Saqlanmoqda…":"Saqlash"}</button></form></dialog></div>;
}
