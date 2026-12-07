const PLACES=[
 {id:"torgun",name:"Торгун · Старополтавский р-н",center:"с. Торгун",lat:50.287948,lon:47.129245},
 {id:"pallas",name:"Палласовский район",center:"Палласовка",lat:50.04914,lon:46.8855},
 {id:"star",name:"Старополтавский район",center:"Старая Полтавка",lat:50.47683,lon:46.48275}
];
const SYN=29.530588853, REF=2451550.1; // новолуние 06.01.2000
const WMO={0:"ясно",1:"малооблачно",2:"облачно",3:"пасмурно",45:"туман",48:"иней",51:"морось",53:"морось",55:"морось",61:"дождь",63:"дождь",65:"дождь",71:"снег",73:"снег",75:"снег",80:"ливень",81:"ливень",82:"ливень",95:"гроза",96:"гроза с градом",99:"гроза с градом"};
function jd(d){return d.getTime()/86400000+2440587.5}
function moon(date){
  const age=((jd(date)-REF)%SYN+SYN)%SYN, illum=(1-Math.cos(2*Math.PI*age/SYN))/2;
  const names=["новолуние","растущая луна","первая четверть","растущая луна","полнолуние","убывающая луна","последняя четв.","убывающая луна"];
  const idx=Math.floor(age/SYN*8+0.5)%8;
  return {age,illum,name:names[idx],idx};
}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
function scoreDay(m,p,t,wind,code,pressDelta){
  // эмпирическая модель: база 50, поправки за луну, давление, температуру, ветер, погоду
  let s=50;
  const moonBonus=[-8,-4,6,10,-12,10,6,-4][m.idx];
  s+=moonBonus;
  // давление (hPa): комфорт 1008-1020, повышенное/низкое режеет
  if(p>=1008&&p<=1020) s+=8; else if(p>1020&&p<=1028) s+=2; else if(p<1008&&p>=1000) s+=0; else s-=8;
  // резкий скачок давления за сутки — плохо
  s-=Math.min(18,Math.abs(pressDelta)*2.2);
  // температура
  if(t>=14&&t<=24) s+=8; else if(t>=8&&t<14||t>24&&t<=28) s+=3; else if(t<0||t>32) s-=10; else s-=2;
  // ветер
  if(wind>=1&&wind<=4) s+=6; else if(wind<1) s+=1; else if(wind<=7) s-=2; else s-=10;
  // осадки/гроза
  if(code>=95) s-=15; else if(code>=51) s-=9; else if(code>=45) s-=4; else if(code===0||code===1) s+=4;
  return clamp(Math.round(s),5,98);
}
function verdict(v){return v>=75?{t:"Отличный клёв",c:"green"}:v>=58?{t:"Хороший клёв",c:"light"}:v>=42?{t:"Средний клёв",c:"amber"}:{t:"Слабый клёв",c:"red"}}
function todayIdx(dates){const s=new Date().toISOString().slice(0,10);let i=dates.indexOf(s);return i<0?0:i}
function hm(h){return String(Math.floor(h)).padStart(2,"0")+":"+String(Math.round((h%1)*60)).padStart(2,"0")}
function parseHM(x){const [h,m]=x.split(":").map(Number);return h+m/60}
let cur=PLACES[0].id, cache={};
async function load(place){
  const q=new URLSearchParams({latitude:place.lat,longitude:place.lon,
    daily:"weather_code,temperature_2m_max,wind_speed_10m_max,sunrise,sunset",
    hourly:"pressure_msl",timezone:"Europe/Moscow",forecast_days:7,past_days:1});
  const r=await fetch("https://api.open-meteo.com/v1/forecast?"+q);
  if(!r.ok) throw new Error("погода: HTTP "+r.status);
  return r.json();
}
function build(d){
  const daily=d.daily, hourly=d.hourly, out=[];
  for(let i=1;i<daily.time.length;i++){
    const date=daily.time[i], dt=new Date(date+"T12:00:00+03:00"), m=moon(dt);
    // среднее давление за daylight и дельта к предыдущему дню
    const pvals=hourly.pressure_msl.map((v,j)=>({t:hourly.time[j],v})).filter(x=>x.t.slice(0,10)===date).map(x=>x.v);
    const pprev=hourly.pressure_msl.map((v,j)=>({t:hourly.time[j],v})).filter(x=>x.t.slice(0,10)===daily.time[i-1]).map(x=>x.v);
    const avg=a=>a.reduce((s,v)=>s+v,0)/(a.length||1);
    const p=avg(pvals), dp=p-avg(pprev);
    const t=daily.temperature_2m_max[i], code=daily.weather_code[i], wind=daily.wind_speed_10m_max[i];
    const v=scoreDay(m,p,t,wind,code,dp), verd=verdict(v);
    const sunrise=parseHM(daily.sunrise[i].slice(11,16)), sunset=parseHM(daily.sunset[i].slice(11,16));
    out.push({date,dt,m,p,dp,t,wind,code,v,verd,morning:hm(Math.max(sunrise-1,4)),evening:hm(Math.min(sunset-1,22))});
  }
  return out;
}
const MON=["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
const WD=["вс","пн","вт","ср","чт","пт","сб"];
function render(){
  const place=PLACES.find(x=>x.id===cur);
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("on",t.dataset.id===cur));
  const sub=document.getElementById("sub");
  sub.textContent=place.name+" · "+place.center+" · "+place.lat.toFixed(3)+", "+place.lon.toFixed(3);
  const box=document.getElementById("list");
  const data=cache[cur];
  if(!data){box.innerHTML='<div class=card>Загружаю прогноз…</div>';return}
  if(data.error){box.innerHTML='<div class=card><b>Нет связи с сервисом погоды</b><div class=note>'+data.error+'. Проверьте интернет и обновите страницу.</div></div>';return}
  box.innerHTML=data.map((x,i)=>{
    const d=x.dt, top=new Date().toISOString().slice(0,10)===x.date?"сегодня":"";
    return `<div class=card><div class=top><div><div class=name>${d.getDate()} ${MON[d.getMonth()]} <span style="color:#718793">${WD[d.getDay()]} ${top}</span></div>
    <div class=dates>${x.verd.t} · ${x.v}/100</div></div><div class="score ${x.verd.c}">${x.v}</div></div>
    <div class=bar><i style="width:${x.v}%"></i></div>
    <div class=note>Луна: ${x.m.name}, освещённость ${Math.round(x.m.illum*100)}% · давление ${Math.round(x.p)} гПа (${x.dp>=0?"+":""}${x.dp.toFixed(1)}) · ${x.t}°C · ветер ${x.wind} м/с · ${WMO[x.code]||"погода"}</div>
    <div class=time>Лучшее время: <b>утро ${x.morning}</b> и <b>вечер ${x.evening}</b></div></div>`;
  }).join("");
}
document.querySelectorAll(".tab").forEach(t=>t.onclick=()=>{cur=t.dataset.id;if(!cache[cur])load(PLACES.find(p=>p.id===cur)).then(d=>{cache[cur]=build(d);render()}).catch(e=>{cache[cur]={error:e.message};render()});else render()});
async function init(){
  render();
  try{const d=await load(PLACES[0]);cache[cur]=build(d);render()}catch(e){cache[cur]={error:e.message};render()}
  if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
}
init();
