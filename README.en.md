# Yunji Wanxiang · 云笈万象

**Record a reading. Return to the evidence.**

A free, open-source case-practice workspace and reading journal for Chinese divination and astrology, initiated by WOX. Work within your own tradition, preserve independent readings, then compare them with documented outcomes. Agreements, disagreements, misses and unresolved cases all belong in the record.

[A complete worked example](docs/WORKED_EXAMPLE.en.md) · [Guide](docs/USAGE.en.md) · [Contribute](CONTRIBUTING.md) · [中文](README.md)

**Official online site**: [https://yunji.one](https://yunji.one) (hosted edition featuring additional proprietary WOX Personal AI voice and cloud services; this repository contains the standalone local open-source `R10.6.0` edition under AGPL-3.0-only / CC BY-SA 4.0 — see [edition and hosting details](docs/RELEASE_EDITIONS.md)). The app and most cases remain Chinese; the guide and worked example are available in English.

<p><img src="intro/assets/practice-1.png" width="245" alt="A documented classical case and its chart"> <img src="intro/assets/practice-2.png" width="245" alt="A judgment and reasoning recorded before sealing"> <img src="intro/assets/practice-3.png" width="245" alt="The sealed reading compared with documented feedback"></p>

Actual interface screens using a public classical case and illustrative, outcome-aware entries. They are not participant results or evidence of predictive accuracy. The separate original technology-case example explains why an IPO and investor repayment need different questions.

## Start with a familiar method

Read a case, check its inputs and chart conventions, record your judgment and reasoning, seal it, then compare the result. If you know the outcome, mark the attempt as review. Keep primary and secondary readings separate before comparing methods. Missing data, abstentions and unresolved outcomes stay visible.

The casebook preserves original readings and follow-ups. Weekly study uses selected case-note files: record independently before exchanging notes. No account or live discussion service is required.

## Help in a small, concrete way

- Try one case and report one useful moment or obstacle.
- Correct one source: send the case ID, edition/link and proposed change through the [source-correction template](https://github.com/wox0008/yunji-wanxiang/issues/new?template=source-correction.yml).
- Improve one reproducible issue, calculation convention or English term. [Small contribution tasks](docs/FIRST_CONTRIBUTIONS.md)

Aliases are welcome. Do not attach private casebooks to public reports. [Contributing](CONTRIBUTING.md) · [Contact WOX](mailto:WOX00018@gmail.com). You can star the repository to follow its development; participation never requires a star or endorsement.

## Run locally

From the runnable application source, with Node.js 22.18 or later:

```sh
npm run dev
```

No third-party npm runtime packages are required. Open the local URL printed by the command; stop with Control-C. For another port use `npm run dev -- --port 4174`. The curated case-data download is a separate artifact and does not start an application. [Release editions](docs/RELEASE_EDITIONS.md)

The English introduction is at `/intro/en.html`. Fixed app links are `/index.html?entry=classical`, `/index.html?entry=technology` and `/index.html?entry=weekly`. They open the matching existing topic without replacing saved readings.

```sh
npm test
npm run test:intro
npm run cases:check
```

## Scope, records and attribution

The curated technology pack contains ten cases and fifty questions: 37 resolved binary questions, three unresolved investor-cash-return questions and ten timing/decision-review questions. Other included cases and available methods depend on the exact edition. Historical practice does not establish prospective predictive validity; answer files in the source are readable.

Records stay in the current browser. Export an encrypted backup before moving devices, changing the site address or clearing browser data. Local browser records, ordinary case notes and printouts are not encrypted backups. [Privacy](docs/PRIVACY.md)

WOX code uses AGPL-3.0-only; cleared original question text and documentation use CC BY-SA 4.0. Third-party engines, classical transcriptions and contest materials keep their own attribution and licensing. [License scope](docs/LICENSE_SCOPE.md) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Security](SECURITY.md) · [Governance](GOVERNANCE.md)
