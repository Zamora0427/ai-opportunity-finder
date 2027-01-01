const {test} = require('node:test');
const assert = require('node:assert/strict');
const {cases,examples,scout,research,train,qualify,session} = require('./finder');
const list = qualify(cases,100);
const a = list[0];
test('guide examples agree with the default queue and rendered evidence',()=>{
  const read = name => require('node:fs').readFileSync(require('node:path').join(__dirname,name),'utf8');
  const intro = read('README.md').split(/\r?\n/)[2];
  const fields = {floor:{value:'100'},only:{checked:false},cap:{options:[]}};
  const document = {getElementById:id=>fields[id] ??= {setAttribute(){},querySelector:()=>({focus(){}})}};
  require('node:vm').runInNewContext(read('app.js'),{
    Finder:require('./finder'),document,matchMedia:()=>({matches:false})
  });
  for (const [id,company,base,score,status] of [
    ['R03','Moon Relay',null,88,'Pay unknown'],
    ['R07','Cedar Circuit',125,82,'Shortlist'],
    ['R20','Glint Works',145,46,'Low affinity']
  ]) {
    const job=list.find(row=>row.id===id);
    assert.deepEqual([job.company,job.base,job.score,job.status],[company,base,score,status]);
    const example=intro.split('**'+company+'**')[1].split(/\*\*(?:Cedar Circuit|Glint Works)\*\*/)[0];
    const pay=base===null?'Pay unknown':'$'+base+'k';
    for (const value of [id,score,pay,status]) assert.ok(example.toLowerCase().includes(String(value).toLowerCase()));
    assert.ok(fields.queue.innerHTML.includes(company+' · '+pay));
    fields.queue.onclick({target:{closest:()=>({dataset:{id}})}});
    const html=fields.evidence.innerHTML;
    for(const value of [company,job.title,id+' · '+score+'/100',status]) assert.ok(html.includes(value));
    assert.equal(fields.draft.disabled,status!=='Shortlist');
  }
});
test('one entry per requisition, including one deliberate repeat',()=>{
  assert.equal(scout(cases).length,8);
  assert.deepEqual(qualify([...cases].reverse(),100),list);
});
test('conflicting duplicates need verification',()=>{
  const [conflict] = scout([a,{...a,base:200}]);
  assert.equal(research(conflict,100),'Source unknown');
});
test('closed, unknown pay and unavailable sources stay out of the shortlist',()=>{
  for (const [id,status] of [['R18','Closed'],['R14','Source unknown'],['R03','Pay unknown'],['R19','On site']]) {
    assert.equal(list.find(j=>j.id===id).status,status);
  }
  assert.equal(research({...a,remote:null},100),'Location unknown');
});
test('hard filters override relevance, including an exact pay boundary',()=>{
  assert.equal(research(a,a.base),'Eligible');
  assert.equal(research(a,a.base+1),'Below floor');
  assert.ok(qualify(cases,160).every(x=>x.status!=='Shortlist'));
});
test('the model can explain its score and ignores unseen tokens',()=>{
  const model=train(examples);
  assert.equal(model('xyz').score,50);
  assert.deepEqual(model('CRM xyz'),model('crm'));
  assert.ok(model('sql workflow').score>model('office sales').score);
  assert.ok(model('sales').weights[0].weight<0);
});
test('blocked jobs cannot spend',()=>{
  const run=session();
  assert.throws(()=>run.draft(list.find(j=>j.status==='Pay unknown')));
  assert.equal(run.left,3);
});
test('one credit per unique eligible draft, with a hard limit',()=>{
  const run=session(1);
  assert.equal(a.status,'Shortlist');
  assert.equal(list[1].status,'Shortlist');
  assert.equal(run.draft(a),run.draft(a));
  assert.equal(run.left,0);
  assert.throws(()=>run.draft(list[1]),/No credits/);
  assert.throws(()=>session(-1));
});
test('archive retains a copy without contacting an employer',()=>{
  const run=session();
  run.draft(a);
  run.save(a);
  run.save(a);
  assert.equal(run.saved().length,1);
  assert.ok(Object.isFrozen(run.saved()[0]));
  assert.equal(run.saved()[0].prompt, run.preview(a.id));
  assert.equal(session().saved().length,0);
});

test('scenario changes never modify the nine original fixtures',()=>{
  const F=require('./finder');
  const run=options=>qualify(F.fixtures(options),100);
  const find=(opt,id='R03')=>run(opt).find(j=>j.id===id);
  assert.deepEqual(F.fixtures(),cases);
  assert.equal(F.fixtures({copy:'omit'}).length,8);
  assert.equal(find({copy:'disagree'},'R07').source,'conflict');
  assert.equal(find({copy:'disagree'},'R07').status,'Source unknown');
  const recovered=find({pay:120});
  assert.equal(recovered.status,'Shortlist');
  assert.equal(recovered.score,88);
  assert.equal(find({pay:90}).status,'Below floor');
  assert.equal(find({pay:150,location:null}).status,'Location unknown');
  assert.equal(find({pay:150,location:false}).status,'On site');
  assert.equal(find({source:'open'},'R14').status,'Shortlist');
  assert.equal(find({source:'closed'},'R14').status,'Closed');
  assert.equal(find({}).status,'Pay unknown');
  for(const options of [{copy:'other'},{source:'x'},{pay:Infinity},{location:'true'}])
    assert.throws(()=>F.fixtures(options),RangeError);
});

test('all four checks are visible even when an earlier gate fails',()=>{
  const F=require('./finder');
  const lookup=(rows,id)=>F.qualify(rows,100).find(j=>j.id===id);
  const onsite=F.checks(lookup(cases,'R19'),100,60);
  assert.deepEqual(onsite.map(c=>c[2]),[true,false,false,true]);
  const conflict=F.checks(lookup(F.fixtures({copy:'disagree'}),'R07'),100,60);
  assert.deepEqual(conflict.map(c=>c[2]),[false,true,false,true]);
  assert.equal(conflict[2][1],'Conflicting');
});

test('the eligibility rules always override the score slider',()=>{
  for (const minimum of [50,60,70,85,90]) for(const floor of [100,130,150]){
    const jobs=qualify(cases,floor,minimum);
    assert.ok(jobs.filter(j=>j.status==='Shortlist').every(j=>
      j.source==='open'&&j.remote===true&&j.base>=floor&&j.score>=minimum));
    assert.equal(jobs.find(j=>j.id==='R03').status,'Pay unknown');
  }
  assert.deepEqual(qualify(cases,100,90).filter(j=>j.status==='Shortlist').map(j=>j.id),['R12']);
  for(const n of [-1,101,NaN,60.5])assert.throws(()=>qualify(cases,100,n),RangeError);
});

test('evaluation uses six separate labels and distinguishes zero predictions',()=>{
  const F=require('./finder');
  const report=F.evaluate();
  assert.equal(report.rows.length,6);
  assert.equal(new Set(report.rows.map(r=>r.text)).size,6);
  assert.ok(report.rows.every(r=>!examples.some(([s])=>s===r.text)));
  assert.deepEqual(report.counts,{tp:2,fp:1,tn:2,fn:1});
  assert.equal(report.precision,2/3);
  assert.equal(report.recall,2/3);
  assert.deepEqual(F.evaluate(70).counts,{tp:1,fp:0,tn:3,fn:2});
  assert.equal(F.evaluate(90).precision,null);
  assert.equal(F.evaluate(90).recall,0);
  assert.throws(()=>F.evaluate(Infinity));
});

test('humans can hold and release, but cannot override missing evidence',()=>{
  const r=session(1),blocked=list.find(j=>j.id==='R03');
  r.save(a,'Hold');
  assert.throws(()=>r.draft(a),/Review/);
  assert.equal(r.left,1);
  r.save(a);
  const first=r.draft(a);
  r.save(a,'Hold');
  assert.throws(()=>r.draft(a),/Review/);
  assert.equal(r.saved()[0].prompt,null);
  r.save(a);
  assert.equal(r.draft(a),first);
  assert.equal(r.left,0);
  r.save(blocked);
  assert.throws(()=>r.draft(blocked),/Review/);
  assert.throws(()=>r.save(a,'Submit'));
});

test('a changed record cannot reuse a draft until eligible again',()=>{
  const F=require('./finder'),r=session(1);
  const moon=qualify(F.fixtures({pay:120}),100).find(j=>j.id==='R03');
  const first=r.draft(moon);
  r.save(moon);
  const original=r.saved()[0];
  const unknown=list.find(j=>j.id==='R03');
  assert.throws(()=>r.draft(unknown));
  assert.equal(original.prompt,first);
  r.save(unknown);
  assert.equal(r.saved()[0].prompt,null);
  assert.equal(original.base,120);
  assert.equal(original.floor,100);
  assert.equal(original.minimum,60);
  assert.equal(r.draft(moon),first);
});

test('simulated budget changes never erase spend or allow duplicates',()=>{
  const s=session(0);
  assert.throws(()=>s.draft(a),/credits/);
  s.setLimit(1);
  s.draft(a);
  assert.throws(()=>s.setLimit(0),RangeError);
  assert.throws(()=>s.setLimit(1.2),RangeError);
  s.setLimit(2);
  s.draft(a);
  assert.equal(s.left,1);
  s.draft(list[1]);
  assert.equal(s.left,0);
  assert.deepEqual(s.prompts(),['R12','R07']);
  assert.equal(s.activity().filter(x=>x.message.includes('used one')).length,2);
});

test('activity is bounded, newest first and isolated from callers',()=>{
  const s=session(1);
  for(let i=0;i<30;i++)s.save(a);
  const copy=s.activity();
  assert.equal(copy.length,24);
  assert.ok(Object.isFrozen(copy[0]));
  assert.equal(copy.shift().number,30);
  assert.equal(s.activity().length,24);
  assert.deepEqual(session().activity(),[]);
});
