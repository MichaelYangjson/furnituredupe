# Dupe.com 竞品交互审计

**验证日期 2026-11-22 · 市场 美国 · 设备 桌面 Chromium 与 390×844 触控视口**

Dupe 把链接、照片、文字放进同一个购物入口，并串接公开商品页、编辑专题和折扣频道。公开商品页已经能验证原款与候选的价格展示。三条搜索入口均有实际操作记录，动态结果、排序执行和购买归因按各自观察边界记录。[Dupe 首页](https://dupe.com/) · [逐项功能矩阵](./competitor-feature-matrix.csv)

## 证据规则

- `VERIFIED` 指这一行写明的行为在公开页面亲眼观察到。看到按钮仅验证入口或控件存在。
- `UNVERIFIED` 指功能未跑通、只能从官方资料看到，或需要登录、安装应用和访问权限。该状态也适用于已尝试但结果不可重复的交互。
- 结果条数、价格、价格差与商家是审计时的会话快照。活动会话可能过期。矩阵优先保留公开可重进的证据 URL。官方 App 演示只用于证明其有相应文案。

## 首页入口和导航

| 区域         | 观察                                                                                                                                                | 矩阵                    |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 标题栏和抽屉 | Logo、Menu、Obsessions、Steals、App、Sign up。抽屉可回 Search，有 Library 和保存搜索的引导。                                                        | F10、F23、F25、F27      |
| 搜索区       | Furniture 默认为品类。下拉有 Furniture、Fashion、Fragrance。统一输入框、发送按钮、图片上传及 Country 子菜单。Also search Dupe’s partners 默认勾选。 | F01–F09                 |
| 发现内容     | 首页 Obsessions 轮播有专题名、商品预览、起价和件数。下方有 Great finds from Dupe shoppers、Ways to Dupe 和 ChatGPT 入口。                           | F11–F12                 |
| 页脚         | Company、Partnerships、Apps & Tools 与 $DUPE 分组。可进入 Shop、Reports、FAQ、Contact、品牌合作和创作者入口。                                       | F12、F19、F28、F31、F33 |

证据为 [首页](https://dupe.com/)、[家具目录](https://dupe.com/shop/furniture)、[品牌合作页](https://dupe.com/partners)。

## 三条搜索入口实测

| 流程 | 输入和操作                                                                                                         | 观察与判定                                                                                                                                                             |
| ---- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 图片 | 点 Upload photos & more，使用浏览器文件选择器，上传自制茶几示意图，再用合成 PNG 复测并发送。                       | 可看到 Uploaded image 预览和移除控件。未取得可以核验的候选结果。上传交互 `VERIFIED`，完整匹配 `UNVERIFIED`。F03–F04。                                                  |
| URL  | 首页粘贴 West Elm Volume 36″ 茶几链接并提交。另测试网址前缀，等待结果就绪后关闭合作商家开关并点 See Your Results。 | 一次会话显示原款 West Elm、$699、Shop Now。点击结果的复测进入会话后出现「Log in to see your results」。参考款识别 `VERIFIED`，该输入的候选回传 `UNVERIFIED`。F05–F06。 |
| 文字 | 输入 `Round oak drum coffee table under $300`，保留合作商家开关并提交，另观察站内对话路由。                        | 看到目标为 Birch Lane 的关键词跳转。另一轮遇登录后查看结果的提示。无法检验站内预算解释或候选价格过滤，完整搜索 `UNVERIFIED`。F07–F08。                                 |

URL 附加样本涵盖 IKEA 与 Amazon。两者可进入识别或等待页面，未确认原图、价格或候选成功返回。公开的产品说明覆盖商品 URL、图和文字，逐站支持和社交帖子 URL 另待实测。[Dupe FAQ](https://dupe.com/faq) · [可复试的 West Elm 前缀入口](https://dupe.com/https://www.westelm.com/products/volume-round-storage-coffee-table-h8796/) · [官方输入说明](https://dupe.com/llms.txt)

## 公开商品结果区

独立进入 [Birch Lane Bierman Drum End Table](https://dupe.com/product/NugIsYoxCe/save-on-bierman-drum-end-table)。这个公开样本用于研究结果结构，和三条新搜索的验收分开计算。

| 观察项     | 公开样本中的表现                                                                                                                                                   | 证据范围                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| 原款       | Birch Lane Bierman Drum End Table，$699，Shop Now。                                                                                                                | 原款标题、商家、价格和 CTA 实测。                                                                |
| 候选与价格 | 聊天摘要称有 32 件相似品，约 $60 起，最多低 91%。一张 LAKECITY ARTS 边几卡显示 $593、15% less。                                                                    | 仅核实页面显示。没有核价、库存或人工相似度认证。                                                 |
| 商家和跳转 | 原款链接使用 `/redirect?link=` 指向 Birch Lane 商品。候选使用 `/redirect/` 加标识，部分地址附加 shopKey。首页合作搜索另观察到 Joss & Main 和 Birch Lane 目的地址。 | 识别了链接方式，未核验结账归因。                                                                 |
| 排序       | 官方 App 演示出现 Top matches 与 Lowest price first。                                                                                                              | 当前公开商品结果中未完成排序切换或观察顺序变化，F15 为 `UNVERIFIED`。                            |
| 筛选       | 对话框可继续输入，摘要引导按 style、size、materials、budget 提要求。                                                                                               | 预算结果、筛选是否严格以及状态是否持久均待验证。首页品类／国家与 Steals 的筛选控件另有独立证据。 |

条款说明跨商品价差使用两个最近记录的价格，商家结账页价格为准。Steals 采用另一种展示形式，Eleanos Gallery 一张卡实测显示 $219、$120 和 save $99。Dupe 宣称基于价格下跌，审计未核验其历史数据。[Dupe 条款](https://dupe.com/legal/terms) · [排序演示](https://dupe.com/app) · [Steals 商家样本](https://dupe.com/steals/eleanosgallery.com)

## 公开功能与登录边界

- **精选与分类**。实测打开 Homary 客餐厅专题，从 Furniture 进入 Coffee Tables 并点 Load more。分类卡有标题、标价和商家域名，商品页有参考卡和 FAQ。[Obsessions](https://dupe.com/obsessions) · [茶几分类](https://dupe.com/shop/furniture/coffee-tables)
- **折扣**。实测在 Steals 搜 Wayfair 并打开单商家折扣页。页面还提供市场和分类控件。折扣对比和家具平替在运营上应使用各自的基准价。[Steals](https://dupe.com/steals)
- **登录和收藏**。点击 Sign up 或 Research In Detail 后看到 Google、Apple 和手机号等选项。未提交身份信息。Library 入口可见，收藏写入、同步与取消收藏为 `UNVERIFIED`。[官方账户说明](https://dupe.com/llms.txt)
- **分享**。公开商品 URL 可直接访问。生成会话分享链接、隐私范围、报告分享和账户内收藏分享未验证。[公开商品 URL](https://dupe.com/product/NugIsYoxCe/save-on-bierman-drum-end-table) · [Dupe 条款](https://dupe.com/legal/terms)
- **移动端**。390×844 触控视口实测首页输入区与导航抽屉。iOS、Chrome 扩展和 ChatGPT 分发入口公开，原生相机、插件内报价和应用内分享未操作。[应用入口](https://dupe.com/app)
- **研究与变现**。公开 Cloud Couch 指南讨论座深、填充和配送，官方称用 AI 收集候选后人工审核。品牌合作页披露联盟审批及 Feed 接入。具体检索供应商、内部排序权重、图片授权合同和每次点击的归因无法从公开界面确认。[研究团队](https://dupe.com/deepresearch/team) · [Cloud Couch 报告](https://dupe.com/reports/the-best-cloud-couch-dupes) · [品牌合作页](https://dupe.com/partners)

## P01 产出索引

| 任务             | 证据                                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- |
| P01-01 至 P01-04 | 本文与[功能矩阵](./competitor-feature-matrix.csv)，34 条记录，包含三个搜索入口、多端及未验证状态                       |
| P01-05           | [搜索意图](./search-intent-keywords.csv)，四类共 33 个美国英语查询候选。公共来源支持意图方向，月搜索量待验证           |
| P01-06           | [原款候选](./original-product-candidates.csv)，100 个唯一商品 URL，覆盖 8 个品牌或参考零售商，具体配置和公开报价须复核 |
| P01-07 与 P01-08 | [定位与 MVP](./positioning-and-mvp.md)，含证据映射、必要性分级、明确取舍和首轮验收                                     |
