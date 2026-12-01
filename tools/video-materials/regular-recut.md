# 正文重新裁取（2026-11-20）

本次只替换正式素材 `regular-cycle.mp4`，不改礼敬、末遍、片尾及两个片头。
用户授权将11月19日的试听候选去数字/二维码、编码后装入Android测试包。
自动化检查不等于人工复听定稿，也不代表消除了所有设备上的接缝问题。

## 来源与时间轴

- 原长视频：`大悲咒共修49遍480P-2025V1.mp4`
- SHA-256：`e161c37f85363eb7ec2f57ae324e30b0b337ad8bda3c1eb054be7d922be4fa33`
- 区间：`[116.160, 189.920)` 秒，即 `[01:56.160, 03:09.920)`。
- 视频：原25fps的第`[2904,4748)`帧，共1,844帧。
- 音频：从文件开头连续解码后，截取每声道`[5122656,8375472)`采样点。
- 长度：3,252,816采样点/44,100Hz = 73.760秒。

不要改成输入侧`-ss`快速定位：此前对这个原长MP4的验证发现，
它可能改变AAC解码起点，偏移最高约一个AAC包（23毫秒）。也不要为统一30fps增删帧。

## 两阶段复现

需要已有FFmpeg/ffprobe；本次使用FFmpeg 9.0.2。工具不安装依赖，不下载媒体。
以下在一个新的、专用工作目录执行，原长视频通过绝对路径传入；`-n`禁止覆盖输出。

```sh
ffmpeg -hide_banner -v warning -nostdin -n \
  -i /path/to/大悲咒共修49遍480P-2025V1.mp4 \
  -filter_complex \
  '[0:v:0]trim=start_frame=2904:end_frame=4748,setpts=PTS-STARTPTS[v];[0:a:0]atrim=start_sample=5122656:end_sample=8375472,asetpts=PTS-STARTPTS,asplit=2[a][reference]' \
  -map '[v]' -map '[a]' -t 73.76 -map_metadata -1 -map_chapters -1 \
  -c:v libx264 -preset medium -crf 18 -profile:v high -level:v 3.1 \
  -pix_fmt yuv420p -r 25 -fps_mode cfr -g 25 -keyint_min 25 \
  -sc_threshold 0 -threads 4 \
  -c:a aac -b:a 192k -ar 44100 -ac 2 \
  -movie_timescale 44100 -video_track_timescale 12800 -movflags +faststart \
  regular-cycle-candidate.mp4 \
  -map '[reference]' -t 73.76 -map_metadata -1 -c:a pcm_f32le reference-audio.wav
```

候选SHA-256：`30ce7c1387ea9667cdd207514c1c3df584f73514c631ca297830726255aead2f`，
14,049,481字节。此候选仍有数字和二维码，不得直接当成正式素材。
不同FFmpeg/x264版本不保证字节一致；哈希不符时停下来复核来源、切点和声音，
不能只更新允许列表绕过检查。

将该候选与其他五份原件放在一个新源目录（复制或只读符号链接均可）：

```text
sources/
  49遍片头.mp4
  98遍片头.mp4
  礼敬诸佛.mp4
  regular-cycle-candidate.mp4
  最后一遍-去数字49.mp4
  片尾.mp4
```

从仓库根目录运行：

```sh
node tools/video-materials/prepare-bundled.mjs /path/to/sources /path/to/new-output
node --test tools/video-materials/qr-treatment.test.mjs
```

该工具先核对全部输入的大小和哈希，再编码并检查：

1. 正文补边前去掉`100,324,112,80`数字区；补边后去掉`684,281,122,122`二维码区。
2. H.264 High@3.1、CRF21、yuv420p、856×482；保留25fps和全部1,844帧。
3. 复制候选AAC包；不改变音量、静音、速度或淡入淡出；MP4 movie timescale为44,100。
4. 比较全部视频包时间戳、AAC包哈希、精确时长，完整解码并测压缩SSIM。

当前输出SHA-256为`7e0400e97d652a8182effa80dffff7a08bc1256fa8e16f4e43b3f6878cf28395`，
4,903,578字节。去字使用局部插值，可能有模糊痕迹，不代表恢复了原背景。
底部字幕区域没有套用遮罩；数字模板检查也不是通用OCR内容审核。

正式替换必须备份旧正文和清单；只复制新正文，其余五段核对后保持不变。
同步更新`manifest.json`的revision、source信息、字节数、哈希、durationTicks/audioTicks，
更新默认49/98遍时长测试，再构建App。不得沿用v2的运行中快照或将v2/v3混作同步对照。

本机完整证据保存在忽略目录`release/video/regular-cycle-replacement-20261120/`；
旧正文和旧manifest就在该目录根部，未删除。Git保存最终媒体、处理工具和摘要记录，
不保存原长视频及大量中间文件。
