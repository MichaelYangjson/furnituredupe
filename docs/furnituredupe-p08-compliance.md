# Furniture Dupe P08 合规与撤回

> 历史记录。当前工作区的商品管理、数据库及迁移以[商品上架说明](furniture-catalog.md)为准。

## 商家权限与素材档案

在 `/admin/furniture-compliance` 查看现有目录、促销和原款候选。没有有效书面授权、商品审核和报价记录的候选默认待审。现有联盟尽调入口见 [联盟行动清单](furnituredupe-affiliate-launch.md)。公开页面、网络计划说明、商品 API 能力以及本地素材副本都不能作为本站的使用授权。此前的家具图、专题图及首页视觉源文件已移入仓库里的 `private-assets/furniture/`，不进入网站静态目录。产品图公开前必须提供商家授权、可核对的源地址和审核字节的 SHA-256。

使用后台“记录审核决定”保存以下记录。保留实际合同、邮件、Feed 字段字典和素材清单，将稳定归档编号填入证据字段。价格与库存证据应定位到美元、美国市场、同一个 SKU 或变体、核验时间和当时库存。有效期取商家授权、报价证据和时效上限中最早的一项。常规报价最多 72 小时，高流量报价最多 24 小时，商家要求更短时使用更短窗口。

### 商家档案

```json
{
  "kind": "merchant-grant",
  "subject": "<候选档案中完全一致的商家名>",
  "agreement": "<经签署的合同或权利确认归档编号>",
  "expiresAt": "<ISO 8601 时间>",
  "destinationHosts": ["<已批准的商家页面主机名>"],
  "imageHosts": ["<已批准的素材主机名>"],
  "permissions": {
    "images": "allowed",
    "titles": "allowed",
    "prices": "allowed",
    "api": "not-used",
    "feed": "denied",
    "visualSearch": "denied"
  },
  "restrictions": "<渠道、市场、缓存、比价、索引及使用范围>"
}
```

每项权限填 `allowed`、`denied` 或 `not-used`。只有获准展示标题、价格和图片的商家可发布。将保存后显示的 UUID 填入商品审核。续签形成新版本，商品需绑定该版本重新确认。商家批准的直达链接可以带归因参数，仍须指向同一商品和变体。

### 商品、原款或促销审核

```json
{
  "kind": "product-approval",
  "subject": "<商品 ID 或 REF-001 等原款 ID>",
  "agreementId": "<商家档案 UUID>",
  "title": "<候选档案中的原文标题>",
  "image": "<获准公开使用的最终 HTTPS 图片地址>",
  "imageSha256": "<对实际审阅图片计算的 64 位小写 SHA-256>",
  "imageEvidence": "<图片权利及图中标识使用证据编号>",
  "listingUrl": "<候选档案中完全一致的 URL>",
  "resolvedUrl": "<可直接打开的已批准商家商品 URL>",
  "evidenceUrl": "<商家价格和库存来源 URL>",
  "evidence": "<截图或目录版本、SKU、库存、美元标价及市场>",
  "variant": "<精确 SKU 或变体 ID>",
  "configuration": "<可比较的配置编号，使用小写连字符>",
  "productFamilyId": "<独立商品家族 ID，使用小写连字符>",
  "supplierMaxAgeHours": 24,
  "price": 500,
  "currency": "USD",
  "market": "US",
  "inStock": true,
  "checkedAt": "<ISO 8601 时间>",
  "expiresAt": "<ISO 8601 时间>",
  "factsSource": "storefront",
  "listingType": "similar",
  "commercial": "editorial",
  "commercialEvidence": "<联盟或赞助协议编号，或编辑关系审核记录>",
  "brandReview": "<名称、Logo、商标、原款与替代品表述的审核依据>",
  "sourceType": "merchant",
  "legalReview": "<人工或法律审核结论及案件号>",
  "legalReviewer": "<审核人实名及角色>",
  "flags": {
    "unlicensedLogo": false,
    "misleadingAffiliation": false,
    "suspectedInfringement": false
  }
}
```

可补充材质、毫米尺寸及运费。官方商品须有品牌或官方销售渠道的证据，使用 `listingType: "official"`。推荐链接根据商业关系使用 `editorial`、`affiliate` 或 `sponsored`。同款促销只接受商家针对相同 URL 变体发布的对比价，添加 `comparison: {"kind":"merchant-compare-at","referencePrice":650,"evidenceUrl":"<HTTPS>","evidence":"<同一变体及商家原标价证明>"}`。两件商品的价格差需两份均有效、独立商品身份及匹配市场、币种、品类和配置。

West Elm / Modway 案例需两条商品记录及额外的 `editorial-approval`。使用 `subject: "west-elm-volume-coffee-table-v1"`，填 `evidence`、`legalReviewer` 和 `expiresAt`。文案更改时更新版本并重审。搜寻提示、视觉供应商输出及客户端输入无法创建发布记录。

## 纠错、投诉与撤回

1. 访客通过 `/report-listing` 提交内容、价格／库存、版权／商标、涉嫌假冒或隐私请求，系统返回受理编号。
2. 运营负责人检查后台投诉队列，核对 SKU、来源、授权及受影响页面。工作进度使用 `{"kind":"report-update","subject":"<受理 UUID>","status":"investigating","reason":"<处理说明>"}` 追加记录。调查结束后记录 `resolved` 或 `closed`，通过已确认的运营邮箱回复。
3. 怀疑侵权、假冒或授权失效时，在“立即撤回”提交商品 ID、图片原始 URL／SHA-256，或者完整商家名，并在理由中关联受理编号。决定保存后，新请求会停止展示相关商品、供图与出站链接。图片撤回同步影响使用该来源或摘要的商品。证据和历史判决保留在受限后台。对尚未撤回但报价错误的商品，使用核对后的新审核记录更新报价。
4. 检查商品详情、搜索、收藏、专题、Sitemap、旧 CDN URL 和出站转发。上线替换旧静态资产时清除这批图在 CDN 的既有缓存。如果权利人另有通知要求，由运营或律师按适用的规则处理复核或反通知。
5. 搜索图片仅按单次同意处理，站内不落库、不用于公共素材。用户可移除附件或结束搜索清除浏览器预览。收到删除请求时按请求时间核对已有记录、服务商处理和可用删除渠道，记录处理决定。隐私和投诉记录只能由获授权人员查看。

## 发布验收与负责人

- 运营方核实名义主体、处理投诉和隐私请求的负责人、对外邮箱及响应方式，并实测生产表单入库与回复路径。
- 人工或律师审阅中英文 Privacy Policy、Terms、联盟披露、使用商标和公开宣传的案例及真实合作协议。需要美国 DMCA 指定代理时，确认登记与公开信息。保存审阅日期、文本版本、适用市场和结论。
- 运营方逐商家填入有效合同与素材证据，同时核对 API、Feed、缓存、第三方视觉索引和比较用途。首批商品审核前目录为空。
- 部署时按仓库生产迁移流程生成并审阅目标数据库的迁移，再应用 `furniture_compliance_event` 表。生产域名使用配置的 HTTPS 地址，确认边缘层对搜索和投诉的请求限制。应用限流保存在实例内，不能用它替代全局配额。旧静态图缓存需在正式环境清除。
- [FTC 联盟和代言披露指引](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking)。
- [美国版权局的版权通知和指定代理指引](https://www.copyright.gov/dmca-directory/)。

## 本地验收记录

已使用隔离的临时 SQLite 数据库演练投诉提交、普通账号和外站请求拦截、代理密钥拒绝、限流、审核员更新状态与撤回。以人工构造的测试商品验证撤回会影响详情、图片、出站、收藏接口和 Sitemap。真实商家合同、联系人收件、线上数据迁移、边缘限流和旧 CDN 资产缓存需要在正式发布流程核验。

Cloudflare Workers AI 的标准推理数据处理说明与 SerpApi Image API 的临时图片编号说明供运营方复核。SerpApi 的十分钟编号有效期是服务商对标识的说明，运营方应向服务商确认图片与搜索记录的实际删除规则。[Cloudflare Workers AI 数据使用](https://developers.cloudflare.com/workers-ai/platform/data-usage/) · [SerpApi Image API](https://serpapi.com/image-api)。

## 2026-11-22 正式站复核与上线前置项

上线前对 `https://furnituredupe.app` 的只读检查发现，`/privacy-policy` 和 `/terms-of-service` 返回 200，`/report-listing` 和 `/affiliate-disclosure` 返回 404。样本商品 `walker-46063478210626` 的详情及旧静态 WebP 当时仍返回 200。

上线前通过 Cloudflare 确认原 Worker 仅绑定 AI、静态资源和公开站点变量。账户中当时未发现以 Furniture Dupe 命名的 D1 库。[SQLite／D1 迁移审阅件](migrations/furniture-compliance-event.sqlite.sql)只新增合规事件表及索引，在临时 SQLite 基线上复核保留了已有记录。

已以生产构建产物在隔离的本地 Cloudflare Worker 和空 D1 库演练完整基线及增量迁移。中英文投诉入口、联盟披露页、投诉提交与 D1 查库通过。匿名和普通账号分别返回 401 和 403。测试审核员可读取队列、推进投诉状态，并依次撤回单条商品、图片和整个商家。每次撤回后，下一次详情和收藏查询均隐藏预期商品。旧静态图片路径也返回 404。测试使用合成审核记录。

## 2026-11-22 已上线范围

- 生产 Worker 将 `DB` 绑定到专用 D1 `furnituredupe-prod`。空库已应用模板基线以及已审阅的合规迁移，并写入默认 RBAC。Worker 版本为 `22bff3c7-71b5-4cdd-8d28-ec8fcfa8a6c6`。
- 正式环境的中英文投诉页与联盟披露页返回 200。测试投诉返回 201，回执在专用 D1 中核验后已删除这条测试记录。后台匿名请求返回 401。正式库目前尚无已分配的审核员账户。
- 未审核样本商品详情、出站链接和品牌案例返回 404，收藏查询为空。60 个已归档旧图片的原始 URL 均返回 404。Cloudflare 缓存清除接口拒绝了当前 CLI 凭据。仍需以该域名的 Cache Purge 权限清除以下六个前缀，或逐条清除原始 URL。

```text
furnituredupe.app/imgs/catalog/
furnituredupe.app/imgs/furniture/
furnituredupe.app/imgs/furniture-deals/
furnituredupe.app/imgs/room-edits/
furnituredupe.app/imgs/furniture-hero.webp
furnituredupe.app/imgs/furniture-hero-mobile.webp
```

首批商家书面授权和 P08-11 人工签核继续待办。

### 恢复自制场景图

首页桌面图和手机版裁切沿用最初由 ImageGen 为 Furniture Dupe 生成的客厅场景，源稿为「打造家具 Dupe Finder 并部署」中的 `exec-f279114f-3c4b-43e8-9ff8-560540f5bcb0.png`。使用历史命令重建两张 WebP 后，逐字节核对与原备份一致。场景图用于首页和工具页，新的公开路径为 `/imgs/editorial/furniture-hero.webp` 和 `/imgs/editorial/furniture-hero-mobile.webp`。

这两张图是插图，商品档案、比价、库存及供应商素材仍依赖各自的审核凭证。

## P08-11 人工签核回执

审核人填写实名、角色、日期、适用市场及结论，附合同、图片许可或书面意见的归档编号。各项分别回填「批准」「修改后重审」或「拒绝」，并注明允许的公开用法与限制。

| 范围             | 本次送审内容                                                     | 需要审核者确认                                                                                    |
| ---------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 法律文本与披露   | 中英文隐私政策、服务条款、联盟披露和投诉页                       | 经营主体、投诉及隐私负责人、公开联系渠道、实际数据处理及留存／删除规则、披露位置和措辞            |
| 品牌与宣传       | West Elm / Modway 示例、中英文页面文案、相似／官方商品与赞助标识 | 商标、Logo、比较依据、商品关系与授权措辞。示例商品各自提交版本和证据                              |
| 合同、标题及图片 | 选定的首批商家、待审 SKU、原图样本及摘要                         | 允许的市场、域名、标题、价格、图片、API、Feed、视觉索引、缓存、比价与展示范围，以及到期和撤回条件 |

以下摘要标识本次送审的工作区版本。审核后登记适用的摘要及每项凭证。文档更新后重新核对涉及的条款。

```text
0ded1dd633d57a070ed6695882ffeb9b707ef2f9b28e54088401f04267ada7d7  src/content/pages/privacy-policy.en.mdx
c3d06f97187a47fc7f8b25d573008e062a68daf4522f9bf4fb770cc93b448880  src/content/pages/privacy-policy.zh.mdx
a2f464edb2c47154d58a390e79501baf1cdecc188736542e42a1a8effec75abb  src/content/pages/terms-of-service.en.mdx
cdc73d29d68eef9d480d15a1c469fc2f1fe61655a4074d5810a722f158e9a367  src/content/pages/terms-of-service.zh.mdx
43cd03e731bf6c992a42d825be87c54a958dbce28a324fbaec4a1e19545a6a4a  src/content/pages/affiliate-disclosure.en.mdx
0b87e602fb7a106eeaf79244801681427c275f18ee0f0f62738b09d406179156  src/content/pages/affiliate-disclosure.zh.mdx
e3cd66c77cc20e4ae87e88f9a5a329c62657e69c4b406ad2ea7fbea09d61e756  src/content/pages/report-listing.en.mdx
55f96f65e6f5d38418e60625e8323836d010e66039a8753ea397dfcdbdda77c2  src/content/pages/report-listing.zh.mdx
5f5a68f862e62f8f8d37bb11869ccdc4467d06d67a48fd1cd5941754092b0abe  src/routes/alternatives/$slug.tsx
b461c06b0f6f71c83cee0c6e7a26f413dd2b25219355ea4e67785a3d89b2a256  messages/en.json
3d02625244c4a0d010c21ab17bdda6733b2cb6cf2db369c8f191afda83e6851c  messages/zh.json
```

## 2026-11-22 站主确认恢复旧目录

站主明确要求把此前公开的商品、商品图和空间精选原图恢复到正式站。上线审核事件为 `owner-catalog-review`，生产记录为 `aaf8f131-f5f7-47bc-aa8d-701c50481460`。该事件固定 412 条旧商品的标题、商家、商品链接、图源及标签版本，含 39 条原折扣列表商品。新增或修改后的商品需另有审核记录。商品、商家和图片撤回仍优先于此次上线决定。

恢复空间精选的四张原封面、目录分类图和工具示例图。60 张归档图片的发布路径和 SHA-256 记录在同一生产库，事件编号为 `548dddf0-493f-4ac1-b8a1-0f7d7f78ab0c`。折扣商品原图保留原 URL，经 Worker 检查商品发布状态后才读取静态绑定。部署命令在 Nitro 构建后加入这组图片，避免 Nitro 静态目录提前返回图片而绕过撤回。

站主上线确认和供应商授权、法律签核、价格及库存核验分别记录。未核验的旧商品显示「查看价格」，历史标价、折扣和节省金额不展示。上方摘要保留原送审版本。此后的文案改动需在签核时按实际版本核对。

生产 Worker 版本 `54deeb47-5f47-4f27-a03d-82e0b0b3d339` 已验证。412 条公开商品返回原图地址并列入 Sitemap，60 张归档图片返回的字节与备份相同，373 个商家图片源返回 200 和图片类型。浏览器复查空间精选首页、橄榄绿与胡桃木专题的 8 件商品、目录及 39 条原折扣页商品。折扣商品原图在测试撤回后返回 404。
