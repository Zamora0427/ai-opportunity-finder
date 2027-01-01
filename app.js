'use strict';

const el=id=>document.getElementById(id);
const controls={copy:'match',source:'offline',pay:'',location:'remote',minimum:'60',cap:'1',floor:'100'};
const stages={scout:'scan',research:'lab',qualify:'eval',drafts:'ledger',history:'saved'};
const payLabel=j=>j.source==='conflict'?'Conflicting pay':j.base===null?'Pay unknown':'$'+j.base+'k';
const pct=x=>x===null?'No predictions':Math.round(x*100)+'%';
let session,selected,current,opened;

function step(id,move=true){
  opened=id;
  for(const [button,panel] of Object.entries(stages)){
    el(button).setAttribute('aria-expanded',String(button===id));
    el(panel).hidden=button!==id;
  }
  el('drawer').hidden=!id;
  if(move&&id) el('steps').scrollIntoView({block:'start'});
}
for(const id of Object.keys(stages))el(id).onclick=()=>step(id===opened?null:id);
el('close').onclick=()=>{el(opened).focus();step(null);};
el('evaluate').onclick=()=>{step('qualify');el('qualify').focus({preventScroll:true});};

function evaluation(minimum){
  const {rows,counts,precision,recall}=Finder.evaluate(minimum);
  const {tp,fp,fn,tn}=counts;
  el('metrics').innerHTML=`<b>${tp+tn}/${rows.length} correct at ${minimum}</b>
    <span>${fp} false positive${fp===1?'':'s'} · ${fn} missed</span>
    <span>Precision <strong>${pct(precision)}</strong></span>
    <span>Recall <strong>${pct(recall)}</strong></span>`;
  const result={tp:'Correct match',tn:'Correct rejection',fp:'False positive',fn:'Missed match'};
  el('bench').innerHTML=rows.map(x=>`<div><span>${x.title}<small>${x.text}</small></span>
    <span>${x.expected?'Labeled match':'Labeled nonmatch'}</span><span>${x.score}</span>
    <b class="${x.key[0]==='f'?'warn':'good'}">${result[x.key]}</b></div>`).join('');
}

function panels(rows,jobs,eligible,minimum){
  const used=session.prompts(),saved=session.saved(),byId=id=>jobs.find(j=>j.id===id);
  const cedar=byId('R07'),copies=rows.filter(j=>j.id==='R07');
  const conflict=cedar.source==='conflict';
  const unknowns=jobs.filter(j=>['Pay unknown','Source unknown','Location unknown'].includes(j.status)).length;
  el('scans').textContent=`${rows.length} in · ${jobs.length} unique`;
  el('gaps').textContent=`${unknowns} to verify`;
  el('short').textContent=`${eligible.length} shortlisted`;
  el('balance').textContent=`${session.left} of ${session.limit} left`;
  el('kept').textContent=`${saved.length} reviewed`;
  el('merge').textContent=`${copies.map(j=>'R07 · '+payLabel(j)).join(' + ')} → ${
    conflict?'One role on hold. Verify the two salaries.':copies.length===1?'One original.':'One role. Repeated ID merged.'}`;
  el('result').textContent=['R03','R14'].map(id=>`${byId(id).company} · ${byId(id).status}`).join('   /   ');
  el('count').textContent=`${eligible.length} shortlisted / ${jobs.length} unique`;
  for(const option of el('cap').options)option.disabled=Number(option.value)<used.length;
  el('spent').textContent=`${used.length} spent · ${session.left} remaining. `+
    (used.length?'Drafted for '+used.map(id=>byId(id).company).join(', ')+'. Spent credits stay spent until reset.':'No prompts prepared yet.');
  el('archive').innerHTML=saved.map(j=>{
    const now=byId(j.id);
    const changed=['source','base','remote','minimum','floor','status'].some(k=>now[k]!==j[k]);
    return `<article><div class="entry"><b>${j.company} · ${j.decision}</b><button data-open="${j.id}">Review ${j.id}</button></div>
      <p>${j.title} · ${payLabel(j)} · ${j.status} · ${j.score}/100</p>
      <small>${j.source} · ${j.remote==null?'Location unknown':j.remote?'Remote':'On site'} · $${j.floor}k floor · minimum ${j.minimum}</small>
      ${changed?'<p class="warn">Saved snapshot. Current checks have changed.</p>':''}
      ${j.prompt?`<p>Saved prompt · ${j.prompt}</p>`:''}</article>`;
  }).join('')||'<p class="verdict">Save or hold a role to record your first decision.</p>';
  el('events').scrollTop=0;
  el('events').innerHTML=session.activity().map(e=>`<li><span>${String(e.number).padStart(2,'0')}</span><b>${e.step}</b><span>${e.message}</span></li>`).join('');
  evaluation(minimum);
}

function reason(j){
  if(j.source==='conflict')return 'The two copies list different salaries. Resolve R07 in Scout.';
  return ({
    'Pay unknown':'No annual base is listed. Confirm it in Research.',
    'Location unknown':'Remote eligibility is unverified. Check the location in Research.',
    'Source unknown':'The source did not respond. Verify its status in Research.',
    'Closed':'The sample posting is closed.',
    'On site':'The role requires on-site work.',
    'Below floor':`${payLabel(j)} falls below the $${j.floor}k base floor.`,
    'Low affinity':`The evidence passes, but ${j.score} falls below your minimum of ${j.minimum}.`,
    'Shortlist':'The role meets the base, remote, source and affinity requirements.'
  })[j.status];
}
function inspect(j){
  const draft=session.preview(j.id),held=session.isHeld(j.id),ok=j.status==='Shortlist'&&!held;
  const snapshot=session.saved().find(s=>s.id===j.id);
  const total=j.weights.reduce((s,w)=>s+w.weight,0);
  const help=j.source==='conflict'?'scout':['R03','R14'].includes(j.id)?'research':null;
  el('evidence').innerHTML=`<div class="entry"><h2>${j.company}</h2><span class="mono gold">${j.id} · ${j.score}/100</span></div>
    <p>${j.title}</p>
    <div class="verdict"><b class="${ok?'good':'warn'}">${held?'Human hold':j.status}</b>
    <p>${held&&j.status==='Shortlist'?'The checks pass, but you put this role on hold.':reason(j)}</p>${help?`<button class="link" data-step="${help}">${help==='scout'?'Inspect copies':'Change evidence'} ↗</button>`:''}</div>
    <div class="facts">${Finder.checks(j,j.floor,j.minimum).map(([label,value,pass])=>
      `<div><small>${label}</small><b class="${pass?'good':'warn'}">${pass?'✓':'!'} ${value}</b></div>`).join('')}</div>
    <div class="entry"><h3>What moved the score?</h3><small>Sum ${total>0?'+':''}${total.toFixed(2)}</small></div>
    <div id="weights">${j.weights.map(({term,weight})=>`<div><span>${term}</span>
      <span class="track"><i class="${weight<0?'negative':''}" style="width:${Math.min(50,Math.abs(weight)*34)}%"></i></span>
      <span class="mono">${weight>0?'+':''}${weight.toFixed(2)}</span></div>`).join('')}</div>`;
  el('draft').disabled=!ok||!!draft||!session.left;
  el('draft').textContent=ok&&draft?'Prompt ready':'Prepare prompt';
  el('save').disabled=held;
  el('save').textContent=snapshot?'Update archive':'Save role';
  el('hold').disabled=false;
  el('hold').textContent=held?'Release hold':'Hold';
  el('prompt').textContent=held?'Your hold blocks drafting. Release it to recheck eligibility.':
    !ok?'Draft blocked. You can still save the evidence.':
    draft||(session.left?'One simulated credit prepares an interview question. Nothing is sent.':'No credits left. Adjust the limit in Draft or reset the session.');
  el('decision').textContent=snapshot?`${j.company} · ${snapshot.decision} in the session archive.`:'';
}
function render(){
  const minimum=Number(el('minimum').value);
  const rows=Finder.fixtures({copy:el('copy').value,source:el('source').value,
    pay:Number(el('pay').value)||null,location:{remote:true,unknown:null,site:false}[el('location').value]});
  const jobs=Finder.qualify(rows,Number(el('floor').value),minimum);
  const eligible=jobs.filter(j=>j.status==='Shortlist'&&!session.isHeld(j.id));
  const visible=el('only').checked?eligible:jobs;
  current=visible.find(j=>j.id===selected)||visible[0];
  if(current)selected=current.id;
  panels(rows,jobs,eligible,minimum);
  el('queue').innerHTML=visible.map(j=>{
    const held=session.isHeld(j.id);
    const style=held||j.status.includes('unknown')?'warn':j.status==='Shortlist'?'good':'muted';
    return `<button class="row" aria-current="${selected===j.id}" data-id="${j.id}">
      <strong>${j.score}</strong><span><b>${j.title}</b><small>${j.company} · ${payLabel(j)}</small></span>
      <span class="${style}">${held?'On hold':j.source==='conflict'?'Conflict':j.status}</span></button>`;
  }).join('')||'<p class="space">No roles pass these checks. Lower the floor or show all roles.</p>';
  if(current)return inspect(current);
  el('evidence').innerHTML='<h2>No matching roles</h2><p>Check the filters or release a hold in Archive.</p>';
  for(const id of ['save','hold','draft'])el(id).disabled=true;
  el('draft').textContent='Prepare prompt';
  el('save').textContent='Save role';
  el('hold').textContent='Hold';
  el('decision').textContent='';
  el('prompt').textContent='No draft credits spent on filtered roles.';
}

function selectRole(id){
  selected=id;
  render();
  el('queue').querySelector('[aria-current=true]').focus({preventScroll:true});
  if(matchMedia('(max-width:850px)').matches)el('evidence').scrollIntoView({block:'start'});
}
el('queue').onclick=e=>{
  const b=e.target.closest('button');
  if(b)selectRole(b.dataset.id);
};
el('archive').onclick=e=>{
  const b=e.target.closest('[data-open]');
  if(!b)return;
  step(null);
  el('only').checked=false;
  selectRole(b.dataset.open);
};
el('evidence').onclick=e=>{
  const b=e.target.closest('[data-step]');
  if(b){step(b.dataset.step);el(b.dataset.step).focus({preventScroll:true});}
};
el('draft').onclick=()=>{
  if(!current||el('draft').disabled)return;
  session.draft(current);
  render();
};
el('save').onclick=()=>{
  if(!current||el('save').disabled)return;
  session.save(current);
  render();
};
el('hold').onclick=()=>{
  if(!current)return;
  session.save(current,session.isHeld(current.id)?'Saved':'Hold');
  el('only').checked=false;
  render();
};
const edits={
  copy:['Scout','R07','Second copy'],pay:['Research','R03','Moon Relay base'],
  location:['Research','R03','Moon Relay location'],source:['Research','R14','Sunbeam source'],
  floor:['Qualification',null,'Base floor'],minimum:['Qualification',null,'Minimum score']
};
for(const [id,[stage,target,field]] of Object.entries(edits)){
  el(id).onchange=()=>{
    if(target){selected=target;el('only').checked=false;}
    const value=el(id).selectedOptions[0].textContent;
    session.note(stage,field+' · '+value+'.');
    render();
  };
}
el('only').onchange=render;
el('cap').onchange=()=>{session.setLimit(Number(el('cap').value));render();};
function reset(){
  session=Finder.session(1);
  el('examples').open=el('explanation').open=false;
  selected='R12';
  for(const [id,value] of Object.entries(controls))el(id).value=value;
  el('only').checked=false;
  session.note('Scout','Merged two copies of R07. Nine records became eight roles.');
  session.note('Research','R03 has no base pay. R14 could not be checked.');
  session.note('Qualification','Two roles cleared the $100k floor and minimum score of 60.');
  step(null);
  render();
}
el('reset').onclick=reset;
reset();
