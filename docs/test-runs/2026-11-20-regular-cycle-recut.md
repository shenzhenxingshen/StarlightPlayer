# 2026-11-20 正文重新裁取、去字与 Android 测试包

## 范围

基线提交 `95377a1f406d79e79676f93994e22a5651bdd048`，
分支 `codex/video-scheduled-programs`。
按用户授权处理此前的 `[01:56.160,03:09.920)` 候选，替换
`media/video/regular-cycle.mp4`，更新媒体清单和时长测试，构建Android APK。
未改生产播放器/同步逻辑，未改其他五份视频或21份音频，未安装依赖。
本轮未提交、推送、上传下载站，也未安装到用户真机。

## 素材结果

| 项目 | 旧正文 v2 | 新正文 v3 |
| --- | ---: | ---: |
| 视频时长 | 73.533333秒 | 73.760000秒 |
| 精确循环长度 | 3,242,820 tick | 3,252,816 tick |
| 音轨长度 | 3,241,984 tick | 3,252,816 tick |
| 帧率 / 帧数 | 30fps / 2,206帧 | 25fps / 1,844帧 |
| 文件字节数 | 4,328,741 | 4,903,578 |

tick速率为44,100/秒。新正文采用H.264 High@3.1、yuv420p、856×482、
libx264 slow CRF21、faststart；AAC-LC、44.1kHz、双声道。
此次画面清理复制裁取候选的AAC包，没有再次重编码或修改声音。
上游裁取曾将连续解码后精确截取的音频编码成192kbps AAC，不能称为无损截取。

- 数字区：补边前`100,324,112,80`；二维码区：补边后`684,281,122,122`。
- 没有裁画幅、添加标题或对字幕区域套用遮罩。
- 新SHA-256：`7e0400e97d652a8182effa80dffff7a08bc1256fa8e16f4e43b3f6878cf28395`。
- revision：`video-2026-11-20-v3`。
- 默认49遍：164,821,398 tick，01:02:17.446667，比旧版多10.880秒。
- 默认98遍：324,218,202 tick，02:02:31.886667，比旧版多21.986667秒。
- 所有时间轴从manifest读取。iOS原生验证工具原来写死的时长也改为读取manifest，
  但本轮没有构建/执行iOS验证。

新旧素材不能作为同一同步流程混用；revision变化使旧运行中快照拒绝恢复。
仅媒体时长改变，不改变音频任务的N遍规则或视频任务按开始时刻追平的规则。

## 自动化素材检查

六段按当前作者工具全部重新编码、完整解码并检验。只有正文装入新版本；
其余五段的结果SHA-256与仓库旧件完全一致，未替换它们。

- 正文帧数、所有视频包PTS/时长、AAC压缩包哈希与登记候选一致。
- 视频和音轨开始时间均为0，结尾均为73.760秒。
- 压缩SSIM：0.993894（参考先施加相同去字处理，不能评价修补美观程度）。
- 底部`y=408～482`字幕区单独比较SSIM：0.993901。
- 已知图案逐帧、全画幅模板检查，阈值0.75：

| 模板 | 原候选检出帧 | 新正文检出帧 | 新正文最大相关系数 |
| --- | ---: | ---: | ---: |
| 原二维码 | 1,844 | 0 / 1,844 | 0.204046 |
| 第300帧数字图案 | 1,830 | 0 / 1,844 | 0.360908 |
| 末帧数字图案 | 11 | 0 / 1,844 | 0.412666 |

这些检查证明已知图案未再达到模板匹配阈值，不是通用OCR/二维码不存在证明。
局部插值有可能留下模糊痕迹；本轮没有人工逐帧验收或真机主观听音。
之前的切点波形证据保存在`release/video/boundary-audit-20261119/`，
不能用本轮编码检查宣称所有实际播放环境的吞音已根治。

## 代码与 Android 播放验证

- `node --test tools/video-materials/qr-treatment.test.mjs`：4/4通过。
- 作者工具`--help`、`--version`通过；命令参数保持不变，未做Windows/Linux工具验收。
- `npm test -- --runInBand`：39套、443项通过。
- `npm run typecheck:app`通过。
- `node scripts/verify-video-assets.mjs`与`git diff --check`通过。
- Jest已有的函数组件ref mock警告仍存在；Gradle仍有弃用提示，无构建失败。

Android API35模拟器`emulator-5554`，使用真实生产
`VideoProgramPlayerModule` + ExoPlayer + 打包媒体，独立包
`com.starlightplayer.videovalidation`，不覆盖正常App。

原生14场景全部通过，包括五种接缝、98遍迟到加入、片段中途偏差不seek、
边界超前/落后/跨多段纠偏、取消、窗口到期、自然结束及过期拒绝。

| 自然接缝 | 边界检查次数 | 额外纠偏次数 | 稳定播放样本最大时间差 |
| --- | ---: | ---: | ---: |
| 片头 → 礼敬 | 1 | 0 | 41.01ms |
| 礼敬 → 正文 | 1 | 0 | 100.34ms |
| 正文 → 下一遍正文 | 1 | 0 | 94.02ms |
| 正文 → 最后一遍 | 1 | 0 | 87.00ms |
| 最后一遍 → 片尾 | 1 | 0 | 94.01ms |

这些是原生位置相对任务时间轴的采样差，不是扬声器声音延迟或吞音时长。
故障注入场景故意产生大偏差，其全程最大偏差不能用于评价正常同步精度。
测试围绕接缝分别运行短窗口，**没有从头跑完49/98遍，也不是RN界面端到端测试**。

原始证据：

- `release/video/regular-cycle-replacement-20261120/encoded/encoding-evidence.json`
- 同目录上一级的`qr-audit.jsonl`、`counter-audit.jsonl`、`counter-tail-audit.jsonl`
- `release/android-video-validation/regular-recut-20261120/{events,analysis,identity}.json`
- 复现命令及源件来源见[素材说明](../../tools/video-materials/regular-recut.md)。

## Android APK

最终构建命令（JDK21、离线复用现有依赖）：

```sh
cd android
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home \
  ./gradlew :app:assembleRelease --offline --console=plain --max-workers=4
```

制品：
`release/android/StarlightPlayer-1.1-build6-video-regular-recut-20261120.apk`

- 223,861,992字节，约223.9MB / 213.5MiB。
- SHA-256：`ab7398d8161d597af165bc456ea12e1fd16b49ac3f5eff09fb66250f5c5a2f67`。
- 包名`com.starlightplayer`；保持versionName`1.1`、versionCode`6`，未另增正式发行版本。
- minSdk23，targetSdk35；arm64-v8a、armeabi-v7a、x86、x86_64。
- 正式签名v1/v2验证通过，证书与上一测试包一致：
  `4a73c8dd86b5e71e73d9317f0cdb950c876344f470c998ff815ff5e15780767b`。
- ZIP完整性通过；包内manifest、媒体README、6视频和21音频逐一与当前仓库核对一致。
- Release dex中未包含`VideoSyncProbeActivity`。

此前旧正文及旧manifest保存在
`release/video/regular-cycle-replacement-20261120/`根部，旧APK也保留。
回退必须同时恢复正文、manifest和对应时长测试，并重新构建，不能只换一个MP4。
本轮重点仍需用户用真机试听正文连续重复时的结尾和下一遍开头。
