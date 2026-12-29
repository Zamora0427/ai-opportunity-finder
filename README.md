# AI Opportunity Finder

An integration role scores 88, above an analyst role at 82. The analyst still makes the shortlist first. Inspect **Glint Works** to see how missing salary evidence overrides a model score.

**[Download the project](https://github.com/Zamora0427/ai-opportunity-finder/archive/refs/heads/main.zip)** · Extract the ZIP and open `index.html` in a modern browser. No sign-in, server or API keys.

![A shortlist of fictional opportunities and an explanation of how the local classifier scores the selected role](preview.jpg)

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

Five local functions share one set of [invented records](finder.js). This standalone teaching project has no connection to a live job search.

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

Run [eight tests](finder.test.js) with Node.js 22 or later. No dependency installation is needed.

```sh
node --test
```

The suite checks duplicates, disagreements, unavailable sources, pay thresholds, model behavior, blocked requests, credit limits and archive isolation. The model trains in the browser. The prompt is deterministic. No AI service, paid calls, live listings, applications or messages are involved.

## Project notes

Inspired by real-world opportunity research and qualification challenges, including uncertain salary information, duplicate listings and evidence-based review. All records and outcomes are illustrative. No customer data, employer code or production configuration is included.

[Anthony Zamora’s portfolio](https://agency.zamoramarketing.com/marketing-portfolio#work) · [GitHub profile](https://github.com/Zamora0427)
