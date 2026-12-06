# 首发精选 · 经典科技十案

本批整理 Google、Virgin Orbit、Facebook、Solyndra、Rivian、eToys、Amazon、Netflix、Tesla、NVIDIA。一案五问，分别练介入时机、求财、谋事、经营与终局。六案沿用原题，四案使用新编号，原题包、原始题意和用户旧记录保持。

共 50 题。40 道二元题中 37 已决、3 道投资人回款证据未决；另外 10 道择时题只作条件与决策复盘。包含上市和清算、正向和失败结果，未按任何算法的答题成绩筛题。

## 在应用中打开

R10.6.0 介绍页可从“经典科技企业十案”直接进入；固定应用入口为 `index.html?entry=technology`。旧版也可到「库」→「资料与备份」→「题库管理」→「题库版本」，选“首发精选 · 经典科技十案（一案五问）”。题包版本为 `v3.3.0-launch.1`。原有首页与旧专题入口保持，旧题包仍可切回。

按现有奇门或梅花当前起盘，先选问题与方法，整案封存后一起揭晓。题面背景只使用资料切点前的公开事实；答案、结果日期和结果来源放在揭晓部分。公开题包本身包含答案，无法作为防作弊考试；现在起盘的历史练习，也不等于历史时点已真实预测。

## 重要读法

- IPO 开始交易、定价、资金交割、股东出售与回款分别记录。
- Google、Facebook、Solyndra 的指定批次实际回款继续未决，不用公司上市或破产代替证明。
- Rivian 问的是转股与发行价口径的账面比较；eToys 问的是清算生效时的无条件分配。
- Amazon 的盈利按最初业绩公告口径；Netflix 2002 年末订户不使用次年写作时的数值。
- NVIDIA 正式报表盈利与 SFAS 123 模拟结果分别标明。月份级资料只标观察月份，不伪造某日。

逐题目标、期限、口径、来源定位和材料范围在题包 `SOURCE-REVIEW.json` 与 `MATERIALS-REVIEW.json`。原文、图片和 PDF 没有打包再分发。

## 复跑与导出

工作区中运行 `npm run cases:check`；通过后，运行 `npm run cases:export -- /absolute/new-output`。输出必须为新的目录。该导出只包含精选题包、评分代码、许可与核验工具；不是完整应用或线上发布。

导出的资料包可在 Node 22.18 及以上执行 `node --test tests/launch-cases.test.mjs tests/publication.test.mjs tests/launch-cli.test.mjs` 和 `node scripts/publication.mjs`。许可和文件清单随包保留。

题文、独立事实摘要和编排按 CC BY-SA 4.0，署名“云笈万象 / WOX”；评分与核验代码按 AGPL-3.0-only。原始来源保留各自权利。联系 WOX00018@gmail.com。
