# 云笈万象

**把看盘功夫，练在实案上。**

云笈万象是 WOX 发起的公益术数研习项目。立心之初，在“不逆天时、不泄天机、不妄断语”。各依原法，先留原断，再对照应验；保存相合，也辨析分歧。欢迎同道试练一案、校一条出处，共同积累可以复按的公共案例库。

[先看完整示范](docs/WORKED_EXAMPLE.md) · [使用说明](docs/USAGE.md) · [参与共建](CONTRIBUTING.md) · [English](README.en.md)

**正式官网体验**：[https://yunji.one](https://yunji.one)（无需安装即可在线体验；注：正式官网额外集成了 WOX Personal AI 非开源专有语音组件与托管云服务，本仓库提供纯本地可运行的公益开源源码 `R10.6.0`，不同版本与交付范围见 [体验与源码](docs/RELEASE_EDITIONS.md)）。

<p><img src="intro/assets/practice-1.png" width="245" alt="古例练习：先核对题意与原盘"> <img src="intro/assets/practice-2.png" width="245" alt="填写判断与依据，等待封存"> <img src="intro/assets/practice-3.png" width="245" alt="封存后对照原断和书中反馈"></p>

真实应用截图，使用公开古例与教学填写，不是真人预测成绩。原创科技题另见完整示范：Google IPO 与投资人回款为何必须分别验断。

## 从一案开始

有基础的同道可直接练熟悉的原法。读题、核对资料与盘面、写下判断和依据，再封存揭晓；熟悉结局的题标为复盘。主法与参法先分别留断，保留分歧、弃权和未决，不用事后改写原断来凑应验。

到「验」回看原盘和原断；到「库」选择专题、古例与共修。每周同题共修沿用现有案笺交换：各自封存，再选择愿意公开的内容与同道对读。没有实时聊天室，也不需要注册账号。

## 三种参与方式

- **试练一案**：告诉我们哪里顺手、哪里卡住；保留失验与不理解的地方。
- **校一条出处**：题号、版本/链接和建议修改即可，用 [轻量校勘表单](https://github.com/wox0008/yunji-wanxiang/issues/new?template=source-correction.yml)。
- **补一处实现**：可复现的缺陷、计算口径或英文术语。[从小贡献开始](docs/FIRST_CONTRIBUTIONS.md)

欢迎用代称参与，不必提供私人案卷。[贡献指南](CONTRIBUTING.md) · [两周自愿试练](docs/PRACTITIONER_TRIAL.md) · [联系 WOX](mailto:WOX00018@gmail.com)。如果愿意持续关注，可在 GitHub 收藏本项目；是否收藏不影响参与。

## 本地运行与开发

下载可运行应用源码，在目录中执行：

```sh
npm run dev
```

需要 Node.js 22.18+，无需安装第三方 npm 运行依赖。打开终端显示的网址；端口被占用可用 `npm run dev -- --port 4174`，按 Control-C 停止。精选案例资料包不是完整应用，见 [发行对象](docs/RELEASE_EDITIONS.md)。

运行后：`/intro/index.html` 为中文介绍，`/intro/en.html` 为英文介绍；`/index.html?entry=classical` 直达古例，`/index.html?entry=technology` 直达首发科技十案，`/index.html?entry=weekly` 进入共修。应用和大部分题文当前主要为中文。

```sh
npm test
npm run test:intro
npm run cases:check
```

## 资料与归属

首发科技十案共 50 题：37 道已决二元题、3 道指定投资批次回款证据未决、10 道介入时机分析题。其他题材与可用方法以对应发行版的清单为准。历史研习成绩不等于前瞻预测效度；源码版包含可读答案，不作防作弊考试。[案例范围](docs/APP_RELEASE_SCOPE.md)

记录保存在当前浏览器。换地址、换设备或清理前，先导出密码加密备份并核对恢复结果；浏览器内记录仍为明文，普通案笺和打印也不是加密备份。[隐私说明](docs/PRIVACY.md)

WOX 自有代码采用 AGPL-3.0-only；获准开放的自编题文与自有文档采用 CC BY-SA 4.0。古籍、赛事原卷、外部引擎各自保留归属；独立事实摘要不把原材料改称 WOX 原创。[许可范围](docs/LICENSE_SCOPE.md) · [第三方归属](THIRD_PARTY_NOTICES.md) · [安全反馈](SECURITY.md) · [维护安排](GOVERNANCE.md)
