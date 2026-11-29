# media

将站内播放器使用的媒体文件放在这个目录中。

支持例如：

- `track.mp3`
- `album-track.flac`
- `mv.mp4`
- 子目录：`album/01.mp3`

在 `content/music/music.conf` 中写：

```ini
media = track.mp3
```

播放器会读取根目录下的 `media/track.mp3`。

MV 的站内播放器只显示视频框，不显示原生播放控件；音频会显示浏览器原生播放控件。
