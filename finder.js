'use strict';

// A small offline text classifier and an explicit review policy. No network or storage.
const Finder = (() => {
  const examples = [
    ['crm lifecycle routing workflow attribution integration', 1],
    ['marketing analytics automation sql crm reporting', 1],
    ['pipeline validation data routing attribution campaigns', 1],
    ['crm integration workflow marketing data operations', 1],
    ['recruiting events sales travel closing accounts', 0],
    ['facilities office inventory support planning sales', 0],
    ['accounts procurement travel events scheduling recruiting', 0],
    ['office operations facilities planning sales support', 0]
  ];
  const cases = [
    ['R12', 'Copper Atlas', 'CRM Systems Analyst', 136, 'crm routing workflow data validation', 'open', true],
    ['R07', 'Cedar Circuit', 'Attribution Analyst', 125, 'sql analytics reporting campaigns attribution', 'open', true],
    ['R20', 'Glint Works', 'Revenue Operations Lead', 145, 'operations crm reporting sales planning', 'open', true],
    ['R03', 'Moon Relay', 'Integration Engineer', null, 'integration pipeline automation crm data', 'open', true],
    ['R14', 'Sunbeam Labs', 'Lifecycle Strategist', 138, 'marketing workflow lifecycle routing', 'offline', true],
    ['R16', 'Stone Prism', 'Sales Coordinator', 110, 'sales recruiting travel events office', 'open', true],
    ['R18', 'Cloud Arcade', 'Marketing Analyst', 118, 'sql attribution reporting campaigns', 'closed', true],
    ['R19', 'Field Kite', 'CRM Administrator', 98, 'crm integration data operations', 'open', false],
    ['R07', 'Cedar Circuit', 'Attribution Analyst', 125, 'sql analytics reporting campaigns attribution', 'open', true]
  ].map(([id,company,title,base,text,source,remote]) =>
    ({id,company,title,base,text,source,remote}));

  function scout(rows) {
    const unique = new Map();
    for (const row of rows) {
      const old = unique.get(row.id);
      if (!old) unique.set(row.id, row);
      else if (['company','title','base','text','source','remote'].some(k=>old[k]!==row[k])) {
        unique.set(row.id, {...old,source:'conflict'});
      }
    }
    return [...unique.values()];
  }

  function research(job, floor) {
    if (job.source === 'closed') return 'Closed';
    if (job.source !== 'open') return 'Source unknown';
    if (job.remote === false) return 'On site';
    if (job.remote !== true) return 'Location unknown';
    if (!Number.isFinite(job.base)) return 'Pay unknown';
    return job.base < floor ? 'Below floor' : 'Eligible';
  }

  // Multinomial naive Bayes with add-one smoothing and equal class priors.
  // The tiny, balanced training set is intentionally easy to inspect.
  const tokens = text => text.toLowerCase().match(/[a-z]+/g) || [];
  function train(data) {
    const counts = [new Map(), new Map()], totals = [0,0], words = new Set();
    for (const [text,label] of data) {
      for (const token of tokens(text)) {
        words.add(token);
        counts[label].set(token, (counts[label].get(token) || 0) + 1);
        totals[label]++;
      }
    }
    return text => {
      const weights = tokens(text).filter(t=>words.has(t)).map(term=>{
        const likelihood = k => ((counts[k].get(term) || 0)+1)/(totals[k]+words.size);
        return {term, weight: Math.log(likelihood(1)/likelihood(0))};
      });
      const odds = weights.reduce((sum,x)=>sum+x.weight,0);
      // Compress the display scale. This is an affinity index, not a probability.
      const score = Math.round(50 + 50 * Math.tanh(odds/5));
      return {score,weights};
    };
  }
  const classify = train(examples);
  function qualify(rows, floor) {
    if (!Number.isFinite(floor) || floor < 0) throw new RangeError('Invalid floor');
    return scout(rows).map(job => {
      const evidence = research(job,floor);
      const rank = classify(job.text);
      const status = evidence==='Eligible' ? (rank.score >= 60 ? 'Shortlist' : 'Low affinity') : evidence;
      return {...job,...rank,status};
    }).sort((a,b) => Number(b.status==='Shortlist')-Number(a.status==='Shortlist') ||
      b.score-a.score || a.id.localeCompare(b.id));
  }

  // Each draft uses exactly one fictional credit. No external service is called.
  function session(cap=3) {
    if (!Number.isSafeInteger(cap) || cap < 0) throw new RangeError('Invalid budget');
    const drafts = new Map(), archive = new Map();
    return {
      get left(){ return cap-drafts.size; },
      draft(job){
        if (job.status!=='Shortlist') throw new Error('Review eligibility first');
        if (drafts.has(job.id)) return drafts.get(job.id);
        if (drafts.size >= cap) throw new Error('No credits left');
        const top = job.weights.filter(w=>w.weight>0).sort((a,b)=>b.weight-a.weight);
        const terms = [...new Set(top.map(w=>w.term))].slice(0,2);
        const prompt = `For the ${job.title} role, prepare one example involving ${terms.join(' and ')}. What did you own, what did you test, and how did you measure the result?`;
        drafts.set(job.id,prompt);
        return prompt;
      },
      preview(id){return drafts.get(id);},
      save(job){
        const evidence = {id:job.id,company:job.company,title:job.title,base:job.base,
          status:job.status,text:job.text,score:job.score,prompt:drafts.get(job.id) || null};
        archive.set(job.id,Object.freeze(evidence));
      },
      saved(){return [...archive.values()];}
    };
  }
  return {cases,examples,scout,research,train,qualify,session};
})();
if (typeof module !== 'undefined') module.exports = Finder;
