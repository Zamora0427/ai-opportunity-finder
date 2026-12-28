'use strict';

const el=id=>document.getElementById(id);
let session=Finder.session(1), selected='R12', current;
function render(){
  const jobs=Finder.qualify(Finder.cases,Number(el('floor').value));
  const eligible=jobs.filter(j=>j.status==='Shortlist');
  const visible=el('only').checked?eligible:jobs;
  current=visible.find(j=>j.id===selected) || visible[0];
  if(current) selected=current.id;
  el('count').textContent=`${eligible.length} shortlisted / ${jobs.length} unique`;
  el('balance').textContent=`Draft credit · ${session.left} of 1 left`;
  el('queue').innerHTML=visible.map(j=>`
    <button class="row" aria-current="${selected===j.id}" data-id="${j.id}">
      <strong>${j.score}</strong><span><b>${j.title}</b><small>${j.company} · ${j.base?'$'+j.base+'k':'Pay unknown'}</small></span>
      <span class="${j.status==='Shortlist'?'good':'muted'}">${j.status}</span>
    </button>`).join('') || '<p>No roles pass these checks. Lower the floor or show all roles.</p>';
  el('archive').innerHTML=session.saved().map(j=>`<p>${j.title} · ${j.company} · ${j.status}</p>`).join('') || '<p>Saved roles stay here until you reset or reload.</p>';
  if(!current){
    el('evidence').innerHTML='<h2>No matching roles</h2>';
    el('save').disabled=el('draft').disabled=true;
    el('prompt').textContent='No draft credits spent on filtered roles.';
    return;
  }
  const j=current;
  const draft=session.preview(j.id), ok=j.status==='Shortlist';
  el('evidence').innerHTML=`<div class="entry"><h2>${j.company}</h2><span class="mono gold">${j.id} · ${j.score}/100</span></div>
    <p>${j.title}</p><div class="entry rule"><b>${j.status}</b><small>${j.remote?'Remote':'On site'} · Source ${j.source}</small></div>
    <h3 class="space">What influenced the score?</h3><div id="weights">
    ${j.weights.map(({term,weight})=>`<div><span>${term}</span>
      <span class="track"><i class="${weight<0?'negative':''}" style="width:${Math.min(100,Math.abs(weight)*65)}%"></i></span>
      <span class="mono">${weight>0?'+':''}${weight.toFixed(2)}</span></div>`).join('')}</div>`;
  el('save').disabled=false;
  el('save').textContent=session.saved().some(s=>s.id===j.id)?'Update archive':'Save role';
  el('draft').disabled=!ok||!!draft||!session.left;
  el('draft').textContent=draft?'Prompt ready':'Prepare prompt';
  el('prompt').textContent=!ok?'Review this role before drafting. Only shortlisted roles can use a credit.':
    draft || (session.left?'Prepare an interview question locally for one fictional credit.':'No credits left. Reset to start a new session.');
}
el('draft').onclick=()=>{session.draft(current);render();};
el('save').onclick=()=>{session.save(current);render();};
el('reset').onclick=()=>{
  session=Finder.session(1);
  selected='R12';
  el('floor').value='100';
  el('only').checked=false;
  render();
};
el('queue').onclick=e=>{
  const b=e.target.closest('button');
  if(!b) return;
  selected=b.dataset.id;
  render();
  el('queue').querySelector('[aria-current=true]').focus({preventScroll:true});
  if(matchMedia('(max-width:800px)').matches)el('evidence').scrollIntoView({block:'start'});
};
el('floor').onchange=el('only').onchange=render;
render();
