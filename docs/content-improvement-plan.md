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

The client audit (page 2) notes that **7 of the 12 blogs cover skin, hair or related nutrition**. It asks for wider coverage of **Indian diets, weight changes, strength training, mood, smoking, hormone therapy and intimate health**, drawing on the interviews. It also asks to **update an existing article when it already answers the question**, rather than publishing a near-duplicate.

**The model to follow:** both skin and hair guides credit Dr. Jaishree Sharad's interview. The *Hair Care Pyramid* is "adapted from Dr. Jaishree Sharad's conversation". The site now shows that credit and links the guides to her episode page. New articles should follow the same pattern: cite the episode, credit the guest, link the video, and set `basedOn: '<episode-slug>'` on the blog entry. That adds the line "Draws on our podcast conversation with …" and a "Watch the episode" link under the byline.

Each new or expanded article needs **MEDICAL** review before publishing (see `review-and-corrections-policy.md`).

| Audit topic | Action | Interview(s) to draw on | Existing content to update or link |
|---|---|---|---|
| Indian diets | **New blog:** eating well through perimenopause: an Indian plate (protein, calcium, iron) | Simrun Chopra, *menopause-diet-guide* (#11); Tanya Malik Chawla (#1, #12) | Extend *foods-for-healthy-skin-hair-after-40* beyond skin and hair, or link it as a companion piece |
| Weight changes | **New blog:** weight gain and belly fat after 40: what changes and what helps | Simran Chopra, *weight-gain-belly-fat-after-40* (#3) | Link from *strength-training-after-40* (Learn) |
| Strength training | **Update the existing** Learn page *strength-training-after-40* with the episode's key points, guest credit and video link (no new page) | Shwetambari Shetty (#10, credential needed); Tanya Malik Chawla (#1) | Already exists: update it rather than duplicate |
| Mood | **Update the existing** Learn page *sleep-mood-and-menopause*, and add a detailed blog on anxiety and mood swings | Arooba Kabir, *menopause-mental-health-anxiety-mood-swings* (#9) | *menopause-brain-fog-after-40*, *menopause-sleep-problems-after-40* |
| Smoking | **New short Learn answer:** smoking, menopause timing, bones and skin | Hair Care Pyramid level 03 "Avoid smoking" (Dr. Jaishree Sharad, #7); Dr. Akshat Chaddha (#5), if covered in the conversation (check the recording) | Link from the skin and hair blogs |
| Hormone therapy | **New blog:** HRT/MHT in India: benefits, risks and who it's for (highest priority) | Dr. Sudeshna Ray (#6); Dr. Rajeev Agarwal (#13) | *hot-flushes-practical-tips*, *preparing-for-your-doctor-visit* |
| Intimate health | **New blog:** vaginal dryness, libido and intimacy after 40 | Dr. Nikita Dound, *menopause-sexual-health-intimacy* (#8) | *preparing-for-your-doctor-visit* |

Further topics, not named in the audit but supported by the interviews or common searches:
- Bone health and osteoporosis (Dr. Akshat Chaddha, #5).
- Irregular or heavy periods in perimenopause.
- Early menopause and premature ovarian insufficiency.
- Heart health after menopause.
- Surgical menopause.

### Learn → detailed blogs (built)

The audit asks for the short Learn answers to link to the detailed blogs on signs, stages and sleep. Each of these Learn pages now ends with a "Want the detailed version?" link to its blog, in addition to the "Keep exploring" cards:

| Learn page | Detailed blog |
|---|---|
| `/learn/signs-of-perimenopause` | `/blogs/signs-of-perimenopause-after-40` |
| `/learn/perimenopause-menopause-postmenopause` | `/blogs/perimenopause-vs-menopause` |
| `/learn/sleep-mood-and-menopause` | `/blogs/menopause-sleep-problems-after-40` |

### Shared tracker (built)

`npm run trackers` regenerates two CSV files from the site's own content. Import them into Google Sheets to share with the team:
- `docs/trackers/episode-content-tracker.csv`: each of the 15 episodes, with:
  - its website page, related blogs, Learn pages and guides;
  - guides based on the episode;
  - YouTube description and pinned-comment link status;
  - transcript status;
  - Search Console columns (indexed, Google-selected canonical, clicks, impressions, top queries, last checked).
- `docs/trackers/page-search-tracker.csv`: all 40 URLs with the same Search Console columns.

The Search Console columns are blank: they need **CLIENT** access to Search Console to fill in.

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
