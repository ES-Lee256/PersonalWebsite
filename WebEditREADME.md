# 网站内容修改说明书

这是诸葛蕴乂个人网站的修改说明书。网站本身是纯静态页面，不需要数据库、后台或构建工具，修改文件并推送到 GitHub Pages 即可生效。

> 本文件用于维护者编辑网站。网页页脚的「查看网页README」读取的是 `README.md`，那是面向访客的网站使用说明；本文件不会显示在网页弹窗中。

## 网站入口

网站按语言拆分为三个入口：

- `/`：简体中文，根目录 `index.html`
- `/zh-tw/`：繁体中文，`zh-tw/index.html`
- `/en-us/`：英文，`en-us/index.html`

简体中文入口不带语言后缀。用户访问 `/zh-cn/` 时，会通过 `zh-cn/index.html` 自动跳回 `/`。

- 桌面端：左侧固定个人介绍，右侧内容向下滚动。
- 移动端：恢复为上下排列。
- 版权标注旁有「点此查看此网页版权声明」和「查看网页README」两个按钮，均以弹窗显示。
- 站内播放器是根目录的 `player.html`。
- IE / 旧版 Windows XP 浏览器会自动跳转到 `ie/?detected=1`，并显示独立笔记；直接访问 `/ie` 则不显示笔记。
- 三个入口都在 `<head>` 中声明了 `canonical` 和互相指向的 `hreflang`，便于搜索引擎识别语言版本。

## 修改主页

文件：`content/mainpage/mainpage.conf`

```ini
[mainpage]
avatar = avatar.jpg
nickname = 诸葛蕴乂
engname = Esric Yu-Nhe Lee
zi = 縕乂
presentation = presentation.txt
bilibili = https://space.bilibili.com/1354234599
bicon = bilibili.svg
github = https://github.com//ES-Lee256
gicon = github.svg
email = LiYiSiESLi@outlook.com
eicon = outlook.svg
wechat = Official.png
wicon = wechat.svg
```

- `avatar`：圆形头像，相对于 `content/mainpage/`。
- `nickname`：中文昵称。
- `engname`：英文全名，当前为 `Esric Yu-Nhe Lee`。
- `zi`：中文表字，当前显示为「字縕乂」；英文模式会隐藏。
- `presentation`：个人介绍文件。
- `bilibili`、`github`、`email`：社交按钮；留空则隐藏。
- `wechat`：微信公众号二维码，当前为 `Official.png`。
- `wicon`：微信公众号按钮图标，默认从根目录 `icon/` 查找。

### 微信公众号

主页会显示「我的微信公众号」按钮。

- 鼠标移到按钮上，二维码图片显示在**按钮下方**，不是光标位置。
- 也可以点击按钮固定展开。
- 点击页面其他位置关闭二维码。
- IE 兼容页也保留该按钮和二维码。

三份个人介绍：

- `presentation.txt`：简体
- `presentation.zh-TW.txt`：繁体
- `presentation.en.txt`：英文

### 网站名

网站标题和页头名称会跟随语言切换：

- 简体：`诸葛蕴乂 · 个人网站`
- 繁体：`諸葛蘊乂 · 個人網站`
- 英文：`Esric Lee · Personal Site`

可在语言包的 `[ui]` 中修改 `site.name` 和 `brand.sub`。

## 发布时间

除 `mainpage.conf` 外，所有内容条目都支持：

```ini
time = 2026-11-30 00:30
```

显示在卡片和展开页中。格式自由，不做时区转换；留空则不显示。Bilibili、个人动态、自制音乐、GitHub、游戏、商业实体、个人橱窗均使用这个字段。

## 个人动态

文件：`content/updates/updates.conf`

个人动态支持两种写法，`time` 都不能少。

### 写法一：Markdown 文章

```ini
[1]
md = article.md
video = clip.mp4
videolocate = line8-9
time = 2026-11-30 00:30
```

- `md`：与 `updates.conf` 同目录的 Markdown 文件。
- Markdown 文件的第一个一级标题会成为文章标题，其余正文按 Markdown 渲染。
- 支持标题、粗体、斜体、链接、图片、列表、引用、代码块、表格等。
- `video`：可选视频，与 `updates.conf` 同目录。
- `videolocate`：`start`、`end` 或 `line8-9`。
- `start` 把视频放在正文前；`end` 放在正文后；`line8-9` 表示插在第 8 行与第 9 行之间。
- `video` 和 `videolocate` 必须同时有值，任一为空都不会显示视频。
- 每条动态都有「展开查看」；展开页显示完整 Markdown 正文和视频。

### 写法二：外站链接

```ini
[1]
link = https://example.com/article
showcontent = 1
time = 2026-11-30 00:30
```

- `showcontent = 1`：展开时在页面内用显示框嵌入该网站内容。
- `showcontent = 0`：只显示链接文本，不打开内嵌内容。
- `link` 是指定的外站地址。
- 部分网站设置禁止 iframe，可能无法嵌入；页面会显示链接和提示。
- 链接模式不需要 `md`。

## 自制音乐

文件：`content/music/music.conf`

```ini
[1]
type = album
title = 示例专辑
content = 专辑介绍。
picture = album.jpg
time = 2026-11-30
localplay = 1
media = album-track.mp3
web = https://example.com/album

[2]
type = music
title = 示例单曲
content = 单曲介绍。
picture = track.jpg
time = 2026-11-30
localplay = 1
media = track.mp3
web =

[3]
type = mv
title = 示例 MV
content = MV 介绍。
picture = mv.jpg
time = 2026-11-30
localplay = 1
media = mv.mp4
web = https://example.com/mv
```

- `type = album` 归入「专辑」。
- `type = music` 归入「音乐 / MV」。
- `type = mv` 同样归入「音乐 / MV」，并显示 MV 标记。
- `localplay = 1` 且 `media` 有值时显示「站内播放」。
- `localplay = 0` 或留空时，不显示站内播放。
- `web` 有值时始终显示「站外播放」，与站内是否可播放无关。
- `web` 为空时，不显示站外播放按钮。
- `media` 写根目录 `media/` 下的文件名或相对路径，例如 `track.mp3`、`album/01.mp3`。
- `time` 会显示在卡片和展开页。
- `picture` 为封面，放在 `content/music/`。
- 专辑和音乐/ MV 始终显示；没有条目时显示空状态。

### 站内播放器

点击「站内播放」进入 `player.html`。

- 音频：显示浏览器原生播放控件。
- MV：只显示视频画面，不提供播放控件；点击画面播放或暂停。
- 媒体文件放在根目录 `media/`。
- 播放器会检查媒体是否位于 `media/` 内，避免读取外部任意路径。

## Bilibili 精选

文件：`content/bilibili/bilibili.conf`

```ini
[1]
title = 视频标题
picture = cover.jpg
web = https://www.bilibili.com/video/BV...
time = 2026-11-30 00:30
top = 0
```

- 整张卡片可点击，直接打开 `web` 视频链接，不额外显示跳转按钮。
- `web` 为空时卡片只展示。
- `time` 显示发布时间。
- `top = 1` 置顶，排在最前并显示「置顶」。
- `x[1]` 表示暂时关闭。
- 该栏目始终显示。

## GitHub、游戏、商业实体、个人橱窗

这些栏目使用同一种格式：

```ini
[1]
title = 项目标题
content = 文字介绍，或 example.txt
picture = cover.jpg
time = 2026-11-30
web = https://example.com github.svg 项目网站
```

多网站：

```ini
web = 2
1 = https://example.com github.svg 网站甲
2 = https://example.org link.svg 网站乙
```

- 图标直接跟在链接后面，以图片扩展名结尾；后面的文字是按钮名。
- 按钮名可以带空格，不需要引号。
- `web` 留空时显示「暂无链接」。
- 有多个网站时，总按钮弹出网站选择框。
- 游戏栏额外支持 `[studiowebsite]`：工作室官网。
- 商业实体和个人橱窗为空时整栏隐藏。
- GitHub 和游戏栏为空时保留栏目，游戏栏整屏居中显示「暂无游戏，敬请期待」。

## 语言切换

简体中文是根目录的默认语言。繁体中文和英文分别放在：

- `zh-tw/language.conf`
- `en-us/language.conf`

每个语言入口的 HTML 都有：

- `data-site-language`：当前语言代码
- `data-site-root="../"`：语言页相对站点根目录的位置
- 已翻译的静态标题、导航、主页介绍和栏目标题，供爬虫直接读取
- `canonical` 与 `hreflang` 链接

右上角语言切换现在会跳转到对应的语言入口，并在切换时保留当前 `#` 锚点。语言选择不再写入 `localStorage`，所以根目录始终是简体中文。

语言包可以修改：

- `[language]`：`code`、`name`、`locale`、`dir`、`order`
- `[ui]`：界面文字和站点名称
- `[mainpage]`：对应语言的主页介绍文件
- `[git.1]`、`[music.1]` 等：项目标题和正文翻译

缺少的界面翻译会自动回退到简体中文。

语言注册表在根目录的 `languages.json`：

```json
{
  "code": "zh-TW",
  "name": "繁體中文",
  "locale": "zh-Hant-TW",
  "dir": "ltr",
  "order": 20,
  "path": "zh-tw/",
  "conf": "zh-tw/language.conf"
}
```

`path` 是语言入口目录，`conf` 是语言包路径。

### 新增语言

以新增日语为例：

1. 复制一个现有语言目录为 `ja/`，例如 `en-us/`。
2. 将 `ja/index.html` 的 `lang` 改为 `ja`，`data-site-language` 改为 `ja`，并翻译静态标题、导航和主页介绍。
3. 将 `ja/language.conf` 的 `[language]` 改为 `code = ja`、`name = 日本語`、`locale = ja`、`order = 40`。
4. 在根目录 `languages.json` 的 `languages` 数组中加入：

```json
{
  "code": "ja",
  "name": "日本語",
  "locale": "ja",
  "dir": "ltr",
  "order": 40,
  "path": "ja/",
  "conf": "ja/language.conf"
}
```

5. 在根目录和所有已有语言入口的 `<head>` 中加入指向 `https://www.esriclee.com/ja/` 的 `hreflang`，并更新 `sitemap.xml`。
6. 如果希望 README 弹窗也支持日语，在 `README.md` 增加日语段落，并在 `assets/js/app.js` 的 `README_LANGUAGE_RANGES` 中登记行范围。

新增语言后，右上角语言菜单会自动从 `languages.json` 读取并显示它。

## 版权声明和 README 弹窗

页脚版权标注旁：

- 「点此查看此网页版权声明」：读取根目录 `LICENSE`，以弹窗显示纯文本。
- 「查看网页README」：按当前界面语言，读取根目录 `README.md` 中对应语言的行，再以弹窗渲染 Markdown。

按钮文字在语言包的 `footer.licenseLink`、`footer.readmeLink` 中修改。

### README 三语行范围

`README.md` 按以下顺序存放三种语言：

- 简体中文：第 1–156 行
- 繁体中文：第 157–312 行
- English：第 313–467 行

每个语言段前的 `# 简体中文部分`、`# 繁體中文部分`、`# English Part` 是 README 原文的排版标识；网页弹窗会在渲染前过滤这些行，不显示在对应语言的说明里。

代码中的范围在 `assets/js/app.js` 的 `README_LANGUAGE_RANGES`。如果增删 README 内容，需要同步修改这三个行范围和上面的说明。

### LICENSE 分语言行范围

`LICENSE` 的前两行和第三行空行在每个语言视图中都会显示，语言行范围也会包含必要的分隔空行：

- 简体中文：第 1–7 行
- 繁体中文：第 1–3 行 + 第 7–11 行
- English：第 1–3 行 + 第 11–14 行

代码中的范围在 `assets/js/app.js` 的 `LICENSE_LANGUAGE_RANGES`。修改 LICENSE 后要同步更新。

## IE / 旧浏览器兼容页

- 检测到 IE 或 Trident 内核时，主站会跳转到 `ie/?detected=1`。
- 用户直接访问 `/ie` 时不会显示笔记区。
- `ie/index.html` 是独立的旧版页面，包含主页内容：
  - 头像
  - 中英文名
  - 三语个人介绍
  - Bilibili、GitHub、邮箱
  - 微信公众号按钮与二维码
  - 三语切换
  - 仅在自动检测进入时显示的站内笔记
- 所有内容已写入该 HTML，不读取任何 conf。
- 图片位于 `ie/avatar.jpg`、`ie/official.png`。
- 使用 HTML 4.01 和旧式 CSS / JavaScript，面向 Windows XP 的 IE。
- IE 页面不包含主站动态、音乐、项目等内容。

### IE 独立笔记

笔记和主站的个人动态完全无关，是单独的静态帖子系统。

- 帖子文件放在 `ie/note/`，每个帖子就是一个完整 HTML。
- 示例：`ie/note/example.html`。
- 帖子名单写在 `ie/index.html` 的 `IE_NOTES` 数组里：

```javascript
var IE_NOTES = [
  {
    file: "example.html",
    title: "IE 兼容页的第一篇笔记",
    time: "2026-11-30 23:20"
  }
];
```

新增帖子：

1. 在 `ie/note/` 新建一个 HTML，正文可以完全独立排版。
2. 在 `IE_NOTES` 里增加一条，填写 `file`、`title`、`time`。
3. 保存后即可在 IE 兼容页看到。

显示与展开：

- 只有 URL 带 `?detected=1`（主站检测到 IE 后自动跳转）时才显示笔记区。
- 直接输入 `/ie` 或 `/ie/` 不显示笔记。
- 点击「展开」会在下方的 iframe 中打开帖子，不离开 IE 兼容页。
- 按钮使用 `ie/note/button.gif` 的蓝色渐变和旧式 bevelled 边框，避免依赖 Windows XP IE 不支持的圆角、阴影等新 CSS。
- 按钮底图是 `ie/note/button.gif`，不要删除。

## 访问统计

网站现在使用 Cloudflare Worker + D1 统计，前台通过 Netlify 反向代理访问，原因是当前网络无法直接访问 `*.workers.dev`。

### 架构

```text
www.esriclee.com
  → https://scintillating-fenglisu-8ce07a.netlify.app/api/*
  → https://esric-stats.liyisiesli.workers.dev/api/*
  → Cloudflare D1 (esric_stats)
```

- 前端统计代码：`assets/js/stats.js`
- IE 统计：直接写在 `ie/index.html` 的旧式 JavaScript 中（JSONP + 1×1 GIF）
- Netlify 代理：独立仓库 `ES-Lee256/esric-stats-proxy`
- Cloudflare Worker：`esric-stats`
- D1 数据库：`esric_stats`

### 前台显示

- 主站页头：`目前同时在线 n 人` / `目前同時在線 n 人` / `Online now: n`
- IE 页头：同样显示在线人数
- 主站个人动态卡片：浏览次数；展开页：浏览次数 + 正在浏览人数
- IE 笔记表格：浏览次数 + 正在浏览人数
- 音乐卡片：播放次数；站内播放器：播放次数 + 正在收听人数

页面总打开次数、按钮点击、栏目查看只写入数据库，不在前台显示。

### 统计键

| 键 | 含义 |
| --- | --- |
| `page:<lang>:<path>` | 主站页面打开次数 |
| `ie:page:auto` / `ie:page:direct` | IE 页面自动/直接打开次数 |
| `update:<lang>:<id>` | 主站帖子浏览次数 |
| `ie:note:<file>` | IE 笔记浏览次数 |
| `music:<id>` | 站内音乐播放次数 |

在线人数不落计数器，使用 `presence` 表的 `last_seen` 计算；心跳约 90 秒一次，在线窗口 180 秒。

### 免费额度

- Cloudflare Workers：约 100,000 请求/天
- Cloudflare D1：约 100,000 写/天、5,000,000 读/天
- Netlify Functions：约 125,000 次调用/月

如果访问量接近这些上限，需要调整心跳间隔或升级方案。

## 静态部署

1. 将整个目录推送到 GitHub。
2. 仓库 **Settings → Pages**。
3. Source 选择 **Deploy from a branch**，根目录 `/`。
4. 根目录保留 `.nojekyll`。
5. 自定义域名由 `CNAME` 控制。

不需要 Python、Node 或后台服务。

## 本地预览

直接双击 `index.html` 时，Edge / Chrome 会阻止读取本地 conf。请使用静态服务器：

```powershell
python -m http.server 8000
```

然后访问 `http://127.0.0.1:8000/`。

## 注意事项

- 所有 `.conf`、`.txt`、`.md` 必须为 UTF-8。
- 图片路径相对于对应栏目的 content 目录。
- 个人动态的 md、video 与 `updates.conf` 同目录。
- 音乐媒体放在根目录 `media/`。
- 微信公众号二维码文件名当前为 `Official.png`（GitHub Pages 区分大小写）。
- 更新头像或二维码后，若要同步 IE 页面，还要替换 `ie/avatar.jpg` 与 `ie/official.png`。
- 新增语言时不要忘记根目录 `languages.json`、对应语言目录的 `index.html`、`hreflang` 和 `sitemap.xml`。
- 修改根目录 `index.html` 的公共结构后，也要同步三个语言入口的 HTML；语言页的静态资源路径使用 `../` 前缀。
- 修改后直接提交并等待 GitHub Pages 发布即可。
