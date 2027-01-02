# 绘本导入包（Picture-Book Pack）规范

后台「内容 → 绘本导入」支持上传一个 **ZIP 压缩包**，把整本（或多本）绘本连同插图一次性导入绘本库。
本文件是打包的**唯一权威规范**：压缩包结构、字段含义、图片规则、去重规则与常见错误都在这里。

---

## 1. 压缩包结构

```
my-pack.zip
├── pack.json                  ← 必需：清单文件（UTF-8，无 BOM 亦可）
├── images/                    ← 插图目录（目录名任意，路径以 pack.json 为准）
│   ├── my-book-001/
│   │   ├── cover.webp
│   │   ├── 01.webp
│   │   └── 02.webp
│   └── my-book-002/
│       └── cover.webp
└── README.md                  ← 可选：任意说明文件，导入时忽略
```

- 压缩包必须是一个 **ZIP**（store 或 deflate 压缩均可），解压后总体积 ≤ 256 MB，单文件 ≤ 32 MB，文件数 ≤ 4000。
- 路径必须是**相对路径**，禁止 `..`、禁止绝对路径（防止越权写入）。
- 支持的图片格式：`.webp`（推荐）、`.png`、`.jpg` / `.jpeg`。**不推荐 GIF**（门户按静态图渲染）。

## 2. pack.json 清单

```json
{
  "format": "linguapulse-story-pack",
  "version": 1,
  "generatedAt": "2027-01-02T00:00:00.000Z",
  "books": [
    {
      "id": "my-book-001",
      "title": "A very tall man",
      "titleZh": "一个很高的人",
      "level": "A2",
      "topic": "Fables",
      "coverEmoji": "📖",
      "coverImage": "images/my-book-001/cover.webp",
      "summary": "一个很高的人",
      "source": "My Studio · CC-BY",
      "license": "CC-BY",
      "attribution": {
        "author": "作者名",
        "illustrator": "插画名",
        "license": "CC-BY"
      },
      "sortOrder": 800,
      "sentences": [
        {
          "text": "His hoe was too short.",
          "translation": "他的锄头太短了。",
          "image": "images/my-book-001/01.webp"
        },
        {
          "text": "He looked for a longer one.",
          "translation": "他找了一把更长的。",
          "image": "images/my-book-001/02.webp"
        }
      ]
    }
  ]
}
```

### 字段说明

| 字段 | 必填 | 说明 |
|---|---|---|
| `format` | ✅ | 固定为 `linguapulse-story-pack` |
| `version` | ✅ | 当前为 `1` |
| `books` | ✅ | 绘本数组，1–500 本 |
| `books[].id` | ✅ | 绘本唯一标识：小写字母 / 数字 / `.` / `_` / `-`，≤ 64 字符。**与已有绘本重复时默认跳过**（勾选「覆盖同名绘本」则替换） |
| `books[].title` | ✅ | 英文标题，≤ 200 字符 |
| `books[].titleZh` | | 中文标题，≤ 200 字符 |
| `books[].level` | | `A1` / `A2` / `B1` / `B2` / `C1`，默认 `A2` |
| `books[].topic` | | 主题标签，≤ 60 字符（如 `Fables`、`日常`） |
| `books[].coverEmoji` | | 封面 emoji，≤ 16 字符 |
| `books[].coverImage` | | **压缩包内**的封面相对路径 |
| `books[].summary` | | 简介，≤ 600 字符；留空自动用「标题 · 中文标题」 |
| `books[].source` | | 来源说明，≤ 255 字符 |
| `books[].license` | | 许可协议，≤ 64 字符（如 `CC-BY`、`CC-BY-SA`） |
| `books[].attribution` | | `{ author, illustrator, license }`，各 ≤ 255 字符 |
| `books[].sortOrder` | | 排序权重 0–9999，越小越靠前 |
| `books[].sentences` | ✅ | 句子数组，1–200 句，按阅读顺序排列 |
| `sentences[].text` | ✅ | 英文正文，≤ 5000 字符 |
| `sentences[].translation` | | 中文翻译，≤ 5000 字符 |
| `sentences[].image` | | **压缩包内**的插图相对路径 |

## 3. 图片规则

- `coverImage` 与 `sentences[].image` 写的是**压缩包内的相对路径**（如 `images/my-book-001/01.webp`），导入后由服务器改写为公开路径 `/assets/stories/<绘本id>/<序号>.webp`。
- 清单里引用但**压缩包内没有**的图片 → 该绘本按「无图」导入，并在导入报告中给出警告，不会中断整批。
- 句子图片按顺序重新编号为 `01`、`02`…，封面固定为 `cover`。
- 同一张图片被多句引用时，每句都会得到一份副本（避免互相覆盖）。

## 4. 去重规则

| 场景 | 处理 |
|---|---|
| 压缩包内两本书 **id 相同** | 后一本报错，该本被跳过 |
| 绘本 id 与**库中已有**绘本相同 | 默认**跳过**；勾选「覆盖同名绘本」则整本替换（句子一并替换） |
| 同一本绘本内 **英文句子重复** | 自动跳过重复句，并在报告中提示 |
| 释义 / 搭配 / 例句内容重复 | 同一词条内按内容去重合并，不会出现重复条目 |

## 5. 导入流程（后台）

1. 进入 **后台 → 内容 → 绘本导入**。
2. 选择 ZIP 文件 → 系统先做 **预检**（dry run）：只解析和校验，不写库。
3. 预检报告会给出：将新增的绘本数、将被跳过的同名绘本、句��数、图片数、警告与错误明细。
4. 确认无误后点 **正式导入** → 服务器写入插图文件与数据库记录。
5. 导入结果写入审计日志（`story.pack_import`），可在「系统与审计」中查看。

> **注意**：JSON 存储部署内置的绘本是只读种子，导入绘本需要 **MySQL 存储**；后台会明确提示。

## 6. 本地打包工具

不想手工写 JSON 的话，可以用 **Flutter 端「绘本 → 制作工具」**：

- 粘贴或导入 `pack.json` 内容（可从本文件复制模板），
- 填写插图的**网络地址**（工具会自动下载图片打进压缩包），
- 点「生成压缩包」→ 在应用文档目录得到 `story-pack-<日期>.zip`，
- 直接上传到后台即可。

## 7. 常见错误

| 报错 | 原因 |
|---|---|
| `不是有效的 ZIP 压缩包` | 文件不是 zip（例如改了后缀的 rar / 7z） |
| `压缩包缺少 pack.json 清单文件` | 缺少清单，或清单名字拼错 |
| `format 必须是「linguapulse-story-pack」` | 清单 format 字段写错 |
| `绘本 id「xxx」非法` | id 含大写、空格或中文 |
| `绘本 xxx 的 level「xxx」无效` | level 不在 A1/A2/B1/B2/C1 |
| `压缩包内路径不允许上跳` | 路径含 `..` |
| `当前为 JSON 存储（内置词库只读）` | 需要切换到 MySQL 存储 |
