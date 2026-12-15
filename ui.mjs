import {parseCSV, clean, summarize, watchlist} from './analytics.mjs';
const $=id=>document.getElementById(id);
const elt=(tag,value,cls)=>{const e=document.createElement(tag); if(value!=null)e.textContent=value; if(cls)e.className=cls; return e;};
const fmt=new Intl.NumberFormat('en-IN');
const n=value=>fmt.format(value);
const pct=(a,b)=>b ? (100*a/b).toFixed(1)+'%' : '–';
const keys=['city','mode','month'];
let all=[], quality={}, source='Synthetic demo';
function setup(csv, name, isDemo=false){
  const rows=parseCSV(csv);
  ({orders:all,quality}=clean(rows));
  source=name;
  $('source').textContent=isDemo?'SYNTHETIC DEMO':'LOCAL CSV';
  $('dataset').textContent=source+' · '+n(rows.length)+' source rows';
  $('error').hidden=true;
  for(const key of keys){
    const values=[...new Set(all.map(o=>o[key]).filter(Boolean))].sort();
    $(key).replaceChildren(new Option('All',''),...values.map(v=>new Option(v,v)));
  }
  render();
}
function render(){
  const chosen=all.filter(o=>keys.every(k=>!$(k).value||o[k]===$(k).value));
  const s=summarize(chosen);
  $('orders').textContent=n(s.count);
  $('ontime').textContent=pct(s.valid-s.late,s.valid);
  $('eligible').textContent=n(s.valid)+' eligible deliveries';
  $('late').textContent=n(s.late);
  $('laterate').textContent=pct(s.late,s.valid)+' of eligible deliveries';
  $('cancel').textContent=pct(s.cancelled,s.count);
  $('cities').replaceChildren();
  for(const city of s.cities){
    const row=elt('div',null,'barrow'), head=elt('div',null,'barhead'), track=elt('div',null,'bartrack'), fill=elt('span',null,'barfill');
    head.append(elt('span',city.city),elt('span',pct(city.late,city.valid)+' · '+n(city.late)+'/'+n(city.valid)));
    fill.style.width=(100*city.late/city.valid)+'%'; track.setAttribute('aria-hidden','true'); track.append(fill); row.append(head,track); $('cities').append(row);
  }
  if(!s.cities.length)$('cities').append(elt('p','No eligible deliveries in this selection.','muted'));
  const cutoff=Math.max(0,Math.min(100,Number($('threshold').value||20)))/100;
  const min=Math.max(1,Math.floor(Number($('minimum').value||25)));
  const list=watchlist(chosen,cutoff,min);
  $('watch').replaceChildren();
  for(const item of list){
    const row=elt('div',null,'watchrow');
    row.append(elt('span',item.city+' / '+item.mode),elt('strong',pct(item.late,item.deliveries)+' · '+n(item.late)+'/'+n(item.deliveries)));
    $('watch').append(row);
  }
  if(!list.length)$('watch').append(elt('p','No groups meet both watchlist limits.','muted'));
  $('quality').replaceChildren();
  for(const [k,label] of Object.entries({duplicate:'Duplicate rows',conflict:'Conflicting IDs',missingId:'Rows without an ID',invalidDates:'Delivered without valid dates'})){
    const group=elt('div');group.append(elt('dt',label),elt('dd',n(quality[k]??0)));$('quality').append(group);
  }
}
const complain=e=>{$('error').textContent=e.message;$('error').hidden=false;};
async function demo(){
  const response=await fetch(new URL('./data/demo.csv',import.meta.url));
  if(!response.ok)throw Error('The demo data could not load. You can still choose a CSV.');
  setup(await response.text(),'Indian delivery simulation',true);
}
$('demo').onclick=()=>demo().catch(complain);
$('reset').onclick=()=>{for(const k of keys)$(k).value='';render();};
for(const k of [...keys,'threshold','minimum'])$(k).oninput=render;
$('file').onchange=async event=>{
  const input=event.currentTarget,file=input.files[0];
  if(!file)return;
  try{ if(file.size>25000000)throw Error('Please select a CSV smaller than 25 MB.');setup(await file.text(),file.name); }
  catch(e){complain(e);}finally{input.value='';}
};
demo().catch(complain);
