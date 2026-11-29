# 网站内容修改说明书

这是诸葛蕴乂个人网站的修改说明书。网站本身是纯静态页面，不需要数据库、后台或构建工具，修改文件并推送到 GitHub Pages 即可生效。

> 本文件用于维护者编辑网站。网页页脚的「查看网页README」读取的是 `README.md`，那是面向访客的网站使用说明；本文件不会显示在网页弹窗中。

## 网站入口

`index.html` 是网站唯一主入口。

- 桌面端：左侧固定个人介绍，右侧内容向下滚动。
- 移动端：恢复为上下排列。
- 版权标注旁有「点此查看此网页版权声明」和「查看网页README」两个按钮，均以弹窗显示。
- 站内播放器是 `player.html`。
- IE / 旧版 Windows XP 浏览器会自动跳转到 `ie/`，也可以直接访问 `/ie`。

## 修改主页

文件：`content/mainpage/mainpage.conf`

```ini
[mainpage]
avatar = avatar.jpg
nickname = 诸葛蕴乂
engname = Esric Lee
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
- `engname`：英文名。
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

简体中文是硬编码的第一语言。繁体中文和英文来自：

- `lang/lang-zh-tw.conf`
- `lang/lang-en.conf`

语言包可以修改：

- `[language]`：`code`、`name`、`locale`、`order`
- `[ui]`：界面文字和站点名称
- `[mainpage]`：对应语言的主页介绍文件
- `[git.1]`、`[music.1]` 等：项目标题和正文翻译

页面内容中的中文可以保持原样；缺少的翻译会自动回退到简体中文。

### 新增语言

GitHub Pages 不能动态列目录，因此还需在 `lang/languages.json` 的 `languages` 数组中加入：

```json
{
  "code": "ja",
  "name": "日本語",
  "locale": "ja",
  "dir": "ltr",
  "order": 40,
  "file": "lang-ja.conf"
}
```

然后把 conf 和 JSON 一起提交。

## 版权声明和 README 弹窗

页脚版权标注旁：

- 「点此查看此网页版权声明」：读取根目录 `LICENSE`，以弹窗显示纯文本。
- 「查看网页README」：按当前界面语言，读取根目录 `README.md` 中对应语言的行，再以弹窗渲染 Markdown。

按钮文字在语言包的 `footer.licenseLink`、`footer.readmeLink` 中修改。

### README 三语行范围

`README.md` 按以下顺序存放三种语言：

- 简体中文：第 1–154 行
- 繁体中文：第 155–308 行
- English：第 309–461 行

代码中的范围在 `assets/js/app.js` 的 `README_LANGUAGE_RANGES`。如果增删 README 内容，需要同步修改这三个行范围和上面的说明。

## IE / 旧浏览器兼容页

- 检测到 IE 或 Trident 内核时，自动跳转到 `ie/`。
- 用户也可以直接访问 `/ie`。
- `ie/index.html` 是独立的旧版页面，只包含主页内容：
  - 头像
  - 中英文名
  - 三语个人介绍
  - Bilibili、GitHub、邮箱
  - 微信公众号按钮与二维码
  - 三语切换
- 所有内容已写入该 HTML，不读取任何 conf。
- 图片位于 `ie/avatar.jpg`、`ie/official.png`。
- 使用 HTML 4.01 和旧式 CSS / JavaScript，面向 Windows XP 的 IE。
- IE 页面不包含动态、音乐、项目等内容。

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
- 新增语言时不要忘记 `languages.json`。
- 修改后直接提交并等待 GitHub Pages 发布即可。
