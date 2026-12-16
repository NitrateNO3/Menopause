# Content improvement plan

**Status: DRAFT for client approval.** Nothing in this document has been published. No medical content was written or changed. The only published content changes in the branch are structural: episode pages built from the episodes' own YouTube descriptions, related-content links, and one replacement reference URL.

**Rules this plan follows:**
- No fabricated medical information, guest credentials, clinical reviewers, transcripts or publication dates.
- Anything marked **CLIENT** needs a decision. Anything marked **MEDICAL** needs review by a qualified clinician before publishing.

## 1. Podcast episode audit (15 full-length episodes)

Source: the @MenopauseIndia YouTube channel (ID `UCsf60WSQKe0i2wmo5MxC4Lg`). It has 15 long-form videos and 48 Shorts; Shorts were excluded. The data is in `src/content/episodes.js`.

**How the episode data was sourced:**
- Guest credentials are copied as published in each YouTube description. They are stored with `verified: false` until the client confirms them.
- Summaries come from the episode's own "In this episode" paragraph.
- Key questions and chapters come from the description's question list and timestamps. Where none existed, that section is omitted.
- Promotional superlatives from YouTube titles ("India's No. 1…", "celebrity…", "India's First Biohacker") were left out of on-site titles.

| # | Published | Page `/podcast/…` | Guest(s) and credentials as published | Chapters | Key questions | Client check |
|---|---|---|---|---|---|---|
| 1 | 12 Dec 2026 | `supplements-protein-strength-training-after-40` | Tanya Malik Chawla: functional nutritionist and longevity expert | 12 | 12 | Credentials |
| 2 | 5 Dec 2026 | `hair-fall-hair-thinning-after-40` | Dr. Geetika Mittal Gupta: skin and hair expert, founder of ISAAC Luxe | 11 | 11 | Credentials |
| 3 | 29 Nov 2026 | `weight-gain-belly-fat-after-40` | Simran Chopra: founder, Nourish Wisdom | — | 10 | **Spelling: "Simran" here vs "Simrun" in #11.** Credentials |
| 4 | 21 Nov 2026 | `perimenopause-symptoms-after-35` | Dr. Meha Kulkarni: over 15 years of experience in the menopause space | — | 10 | Specialty / qualification |
| 5 | 14 Nov 2026 | `lifestyle-habits-bone-brain-health-menopause` | Dr. Akshat Chaddha: lifestyle medicine expert | 14 | 9 | Credentials |
| 6 | 4 Nov 2026 | `is-hrt-safe-breast-cancer-risk` | Dr. Sudeshna Ray: Associate Director of Gynaecology, Jaslok Hospital, Mumbai | — | 10 | Credentials. **MEDICAL** (HRT topic) |
| 7 | 28 Oct 2026 | `skincare-guide-women-over-40` | Dr. Jaishree Sharad: dermatologist, 25+ years, author of *The Skin Care Answer Book* | — | 7 | Credentials |
| 8 | 18 Oct 2026 | `menopause-sexual-health-intimacy` | Dr. Nikita Dound: sexual medicine practitioner | — | 12 | Credentials |
| 9 | 3 Oct 2026 | `menopause-mental-health-anxiety-mood-swings` | Arooba Kabir: senior psychologist and therapist, founder of Enso Wellness | 12 | 5 | Credentials |
| 10 | 26 Sep 2026 | `menopause-exercise-strength-training` | Shwetambari Shetty: **no credential stated** in the description | 14 | 7 | **Credential needed** (the page currently shows the name only) |
| 11 | 12 Sep 2026 | `menopause-diet-guide` | Simrun Chopra: nutritionist | — | 9 | **Spelling (see #3)** |
| 12 | 12 Jul 2026 | `healthy-ageing-sleep-supplements-strength` | Tanya Malik Chawla: certified functional and clinical nutritionist | 24 | — | Credentials (worded differently from #1) |
| 13 | 27 Jun 2026 | `hrt-breast-cancer-risk-myths-facts` | Dr. Rajeev Agarwal: fertility specialist | 9 | — | Credentials. **MEDICAL** (HRT topic) |
| 14 | 6 Jun 2026 | `menopause-symptoms-indian-women-40` | Dr. Rajeev Agarwal: fertility specialist | 21 | — | Credentials |
| 15 | 4 Apr 2026 | `menopause-in-india-symptoms-stories-denial` | Dr. Ankita Mittal (gynaecologist) and Dr. Archana Narula (gynaecologist) | 20 | — | Credentials |

**Other findings:**
- **Episode numbering.** The client's own episode numbers on YouTube don't follow publish order, so the site doesn't display episode numbers. CLIENT: supply the official numbering if it should be shown.
- **Home button.** It now points to the newest full episode (#1). CLIENT: confirm whether a different "flagship" episode should be featured. It's a one-line change in `Home.jsx`.
- **Slug clash avoided.** Episode #10 uses `menopause-exercise-strength-training` so it doesn't clash with the Learn page `/learn/strength-training-after-40`.

### Episode page structure (built)

Each `/podcast/<slug>` page has:
- Hero with topic, duration and date.
- Embedded video (lite embed: a thumbnail until clicked) and a "Watch on YouTube" link.
- "About this episode".
- Guest cards, with credentials as published.
- "What this episode covers" (key questions).
- Chapter list linking to `youtube.com/watch?v=…&t=Ns`.
- A **transcript section that appears only when a transcript is supplied**.
- An education-only note.
- "Keep exploring" (related blogs, Learn pages and guides).
- Disclaimer and newsletter form.

Schema: `PodcastEpisode`, `VideoObject` with `Clip`s, and `BreadcrumbList`.

### Transcript workflow (CLIENT + MEDICAL)

Transcripts were **not** generated, because auto-captions of medical conversations can mis-hear drug names and doses. Recommended workflow:

1. Export YouTube's auto-captions (YouTube Studio → Subtitles → Download `.srt`), or use the team's transcription tool.
2. An editor cleans the text: speaker labels, removal of filler, correct drug and condition names.
3. The guest, or a clinical reviewer, approves the edited transcript.
4. Add it as `transcript: [{ speaker, text }]` (or as paragraphs) on the episode in `src/content/episodes.js`. The page renders an "Edited transcript" section automatically.

Priority order:
- #6 and #13 (HRT and breast cancer risk): highest search demand and highest risk.
- Then #4 (perimenopause symptoms).
- Then #1–#3 (newest).

## 2. Authors, dates and clinical reviewers

The content model now supports these fields on blogs, Learn pages and episodes:

```js
author: { name, role, url? },              // role = credentials, e.g. "MD, gynaecologist"
reviewedBy: { name, credentials, date },   // "Medically reviewed by …"
datePublished: 'YYYY-MM-DD',
dateModified: 'YYYY-MM-DD',
```

They render in the byline and in the JSON-LD (`author`, `reviewedBy`, `lastReviewed`, `datePublished`, `dateModified`) **only when they are filled in**. Today they are empty for all 12 blogs and 7 Learn pages, so the pages show "By the Menopause India team" and no dates.

CLIENT: supply, for each article:
1. The real first-publication date.
2. The author.
3. Once reviewed, the clinical reviewer's name, credentials and review date.

**Don't** back-fill dates with the deploy date, and don't name a reviewer who hasn't actually reviewed the piece.

## 3. Internal linking (built)

`src/content/related.js` maps each blog to its relevant Learn pages and guides, and each episode to its blogs, Learn pages and guides. Links are made two-way automatically, so every content page shows at least one item of another type. Suggested additions once new content exists:

| Topic cluster | Hub | Spokes |
|---|---|---|
| Perimenopause signs | `/learn/signs-of-perimenopause` | blogs: signs after 40, brain fog, sleep · episodes #4, #14, #15 · Menopause 101 guide |
| Stages | `/learn/perimenopause-menopause-postmenopause` | blog: perimenopause vs menopause · episode #15 |
| Skin & hair | blog: skin changes after 40 | blogs: acne, pigmentation, skincare routine, hair fall, collagen, foods · episodes #2, #7 |
| Strength & nutrition | `/learn/strength-training-after-40` | blog: foods for skin and hair · episodes #1, #3, #5, #10, #11, #12 |
| HRT / treatment | *gap: needs an article* | episodes #6, #13 |

## 4. Content expansion plan (topics only, nothing written)

The gaps are based on the episode topics, which already have expert material, and on the topics the existing content doesn't cover. Each new article needs **MEDICAL** review before publishing (see `review-and-corrections-policy.md`).

| Priority | Proposed article (working title) | Why | Supporting assets |
|---|---|---|---|
| 1 | HRT / MHT in India: benefits, risks and who it's for | High-intent search topic. Two episodes exist, but there's no article | Episodes #6, #13 |
| 2 | Weight gain and belly fat in perimenopause | Episode exists, with high search demand | Episodes #3, #1 |
| 3 | Bone health after menopause: osteoporosis risk for Indian women | Not covered. High relevance | Episode #5 |
| 4 | Vaginal dryness and intimacy after 40 (genitourinary syndrome) | Under-served, stigma-reducing topic | Episode #8 |
| 5 | Anxiety, mood swings and menopause | Episode exists. The Learn page covers sleep and mood only briefly | Episode #9, Learn: sleep & mood |
| 6 | Irregular and heavy periods in perimenopause: when to see a doctor | Common query, and a safety-relevant topic | ACOG reference already used |
| 7 | Early menopause and premature ovarian insufficiency | Not covered. Relevant because the average age at menopause is lower in India | — |
| 8 | Heart health after menopause | Not covered | — |
| 9 | Protein and supplements after 40: what the evidence says | Episode exists | Episodes #1, #12 |
| 10 | Surgical menopause (after hysterectomy or oophorectomy) | Not covered | — |

CLIENT: reconcile this list with the topic list in `MenopauseIndiaAudit.pdf` once it's provided.

## 5. YouTube description and pinned-comment updates (drafts for approval)

These are for the client to paste into YouTube Studio after the production deploy. The `/podcast/<slug>` links only work once the site is live. Nothing has been changed on YouTube.

### Description block: add to the top of each long-form video

```
▶ Full episode notes, chapters and related guides:
https://www.themenopauseindia.com/podcast/<slug>

📘 Free guide: Menopause 101 Starter Guide
https://www.themenopauseindia.com/learn#resources

More about menopause in simple words: https://www.themenopauseindia.com
```

### Pinned comment

```
Thank you for watching 💗 We've put the key questions, chapters and related reading for this episode here:
https://www.themenopauseindia.com/podcast/<slug>
This conversation is for education only. Please speak to your doctor about your own health.
```

For the two HRT episodes (#6, #13), add this line to both the description and the pinned comment:

```
Every woman's situation is different: talk to your gynaecologist before starting or stopping HRT.
```

### Slug for each video

| YouTube ID | `<slug>` |
|---|---|
| ckOklhUZu5U | supplements-protein-strength-training-after-40 |
| yJ294Py-Vbg | hair-fall-hair-thinning-after-40 |
| MQ70qFXAqC4 | weight-gain-belly-fat-after-40 |
| fKG8JAlP9Fs | perimenopause-symptoms-after-35 |
| jBNxz_uGItY | lifestyle-habits-bone-brain-health-menopause |
| yyuuO0p9zec | is-hrt-safe-breast-cancer-risk |
| 6uBiGIBmkW0 | skincare-guide-women-over-40 |
| rk5XQR6yfA0 | menopause-sexual-health-intimacy |
| rg1eN1kHYTc | menopause-mental-health-anxiety-mood-swings |
| 0l94cxdrNzM | menopause-exercise-strength-training |
| JCYCuStE8zU | menopause-diet-guide |
| -HHvc_uE5Jg | healthy-ageing-sleep-supplements-strength |
| l_3Qv8OUNqQ | hrt-breast-cancer-risk-myths-facts |
| k-FTqI7ajms | menopause-symptoms-indian-women-40 |
| GMDrsUxq6gQ | menopause-in-india-symptoms-stories-denial |

**Also suggested:**
- Add the channel's website link (Customization → Basic info → Links) as `https://www.themenopauseindia.com`.
- For episodes that lack chapter timestamps (#3, #4, #6, #7, #8, #11), add them to the descriptions; the site's chapter lists and video `Clip` schema can then be filled in too.
