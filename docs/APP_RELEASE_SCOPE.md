# 可运行应用候选：题卷、来源与许可

R10.6.0 开源应用版。程序支持本机排盘、八步练习、原断封存、跨方法对照、卦例回看、资料备份与共修。本版不连接 WorkBuddy 答案、数据库或访问统计；主动打开原站、邮件或使用浏览器语音可能连接对应服务。内置题包的答案在本机文件中可读，封存后揭晓是自学习惯，不能用于防作弊考试。

| 题卷 | 范围和核对口径 |
| --- | --- |
| 科技投资 | 已核定的经典十案 50 题。未决回款与择时分析维持独立口径，详见 [十案说明](LAUNCH_CASES.md)。 |
| 人物事件 | 肯尼迪 1 案 15 卡。出生时刻来自[美国国家公园管理局记录的约 15 时](https://www.nps.gov/articles/000/kennedy-mantle-clock.htm)，以既有固定输入练读盘，接近时辰边界，不能据此认定唯一时辰；结局核[美国国家档案馆 1960 年选举结果](https://www.archives.gov/electoral-college/1960)。不分发出生资料库条目或媒体摘录。 |
| 求财谋事 | 三道新设问。科远智慧只核[指定本金实收](https://static.cninfo.com.cn/finalpage/2025-07-22/1224237020.PDF)，不计利息和另案；Facebook 只按[纳斯达克首笔集合成交记录](https://listingcenter.nasdaq.com/assets/rulebook/nasdaq/filings/SR-NASDAQ-2012-090_Notice.pdf)比较题设价格，不推定配售或收益；气温题借用[公开预测市场题材](https://polymarket.com/event/will-2024-be-the-hottest-year-on-record)，以 [NASA 年度分析](https://www.nasa.gov/news-release/temperatures-rising-nasa-confirms-2024-warmest-year-on-record/)独立判断事件，不复制合约条款、价格或官方结算标签。 |
| 时事待验 | 黄仁勋、马斯克、特朗普 3 案 10 问。保留各题资料切点和结局条件。企业与政策背景核对 [NVIDIA 董事会](https://nvidianews.nvidia.com/news/statement-from-nvidia-board-of-directors)、[Tesla 公告](https://ir.tesla.com/press-release/tesla-third-quarter-2026-production-deliveries-and-deployments)、[USTR](https://www.ustr.gov/about/policy-offices/press-office/press-releases/2026/september/ambassador-greer-issues-statement-announcement-recommendations-us-china-board-trade)与 [SEC 披露](https://www.sec.gov/Archives/edgar/data/1849635/000143774926035284/djt20261105_425.htm)。仅收录原创新问和独立摘要，未加入后续事实作为旧题背景。 |
| 六爻古例 | 《增删卜易》3 案 3 题。云笈根据[卷四固定版本](https://zh.wikisource.org/w/index.php?title=增刪卜易&oldid=2572918)整理盘例、设问并用自己的文字概括书中反馈；所记并非新增的现代观测样本。 |
| 历届赛事 | [主办方原卷](https://hkjfma.org/?p=10091)及[官方答案公告](https://hkjfma.org/?p=10105)由原站提供。包内只有届次、命题人、题号和本机答卷程序，没有原题正文、选项正文、命例出生资料、答案键或答案图。新答卷按原卷看盘，封存后自行对照。旧答卷的本人原断继续可读。 |

## 古籍与程序

WOX 自有程序按 AGPL-3.0-only；已核定原创题文、独立整理和发行文档按 CC BY-SA 4.0。第三方引擎使用各自许可证，版本与版权通知见 [第三方许可](../THIRD_PARTY_NOTICES.md)。使用应用或反馈不转移使用者的资料权利。

《周易》原典与《奇门宝鉴御定》《遁甲演义》古籍文本保留其原归属。现代维基文库转录按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供；逐页《周易》链接见 `core/zhouyi-texts.mjs`。奇门转录与条件提要放在 `core/qimen-classical-excerpts.mjs`，程序逻辑另列。维基文库贡献者可从[《奇门宝鉴御定》固定修订](https://zh.wikisource.org/w/index.php?title=奇门宝鉴御定&oldid=2353651)和[《遁甲演义》固定修订](https://zh.wikisource.org/w/index.php?title=遁甲演義&oldid=2082234)的历史页追溯。整理包括繁体显示、去空格、按干组合拆条，以及把多处条件写成提要；81 组干应逐一核了组别，其中一组仍标为转录疑字。未作影印校勘，条件提要不等于古籍逐字原文。

完整工作库中的旧题卷和同一题包的历史副本留在维护端。核定选例沿用原题编号时，另用发行版本标明来源处理。新设问另用新编号；缺少原题包的未封存草稿不会冒充已恢复的同一题。授权未核定的原件、现代引文、完整出生资料条目、内部测试和工作台产物不进入公开清单。
