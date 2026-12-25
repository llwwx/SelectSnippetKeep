<div align="center">

<img src="assets/banner.zh-CN.svg" alt="SelectSnippetKeep · 把选中文字与来源保存到同一份 Markdown 文件。" width="960">

**把选中文字与来源保存到同一份 Markdown 文件。**

<img src="assets/badges.zh-CN.svg" alt="Chromium MV3 · 0BSD">

[English](README.md) · **简体中文** · [下载 ZIP](https://github.com/llwwx/SelectSnippetKeep/archive/refs/heads/main.zip) · [CI](https://github.com/llwwx/SelectSnippetKeep/actions/workflows/ci.yml) · [反馈问题](https://github.com/llwwx/SelectSnippetKeep/issues)

[使用场景](#使用场景) · [快速开始](#快速开始) · [工作原理](#工作原理) · [输入与输出](#输入与输出) · [权限与边界](#权限与边界) · [开发验证](#开发验证) · [许可](#许可)

</div>

## 使用场景

直接粘贴选中文字容易丢失标题和网址。弹窗会在保存前展示完整的 Markdown 笔记。

- 网址查询串可能暴露检索内容。
- 地址片段可能透露具体的阅读位置。
- 摘录中的反引号可能提前闭合 Markdown 代码块。

<img src="assets/concept.zh-CN.svg" alt="可选择保留查询串，网址片段和登录凭据始终移除。" width="960">

## 快速开始

1. 下载并解压仓库，在 Chromium 系浏览器的扩展管理页启用**开发者模式**，选择**加载已解压的扩展程序**，指定包含 [manifest.json](manifest.json) 的文件夹。
2. 在 HTTP 或 HTTPS 网页选择可见文字，打开扩展，点击 **Capture selection**。
3. **先决定是否保留查询串，再编辑笔记。** 切换选项会根据最初捕获的内容重新生成预览。
4. 检查标题、来源和正文，修改预览后点击 **Download .md**，保存 `source-excerpt.md`。

[使用模拟 Chrome API 的弹窗预览](assets/popup.png) · [输入示例](examples/selection.json) · [预期笔记](examples/note.md)

<img src="assets/demo.zh-CN.svg" alt="把选中文字与来源保存到同一份 Markdown 文件。 · 扩展权限数" width="960">

## 工作原理

点击捕获后，弹窗才会查询活动标签页。注入的函数读取顶层页面的选中文字、标题和网址。代码围栏至少使用三个反引号，且比摘录内最长的连续反引号多一个。

[格式化函数](core.js) 也可由 Node.js 调用。在仓库根目录保存并运行以下检查。

```js
const { toMarkdown } = require('./core.js');
const input = require('./examples/selection.json');
const expected = require('node:fs').readFileSync('examples/note.md', 'utf8');
require('node:assert/strict').equal(toMarkdown(input), expected);
console.log(toMarkdown(input));
```

## 输入与输出

```json
{
  "text": "The sample contains two records.",
  "title": "Field notes",
  "url": "https://example.org/notes?group=alpha#summary"
}
```

 | 字段 | 规则 |
| --- | --- |
| `text` | 非空白字符串，最多 100,000 个 UTF-16 码元，保留换行。 |
| `title` | 缺省为 `Untitled`。换行改为空格，移除尖括号，转义 Markdown 链接标记。 |
| `url` | 绝对 HTTP(S) 网址，始终去除登录凭据和片段。 |
| `includeQuery` | 布尔值，默认为 `false`。只有明确打开才保留查询串。 |

函数返回 Markdown 字符串，下载内容与手动编辑后的最终预览一致。

## 权限与边界

清单只申请 `activeTab` 和 `scripting`。扩展没有后台进程、持久存储、站点权限列表或上传功能。受限页面和 iframe 内的选择无法捕获。标题、网址路径和正文仍可能泄露敏感信息，分享前请检查。

## 开发验证

[CI](.github/workflows/ci.yml) 在 Linux、Windows 和 macOS 上使用 Node.js 22 与 24 运行[测试](tests/core.test.cjs)。弹窗测试模拟 Chrome API，覆盖捕获成功、查询串开关和再次捕获失败。原生权限提示需在浏览器中实际加载扩展后验证。

```sh
npm test
```

## 许可

[0BSD](LICENSE)
