# AI Opportunity Finder

At the default $100k floor, **Moon Relay** (R03) scores 88 for Integration Engineer. Its missing base salary leaves it at **Pay unknown**. **Cedar Circuit** (R07) scores 82 and makes the shortlist at $125k. **Glint Works** (R20) lists $145k but scores 46, so it shows **Low affinity**.

**[Download the playbook](https://github.com/Zamora0427/ai-opportunity-finder/archive/refs/heads/main.zip)** · Extract the ZIP and open `index.html` in a modern browser. No sign-in, server or API keys.

![A shortlist of fictional opportunities and an explanation of how the local classifier scores the selected role](preview.jpg)

## Reusable playbook: verify and qualify opportunities

The runnable example reviews fictional jobs. The worksheet also describes how to adapt the rules to business inquiries. That adaptation would need its own data, eligibility checks and tests.

**Use this when:** A team wastes time on stale or duplicated job postings, unverified freelance requests, or high-scoring opportunities that fail mandatory criteria.

**Starting point:** [finder.js](finder.js) demonstrates source consolidation, qualification, scoring and human review. [finder.test.js](finder.test.js) supplies test cases. Its local classifier is a teaching model, not a validated hiring or sales predictor.

### Implementation worksheet

| Decision | Example starting point |
| --- | --- |
| Opportunity type | Employment, contract, or inbound business inquiry |
| Verified source | Employer career site, official ATS, or authorized first-party business listing |
| Freshness | Published and confirmed-open timestamps; deduplicated requisition ID |
| Eligibility | Location, availability, salary/rate, duration, requirements and client fit |
| Review | Unknown or conflicting information → hold; human approval before contact |
| Evidence | Official URL, date checked, facts, unknowns, reasons, review status |

### Implementation workflow

1. Define separate employment and contract filters. Record evidence requirements and disqualifiers before choosing a scoring method.
2. Ingest only permitted sources; confirm each opportunity on the first-party site or authorized system. Canonicalize IDs, deduplicate and keep the check date.
3. Apply mandatory eligibility rules before ranking. Document unknowns and avoid unvalidated score claims. Include a review queue.
4. Produce a shortlist with evidence and draft preparation questions. Keep applications, outreach and client communication behind separate human review.
5. Validate against a manually labeled sample and measure source freshness, duplicates, false positives and missing information. Establish a refresh and archival policy.

### Sample implementation prompt

Copy the prompt into your preferred coding assistant with the downloaded example. This text is not an API-connected feature.

```text
Help me build an opportunity qualification workflow for [job search,
freelance work or business opportunities]. I want fewer stale,
duplicate and poorly matched listings, not automatic submissions.

Use finder.js and finder.test.js as the offline reference.
Start in planning mode. Define the first-party sources, permitted
access methods, freshness window, exact eligibility rules,
compensation thresholds and missing-data policy for each opportunity
type. Confirm live source status from primary evidence where authorized.

Build a normalized record and deduplication strategy, evidence-backed
eligibility checks, explainable ranking, a review queue and a
shortlist dashboard. Keep confirmed facts, inferences and unknowns
separate. A high score cannot override a failed or unknown mandatory
criterion. Use synthetic data to test closed, duplicate, conflicting,
unknown-pay and unreachable-source scenarios.

Show how to validate against manually reviewed examples, track
accuracy and source health, and revise the rules. Create reusable
draft questions for shortlisted opportunities; require explicit
human approval of documents and answers before submissions or contact.
Do not scrape restricted sources, send outreach, apply for jobs or
make paid calls without separate authorization.
```

### Acceptance checklist

- Each shortlisted opportunity has a first-party URL and check timestamp.
- Missing or conflicting mandatory evidence remains on hold.
- Stale or duplicate entries cannot distort the shortlist.
- Model scores never replace documented eligibility criteria.
- No applications or outbound messages are sent by the example.

## Try the decision process

1. Open **Copper Atlas**, prepare an interview prompt and save the role. The archive holds a copy in memory.
2. Open **Cedar Circuit**. The single fictional draft credit is spent. Reviewing another role still works.
3. Turn on **Shortlist only** and raise the floor to $150k. The empty state is a valid outcome. Reset starts a new session.

```mermaid
flowchart LR
  S[Scout] --> R[Research]
  R --> Q[Qualification]
  Q -->|Eligible| D[Draft prompt]
  Q -->|Review first| H[Human review]
  D --> H
  H --> A[Session archive]
```

## What actually runs

Five local functions share one set of [invented records](finder.js). This standalone example has no connection to a live job search.

| Step | Decision |
| --- | --- |
| Scout | Merge repeated IDs. Flag conflicting copies. |
| Research | Inspect fixture values for source status, remote eligibility and base pay. An offline source stays unknown. |
| Qualification | Train a multinomial naive Bayes classifier on eight short labeled examples. Rank by affinity, but require open status, confirmed remote work, the selected base floor and a score of at least 60. |
| Draft | Use positive terms in a fixed question template. Each unique eligible prompt consumes one simulated credit. |
| Archive | Record the reviewed evidence locally until reset or reload. |

### Reading the explanation

Each bar is a token’s log likelihood ratio with add-one smoothing and equal class priors. Positive terms favor the target class. Unseen tokens contribute zero. The index rounds `50 + 50 × tanh(sum / 5)`. It is a teaching scale with a tiny constructed dataset. It has no validated predictive accuracy.

## Verification

Run the [automated tests](finder.test.js) with Node.js 22 or later. No dependency installation is needed.

```sh
node --test
```

The suite checks duplicates, disagreements, unavailable sources, pay thresholds, model behavior, blocked requests, credit limits and archive isolation. The model trains in the browser. The prompt is deterministic. No AI service, paid calls, live listings, applications or messages are involved.

## Example scope

Inspired by real-world opportunity research and qualification challenges, including uncertain salary information, duplicate listings and evidence-based review. All records and outcomes are illustrative. No customer data, employer code or production configuration is included.

[Anthony Zamora’s portfolio](https://agency.zamoramarketing.com/marketing-portfolio#work) · [GitHub profile](https://github.com/Zamora0427)
