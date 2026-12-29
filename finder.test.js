const {test} = require('node:test');
const assert = require('node:assert/strict');
const {cases,examples,scout,research,train,qualify,session} = require('./finder');
const list = qualify(cases,100);
const a = list[0];
test('guide examples agree with the default queue and rendered evidence',()=>{
  const read = name => require('node:fs').readFileSync(require('node:path').join(__dirname,name),'utf8');
  const intro = read('README.md').split(/\r?\n/)[2];
  const fields = {floor:{value:'100'},only:{checked:false}};
  const document = {getElementById:id=>fields[id] ??= {querySelector:()=>({focus(){}})}};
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
