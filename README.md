# AI Opportunity Finder

At the default $100k floor, **Moon Relay** (R03) scores 88 for Integration Engineer. Its missing base salary leaves it at **Pay unknown**. **Cedar Circuit** (R07) scores 82 and makes the shortlist at $125k. **Glint Works** (R20) lists $145k but scores 46, so it shows **Low affinity**.

![AZ · Business Automation Playbooks · AI Opportunity Finder](banner.svg)

**[Download Interactive Demo](https://github.com/Zamora0427/ai-opportunity-finder/raw/refs/heads/main/demo.zip)** · Unzip and open `ai-opportunity-finder.html`. Choose **Quick tour** to jump to each control. The sample runs locally with fictional data.

**[Download the playbook](https://github.com/Zamora0427/ai-opportunity-finder/archive/refs/heads/main.zip)** · Extract the ZIP and open `index.html` in a modern browser. No sign-in, server or API keys.

## Try it in two minutes

1. Select **Moon Relay**. Its score of 88 cannot fill the missing salary. Open **Research** and set its base to **$120k**. The shortlist grows from two roles to three. The score stays at 88.
2. Open **Scout**. Change the second Cedar Circuit record to **Conflicting copy · $95k**. Nine inputs still yield eight roles, but R07 leaves the shortlist. Switch back to the matching copy to restore it.
3. Open **Qualification** and inspect all six examples. Raise **Min score** from 60 to 70. The stock clerk drops out along with a relevant data analyst. Reset to restore the original queue.

![Cedar Circuit qualifies at 82. Moon Relay scores 88 but is missing salary evidence. Change evidence opens the research controls.](review.jpg)

### Decide where to spend one credit

1. Select **Copper Atlas**, choose **Prepare prompt**, then **Save role**. Open **Archive** to inspect the saved evidence and prompt.
2. Select **Cedar Circuit**. The fictional credit is spent. Open **Draft** to inspect usage or increase the limit to two. Choose **Hold** to block a new prompt even with credit available.
3. Change the **Base floor** to **$150k** and enable **Shortlist only**. An empty queue is valid. The archived snapshot still shows the old floor. Reset or reload clears all decisions, activity and simulated spend.

![The default minimum of 60 yields four correct labels, a missed campaign planner and a false positive for a stock clerk.](evaluation.jpg)

### How to read the evaluation

At 60, two of the three predicted matches are relevant (precision) and two of three labeled matches are found (recall). At 70, precision rises to 100% and recall falls to 33%. With no predicted matches, precision is undefined. These six invented cases illustrate the tradeoff. They cannot establish real-world accuracy.

## How it works

```mermaid
flowchart LR
  S[Scout] --> R[Research]
  R --> Q[Qualification]
  Q -->|Eligible| D[Draft prompt]
  Q -->|Review first| H[Human review]
  D --> H
  H --> A[Session archive]
  T[Six labeled examples] --> E[Evaluate score threshold]
  Q --> E
```

Five local steps share a set of [invented records](finder.js). Select a step to inspect it. Activity shows the last 24 events in this tab.

| Step | What to inspect |
| --- | --- |
| Scout | Merge identical IDs. Hold conflicting copies for review. |
| Research | Try different salaries, work locations and source states. An unavailable source remains unknown. |
| Qualification | Require an open role, remote eligibility, the chosen base floor and a minimum affinity score (60 by default). Compare predictions with six independent topic labels. |
| Draft | Generate an interview question from the strongest positive terms. Each unique eligible ID costs one simulated credit. Changing the budget cannot erase spent credits. |
| Archive | Save an evidence snapshot or place a human hold. Releasing a hold still requires every underlying check to pass. |

The browser trains a multinomial naive Bayes classifier on eight short labeled examples. Each bar is a word’s log likelihood ratio with add-one smoothing and equal priors. Positive terms favor the target class. Unseen tokens contribute zero. The index rounds `50 + 50 × tanh(sum / 5)`. It measures text affinity, with no estimate of hiring odds.

## Reusable playbook: verify and qualify opportunities

<details>
<summary>Implementation worksheet, sample prompt and acceptance checks</summary>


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

### Acceptance checklist for a future live implementation

- Each shortlisted opportunity has a first-party URL and check timestamp.
- Missing or conflicting mandatory evidence remains on hold.
- Stale or duplicate entries cannot distort the shortlist.
- Model scores never replace documented eligibility criteria.
- No applications or outbound messages are sent by the example.

</details>

## Verification

Run the [automated tests](finder.test.js) with Node.js 22 or later. No dependency installation is needed.

```sh
node --test
```

The suite checks the guide examples, scenario controls, eligibility, scores, evaluation, credit accounting, human holds and archive snapshots. The prompt uses a fixed template. The demo makes no network requests, calls no AI service, sends no applications or messages and stores nothing after reload. Source states are simulated. It does not check real URLs, posting dates or live vacancies.

## Example scope

Inspired by real-world opportunity research and qualification challenges, including uncertain salary information, duplicate listings and evidence-based review. All records and outcomes are illustrative. No customer data, employer code or production configuration is included.

[Anthony Zamora’s portfolio](https://agency.zamoramarketing.com/marketing-portfolio#work) · [GitHub profile](https://github.com/Zamora0427)

## Check the download

In the full project folder, run `python -m unittest -v test_demo` with Python 3.10 or newer. It compares the single-file demo with the source and checks the tour links. After editing the included files, run `python test_demo.py --build` to refresh the ZIP. No dependencies or network connection are needed.

## Related playbooks

- [Compare two ways to handle incomplete evidence](https://github.com/Zamora0427/ai-sales-intelligence-engine) · AI Sales Intelligence
- [See how a failed check can protect a report](https://github.com/Zamora0427/sql-marketing-attribution) · SQL Marketing Attribution
