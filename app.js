const DATA = {
 vg: [
  {n:"Волгоградское водохранилище и впадающие реки", d:"1 мая — 30 июня", s:"amber", note:"С берега: одна поплавочная/донная удочка или спиннинг, не более 2 крючков на рыбака (Волжско-Каспийский бассейн)."},
  {n:"Волга, Ахтуба ниже Волжской ГЭС, пойма, Сарпинские озёра", d:"1 мая — 15 июня", s:"amber", note:"С берега, одна удочка, до 2 крючков, вне нерестовых участков (приложение 2 к правилам)."},
  {n:"Река Еруслан от с. Беляевка и притоки", d:"25 апреля — 30 июня", s:"red", note:"Запрет добычи без послаблений."},
  {n:"Водохранилища Волго-Донского канала", d:"25 апреля — 25 июня", s:"amber", note:"С берега, одна удочка, до 2 крючков."},
  {n:"Азово-Черноморский бассейн (Дон, Хопёр, Медведица и др.)", d:"20 апреля — 1 июня", s:"amber", note:"Правобережье области: только с берега, restrictions по орудиям лова."},
  {n:"Раки", d:"1 декабря — 14 июля; 16 августа — 14 сентября", s:"red", note:"Запрет на добычу раков."},
  {n:"Налим", d:"15 декабря — 15 февраля", s:"red", note:"Запрет на добычу налима."},
  {n:"У Волжской ГЭС", d:"круглый год", s:"red", note:"Верхний бьеф — ближе 0,5 км от плотины; нижний — от плотины до Волго-Ахтубинского канала и до устья Мокрой Мечетки."}
 ],
 sr: [
  {n:"Саратовское водохранилище и впадающие реки", d:"20 апреля — 10 июня", s:"amber", note:"Только с берега (не с берега острова), одна поплавочная/донная удочка или спиннинг, до 2 крючков на рыбака. Лодка без мотора — можно, улова в лодке быть не должно."},
  {n:"Большой и Малый Узень с притоками", d:"25 апреля — 25 июня", s:"red", note:"Запрет добычи."},
  {n:"Волгоградское водохранилище (в границах Саратовской области)", d:"1 мая — 30 июня", s:"amber", note:"С берега, одна удочка, до 2 крючков."},
  {n:"Хопёр, Медведица, малые реки бассейна Дона", d:"20 апреля — 1 июня", s:"amber", note:"Азово-Черноморский бассейн: restrictions по орудиям лова, только с берега."},
  {n:"Раки", d:"1 декабря — 14 июля; 16 августа — 14 сентября", s:"red", note:"Запрет на добычу раков."},
  {n:"Налим", d:"15 декабря — 15 февраля", s:"red", note:"Запрет на добычу налима."}
 ]
};
const LBL={red:"Запрет",amber:"С берега",green:"Можно"};
const now=new Date(), doy=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5);
function inPeriod(d){ // d like "1 мая — 30 июня" or "20 апреля — 1 июня"
  const m={января:1,февраля:2,марта:3,апреля:4,мая:5,июня:6,июля:7,августа:8,сентября:9,октября:10,ноября:11,декабря:12};
  const parts=d.split(";");
  return parts.some(p=>{
    const nums=p.match(/(\d+) ([а-яё]+)/g)||[];
    if(nums.length<2) return false;
    const a=nums[0].match(/(\d+) ([а-яё]+)/), b=nums[1].match(/(\d+) ([а-яё]+)/);
    const start=+a[1]+((m[a[2]]||1)-1)*30, end=+b[1]+((m[b[2]]||1)-1)*30;
    return doy>=start && doy<=end;
  });
}
let region='vg';
function render(){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.dataset.r===region));
  document.getElementById('list').innerHTML = DATA[region].map(x=>{
    const active=inPeriod(x.d);
    return `<div class=card><div class=top><div><div class=name>${x.n}</div><div class=dates>${x.d}</div></div><span class="badge ${active?x.s:'green'}">${active?LBL[x.s]:'Вне срока'}</span></div><div class=note>${x.note}</div></div>`;
  }).join('');
}
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{region=t.dataset.r;render()});
render();
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
let deferred;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;document.getElementById('install').style.display='block'});
document.getElementById('install').onclick=()=>{if(deferred){deferred.prompt();deferred=null}};
