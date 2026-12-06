# Yunji Wanxiang · 云笈万象

[中文](README.md)

**Develop your chart-reading practice through real cases.**

Yunji Wanxiang is a free, public-interest project initiated by WOX for the study and practice of divinatory traditions. Its founding principles are **“不逆天时、不泄天机、不妄断语”**—not to work against Heaven’s timing, disclose its mysteries, or make rash judgments. We seek to preserve cases that can be re-examined, readings that can be reviewed, and differences that can be discussed, while avoiding hindsight-based selection and accounts that report only successful predictions. The project will be maintained and progressively open-sourced, with practitioners from different schools welcome to participate.

Daily exercises develop familiarity with charts and the habits of careful interpretation. Take a case, check the information, apply your own school’s method, and record your judgment, reasoning, and expected timing before reviewing the outcome. Both accurate and mistaken readings have a place in that record.

Research interests include Liu Yao, Meihua Yishu, Qimen Dunjia, Da Liu Ren, Taiyi, Xiao Liu Ren, Bazi, and Zi Wei Dou Shu, with further exploration of Chinese celestial traditions and Western natal and transit astrology. **Each method should first be applied on its own terms, before its reading is compared with other methods and the actual outcome.** Rules, source material, and method support will develop as their reviews are completed.

## This initial release

This repository contains **10 technology-company cases and 50 questions**, together with scoring and verification tools. It does **not include the full application**. Case texts are currently in Chinese; this README provides an English introduction and verification instructions.

Six cases retain their existing questions: Google, Virgin Orbit, Facebook, Solyndra, Rivian, and eToys. Four use new question IDs: Amazon, Netflix, Tesla, and NVIDIA. Each case records an information cutoff, assessment period, sources, and scoring criteria.

| Question type | Treatment |
| --- | --- |
| 37 resolved binary questions | Assessed against each question’s full criteria |
| 3 questions with unresolved investor proceeds | An IPO or bankruptcy is not treated as proof of actual proceeds received |
| 10 entry-timing analysis questions | Used for reviewing conditions and decisions, outside binary accuracy scores |

IPO completion, company fundraising, shareholder proceeds, valuation, and liquidation distributions are assessed separately. Cases retain failure and unresolved outcomes and are not selected for an algorithm’s ease of answering them. See the [release notes](docs/RELEASE_NOTES.md) and [materials review](docs/MATERIALS_REVIEW.md).

## Start with one case

Read the [case-pack guide](bank/practice-delivery-r96/v3.3.0-launch.1/README.md) and [question file](bank/practice-delivery-r96/v3.3.0-launch.1/cards.json). Use the stated information cutoff, record a reading and its reasoning and timing, then compare it with the outcome and sources. The public pack includes answers; exercises involving prior knowledge or early access to outcomes should be recorded as study or review.

The pack can be imported or integrated into versions of the Yunji application that support its format. These commands verify data and scoring tools; they do not start a website or automatically produce readings. The full application and further collections will be released progressively. See the [roadmap](docs/ROADMAP.md).

## Verify locally

With Node.js 22.18 or later, run these commands in a clone or extracted source directory:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run check
```

There are currently no third-party npm runtime dependencies. In a Git checkout, run `npm run check:git` after staging and `npm run check:release` after committing, before pushing. The latter compares working files, the index, and the actual HEAD commit. An extracted source ZIP has no Git history and uses the ordinary checks above.

CI is configured for Linux / Windows and Node 22 / 24; actual results belong to the repository’s Actions records. Repository attributes preserve file bytes and line endings used by SHA-256 verification.

## Join the study

We welcome practitioners to try the application and point out where charts, operations, or record-keeping fall short. Contributions to this repository can start with one question, one source, or one ambiguity in its criteria. Original case records, studies of classical texts, and practical reading experience are equally welcome.

Together, we hope to examine a shared question: **when methods agree, what makes that agreement meaningful; when they differ, how should we judge between them?** Through individual cases and careful corrections, we hope to build a shared collection that remains useful and open to re-examination.

[Contributing](CONTRIBUTING.md) · [Contribution permission template](docs/CONTRIBUTION_PERMISSION.md) · [Private reports](SECURITY.md)

Historical exercises support study and review; they do not, by themselves, establish predictive validity. Algorithm comparisons should fix the questions, information cutoffs, and scoring rules, retaining abstentions, unresolved outcomes, and failures.

## Licensing and contact

WOX-owned program code is provided under **AGPL-3.0-only**. Original question texts, independently written factual summaries, and project-authored documentation use **CC BY-SA 4.0**, attributed to “Yunji Wanxiang / WOX.” Facts themselves are not owned by the project. Third-party materials retain their respective rights; original articles, images, PDFs, and complete contest papers are not included.

[License scope](docs/LICENSE_SCOPE.md) · [Code license](LICENSE) · [Content license](LICENSES/CC-BY-SA-4.0.txt)

© 2026 WOX · Enquiries, corrections, and contributions: [WOX00018@gmail.com](mailto:WOX00018@gmail.com)
