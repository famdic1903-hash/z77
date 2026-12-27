---
title: 电视串流失败之后：一台无头手机怎么救回来的
summary: 第一天在电视上折腾到 27 帧，第二天换无头手机，从 46 帧爬到 60 帧。12-26 又升级到 Apollo + Artemis，4K60 游戏实测解码 6.19 ms、平均 57.87 帧、零丢帧——把骁龙 8 Gen 2 的超低延迟硬解打开了。
status: ongoing
started: 2026-12-05
updated: 2026-12-26
version: 6
tags: [串流, Sunshine, Moonlight, Apollo, Artemis, 无头手机, AV1, HEVC, HDR, 硬件, 实录]
verdicts:
  - date: 2026-12-05
    type: hard
    confidence: 高
    claim: 电视直连串流卡顿的瓶颈是解码算力和 WiFi 吞吐，不是分辨率。降分辨率、降码率都试过，越调越差——降码率后帧数反而从 46 掉到 39。
    basis: 电视 4K/109Mbps 实测 27.56 FPS、丢帧 75.33%、解码 101.25 ms；1080p 只到 50 FPS
  - date: 2026-12-06
    type: hard
    confidence: 高
    claim: 无头手机帧率卡在 46，不是性能不够，是拆掉 LTPO 内屏后系统读不到刷新率、把帧率锁低了；解锁帧数并设 120 后到 60。
    basis: Sunshine 日志 Minimum FPS target 从 ~30 变 ~60，实测 46 → 60
  - date: 2026-12-06
    type: hard
    confidence: 高
    claim: AV1 全面优于 HEVC，且支持 HDR。AV1 Main 10-bit 能跑 HDR（Rec.2020 + PQ），不必为 HDR 退回 HEVC。
    basis: "游戏实测日志出现 Color coding: HDR (Rec. 2020 + SMPTE 2084 PQ)；同参数对比 AV1 63.03 帧 / 解码 14.31 ms vs HEVC 56–60 帧 / 15.38 ms"
  - date: 2026-12-06
    type: hard
    confidence: 高
    claim: 静态画面约 32–35 帧不是 bug，也修不了——桌面捕获在画面不变时不产生新帧，min_fps_factor 只调编码目标下限。之前记录的"静态 60 帧"是误判（当时屏幕上有动态内容）。
    basis: 同一静态画面 A/B 实测：AV1 32.5/34.4/32.5，HEVC 34.97
  - date: 2026-12-06
    type: hard
    confidence: 高
    claim: 游戏场景 14 分钟实测：平均 60.31 帧、41/42 个样本 ≥59 帧、丢帧 0%、网络延迟平均 3.1 ms。
    basis: 浮层 OCR 连续采样 42 次
  - date: 2026-12-26
    type: hard
    confidence: 高
    claim: 升级 Apollo v0.4.6 + Artemis、开启骁龙超低延迟硬解后，4K60 游戏实测平均解码 6.19 ms（最低 5.39 / 最高 7.48），18 组采样零丢帧（0.00%）；主机 4.82 ms + 网络 3.39 ms + 解码 6.19 ms 三项相加约 14.40 ms，低于 60Hz 一帧 16.67 ms。
    basis: 12-26 23:22:31–23:25:43 每 10 秒 1 张共 18 组浮层采样；解码器 c2.qti.hevc.decoder.low_latency；平均帧率 57.87（峰值 60.22）
openQuestions:
  - q: 瑞昱 8R710 的 4K HEVC 解码能力到底如何？
    why: 没查芯片规格，也没单独验证，直接换方案绕过去了。欢迎查过的人留言。
  - q: 用虚拟显示器能不能跑 120Hz？
    why: 主机显示器不上报 120Hz，虚拟显示器也许能绕开，但没测；显卡跑不满 120 帧，测了也没意义。
  - q: 虚拟显示器 + 真 HDR 什么时候能一起打通？
    why: "10-bit HEVC 管线已通（Client dynamicRange: 1），但主机仍复制 SDR 物理主屏（Display is HDR: false）；双实体屏 + 虚拟屏拓扑配置还没做。"
---

<h2>起点</h2>

<p>75 寸电视挂在客厅，PC 在书房。想躺着玩 4K 游戏，最省事的办法是让电视自己连 PC——电视上装 Moonlight，PC 上跑 Sunshine。</p>

<p>这事看起来半小时能搞定。实际花了两天。</p>

<h2>实施条件</h2>

<p>先说清楚环境，不然下面的数据没法复现。</p>

<table>
  <tr><th>环节</th><th>具体配置</th></tr>
  <tr><td>PC（串流服务端）</td><td>AMD Ryzen 7 9700X · RTX 4070 Ti SUPER · ASUS B650M-PLUS · 32 GB DDR5 · 星璨 1000W</td></tr>
  <tr><td>手机（串流客户端）</td><td>三星 Galaxy Z Flip5（SM-F731U），骁龙 8 Gen 2，<b>无头改机</b>（内屏已拆），外接散热风扇</td></tr>
  <tr><td>电视（显示端）</td><td>酷开 75K6 Ultra（75P8F），75 寸 Mini LED 2304 分区，4000 尼特，144Hz 面板，<b>百兆网口</b>，瑞昱 8R710 机芯</td></tr>
  <tr><td>主路由</td><td>小米 6500 Pro</td></tr>
  <tr><td>副路由</td><td>红米 AX6000，与主路由<b>有线 Mesh 回程</b></td></tr>
  <tr><td>显示器（主机侧）</td><td>Redmi 27 NU</td></tr>
</table>

<h3>网络拓扑</h3>

<pre><code>PC（有线）──── 副路由 红米 AX6000 ──── 主路由 小米 6500 Pro
                    │  (有线 Mesh 回程)
                    │  无线
                    ▼
                 电视（酷开）</code></pre>

<p>三个关键点：</p>

<ul>
  <li><b>PC 走有线接副路由</b>，不是接主路由——上行要稳，WiFi 会引入抖动；</li>
  <li><b>电视无线接副路由</b>。副路由是红米 AX6000（WiFi 6），这解释了后面电视为什么扛不住 109 Mbps；</li>
  <li><b>手机走 WiFi 6E</b>，帧率能上 60 靠的就是这一条。</li>
</ul>

<h2>第一天（12-05）：电视怎么调都不行</h2>

<p>电视上装 Moonlight 客户端，PC 上跑 Sunshine，连上跑 4K。性能浮层给出第一组数：</p>

<table>
  <tr><th>指标</th><th>电视直连</th></tr>
  <tr><td>分辨率 / 码率</td><td>3840×2160 / 109 Mbps</td></tr>
  <tr><td>帧数</td><td>27.56 FPS</td></tr>
  <tr><td>丢帧率</td><td>75.33%</td></tr>
  <tr><td>解码时间</td><td>101.25 ms</td></tr>
</table>

<p>画面糊、卡、满屏马赛克。第一反应是画质开太高，于是开始降。</p>

<p><b>降分辨率</b>：4K → 1440p → 1080p。帧数从 46 涨到 50，就 4 帧。<b>像素砍到四分之一，帧数几乎没动</b>——这条路走不通。</p>

<p><b>降码率</b>：149 → 109 Mbps，帧数反而从 46 掉到 39。</p>

<p><b>再试电视的 60 Mbps 档</b>：帧数 29.76，解码时间 134.23 ms——比 109 Mbps 时还慢。</p>

<p>结论：电视端的 4K HEVC 解码要 101–134 ms，而 60 帧的帧间隔只有 16.7 ms——<b>每显示一帧，后面已经积压了六七帧</b>。</p>

<p class="log-note">这里要说清楚一处<b>不严谨</b>：电视用的是瑞昱 8R710 机芯，我怀疑是这颗 SoC 的 HEVC 解码能力不够，但<b>没有查过它的规格，也没有单独验证过</b>。当时试完分辨率、码率两条路都没救，就直接换方案了。如果谁查过 8R710 的 4K HEVC 解码性能，欢迎留言补上。</p>

<h2>转折：想起一台碎屏手机</h2>

<p>第二天晚上，突然想起柜子里有一台屏幕坏掉的三星 Z Flip5（SM-F731U，骁龙 8 Gen 2）。之前拆了内屏改成"无头盒子"，一直吃灰。</p>

<p>它有两个正好对症的能力：</p>

<ul>
  <li><b>WiFi 6E</b>——电视的 WiFi 6 实测扛不住 109 Mbps；</li>
  <li><b>USB-C DP Alt Mode</b>——能直接输出 4K60，不需要 DeX。</li>
</ul>

<p>链路改成：PC →（Sunshine，NVENC）→ WiFi 6E → Flip5 → USB-C 转 HDMI → 电视。电视从此只当显示器。</p>

<h2>第一个坑：接上只有 46 帧</h2>

<p>画面出来了，但帧数卡在 40–46。我第一反应是"旧手机性能不够"。</p>

<p>助手说先看 Sunshine 的日志：</p>

<blockquote>Minimum FPS target ~30fps</blockquote>

<p>推流端认为客户端只能吃 30 帧，于是按低帧率在发。往上追，原因：<b>Flip5 的内屏是 LTPO 自适应屏，拔掉内屏排线后系统读不到刷新率反馈，把帧率锁在了低档。</b></p>

<p>解法：</p>

<ol>
  <li>Moonlight → 高级设置 → <b>解锁所有可用帧数</b>（不勾这个，120 帧选项根本不出现）；</li>
  <li>视频帧数设成 <b>120</b>。</li>
</ol>

<p>改完日志变成 <code>Minimum FPS target ~60fps</code>，实测从 46 直接跳到 60。</p>

<p class="log-note">这个坑是助手解决的：<b>不是"手机算不动"，是手机在"以为自己只有 30 帧"的状态下工作。</b></p>

<h2>第二个坑：左边一条 94 像素的黑边</h2>

<p>帧数上去了，但电视左侧有一条黑竖条，画面整体偏右。第一反应还是分辨率没设对。</p>

<p>这次卡住了。我和助手都在"分辨率/电视显示模式"这个方向上试，没结果。</p>

<p>后来我<b>自己去网上翻</b>，看到有人提"三星的相机挖孔区域会被系统遮挡，横屏时跑到左边"。把这条线索丢给助手，让它用 adb 验证：</p>

<blockquote>dumpsys window → mAppBounds = Rect(94, 0 - 1920, 1035)</blockquote>

<p>那个 <b>94</b> 就是答案：应用的可绘制区域从横向第 94 像素才开始，系统主动切掉了左边一条。</p>

<p>解法：<b>设置 → 显示 → 相机图案 → 往下滑到应用列表 → 找到 Moonlight → 选「显示相机图案」</b>。</p>

<p class="log-note">操作陷阱：页面上半部分是两张示意图卡，<b>点卡片不生效</b>，必须滑到应用列表，按字母序找到 Moonlight 点进去改。</p>

<h2>第三个坑：分辨率怎么改</h2>

<p>黑边解决后，还差最后一步：把输出分辨率对齐到 3840×2160。</p>

<p>先用 adb 手改：<code>wm size 3840x2160</code> 配 <code>wm density 420</code>，结果部分界面布局错乱，只能用 <code>wm size reset</code> / <code>wm density reset</code> 还原。</p>

<p>卖家预装了 <b>SecondScreen</b>，一键选 4K 就行。<b>能用图形工具就别手改系统参数。</b></p>

<h2>第二轮（12-06 下午）：从"能跑"到"跑稳"</h2>

<h3>实验一：码率能推多高</h3>

<p>滑块右推到顶，停在 <b>150 Mbps</b>——客户端版本允许的上限。</p>

<table>
  <tr><th>采样时点</th><th>帧数</th><th>丢帧</th><th>网络延迟</th></tr>
  <tr><td>刚连上</td><td>34.7</td><td>0%</td><td>4 ms</td></tr>
  <tr><td>约 40 秒</td><td>47.9</td><td>0%</td><td>3 ms（抖动大）</td></tr>
  <tr><td>约 90 秒</td><td>56.7</td><td>0%</td><td>5 ms（抖动 4 ms）</td></tr>
</table>

<p>对比 109 Mbps：<b>58–60 帧、抖动 1 ms</b>。150 Mbps 已经踩在 WiFi 链路的吞吐临界区：不丢包，但靠"少发帧"维持。</p>

<p><b>结论：150 是给复杂画面留的余量，日常 109–120 更稳。</b></p>

<h3>实验二：静止画面只有 30 多帧</h3>

<p>看文档、看网页时帧数掉到 30 出头；一播视频、一玩游戏，立刻回 60。</p>

<p>一开始以为是 <code>min_fps_factor</code>（Sunshine 的省带宽参数，默认 2，即 60÷2=30）。改成 1 之后，确实看到过 60——<b>但那是误判</b>。</p>

<p>同一静态画面做 A/B 实测（min_fps_factor 已经是 1）：</p>

<table>
  <tr><th>编码器</th><th>静态帧数</th></tr>
  <tr><td>AV1</td><td>32.5 / 34.4 / 32.5</td></tr>
  <tr><td>HEVC</td><td>34.97</td></tr>
</table>

<p>两者一致，约 32–35 帧。<b>min_fps_factor 只调整编码器的目标下限；桌面捕获在画面不变时不产生新帧，没法凭空补足 60。</b>之前那次"静态 60"，是因为当时屏幕上有聊天窗口滚动和文字实时输出，属于动态内容。</p>

<p><b>实际影响：无。</b>画面本身没变化，35 帧和 60 帧观感相同；一有鼠标移动、滚动、视频播放，立刻回 60。</p>

<h3>实验三：换 AV1</h3>

<table>
  <tr><th>指标</th><th>HEVC</th><th>AV1</th></tr>
  <tr><td>客户端解码器</td><td>c2.qti.hevc.decoder</td><td>c2.qti.av1.decoder.low_latency</td></tr>
  <tr><td>帧数</td><td>56–60</td><td><b>63.03</b></td></tr>
  <tr><td>丢帧</td><td>0%</td><td>0%</td></tr>
  <tr><td>网络延迟</td><td>4 ms</td><td><b>3 ms</b></td></tr>
  <tr><td>解码时间</td><td>15.38 ms</td><td><b>14.31 ms</b></td></tr>
</table>

<p>三项不劣化、两项变好，没有代价。骁龙 8 Gen 2 对 AV1 有专用硬解，NVENC 的 AV1 压缩效率也更高。</p>

<p><b>顺带纠正一个旧说法</b>：Moonlight 提示"HDR 需要 HEVC Main 10"，是过时文案。AV1 Main 10-bit 同样支持 HDR——最终配置的日志里明确出现 <code>Color coding: HDR (Rec. 2020 + SMPTE 2084 PQ)</code>。<b>不必为了 HDR 退回 HEVC。</b></p>

<p>另一个排除项：<b>AV1 不支持 4:4:4</b>（NVENC 报 <code>doesn't support YUV444 encode</code>），4:4:4 只能配 HEVC。<b>AV1 + 4:2:0 + 10-bit 是最优组合。</b></p>

<h3>实验四：120Hz 到底行不行</h3>

<p>不行，两头都堵。主机侧枚举 108 个显示模式：</p>

<pre><code>4K 可用：30, 60
1080p 可用：50, 59, 60, 75
120Hz 及以上：0 个</code></pre>

<p>显示器 Redmi 27 NU 不上报 120Hz。手机侧 4K 最高 60Hz，120Hz 只在 1080p 可用。</p>

<p>要跑 120Hz，得同时满足"主机输出 1080p120 + 手机输出 1080p120"，当前一条都不具备。<b>4K120 物理上不存在——USB-C DP Alt Mode 输出上限即 4K60。</b></p>

<p>还有个没测的可能：<b>虚拟显示器</b>。如果主机侧挂虚拟显示器强制输出 120Hz，也许能绕开"Redmi 27 NU 不上报 120Hz"。但只是猜测，而且显卡跑不满 120 帧，测了也没意义。哪天换了 5080 / 6080、显示器还没换，再回来补。</p>

<h2>游戏实测（14 分钟）</h2>

<p>方案跑通后，进游戏跑了 14 分钟，用浮层 OCR 连续采样 42 次：</p>

<table>
  <tr><th>指标</th><th>结果</th></tr>
  <tr><td>帧率</td><td>平均 <b>60.31</b>，42 个样本里 41 个 ≥59</td></tr>
  <tr><td>丢帧</td><td>全程 <b>0.00%</b></td></tr>
  <tr><td>网络延迟</td><td>平均 3.1 ms，最高 5 ms</td></tr>
  <tr><td>编码器</td><td>av1_nvenc，10-bit，HDR（Rec.2020 + PQ）</td></tr>
</table>

<p>这是整件事唯一一次"连续跑"的数据，比单次截图可靠。4K60 在这一套硬件上是站得住的。</p>

<h2>2026-12-26：Sunshine + Moonlight → Apollo + Artemis</h2>

<p>12-06 这套已经稳定：4K60、零丢帧。但骁龙 8 Gen 2 还有一项能力没用上——高通给 8 Gen 2 / 8 Gen 3 / 8 Elite 准备的「超低延迟硬解」。原版 Moonlight 没有这个开关，换到 Apollo（服务端 v0.4.6）+ Artemis（客户端，com.limelight.noir）之后才有。</p>

<p>接收端还是那台美版三星 Z Flip5（SM-F731U，骁龙 8 Gen 2），这次加上了 Projectivy Launcher，界面像个原生电视盒子；书房 PC 日常还是双实体屏扩展布局（含 Redmi 27 NU）。目标是：把 4K60 的解码压到最低，同时为后面的虚拟显示器 + 真 HDR 铺路。</p>

<h3>服务端与客户端改了什么</h3>

<p><b>PC 端 Apollo v0.4.6</b></p>

<ul>
  <li>初始化 Web 管理后台（https://localhost:47990）的账号密码与 PIN 配对，状态文件是 sunshine_state.json；</li>
  <li>原配置备份到 <code>apollo_upgrade_backup\apollo_config_bak\</code>；</li>
  <li>sunshine.conf：<code>locale = zh</code>，新增 <code>min_fps_factor = 1</code>；</li>
  <li>apps.json：Desktop 项预埋 <code>"virtual-display": true</code>，为后续虚拟屏自动切换铺路；</li>
  <li>桌面建了「开启Apollo」「Apollo管理后台」快捷方式；</li>
  <li><b>留后路</b>：原版 Sunshine 保持手动停止，Flip5 上的原版 Moonlight 暂不卸载——等 HDR 彻底调稳再清理。</li>
</ul>

<p><b>客户端 Artemis 参数</b></p>

<table>
  <tr><th>设置项</th><th>初始默认</th><th>调优后</th><th>说明</th></tr>
  <tr><td>视频分辨率</td><td>720p</td><td>4K（3840×2160）</td><td>像素量翻 9 倍</td></tr>
  <tr><td>解锁所有可用帧数</td><td>OFF</td><td>ON</td><td>解锁 60/90/120 FPS</td></tr>
  <tr><td>视频帧数</td><td>60 FPS</td><td>60 FPS</td><td>匹配客厅电视的 4K60</td></tr>
  <tr><td>视频码率</td><td>80.0 Mbps</td><td>106.5 Mbps</td><td>满足高动态 4K 画面</td></tr>
  <tr><td>超低延迟（实验性）</td><td>OFF</td><td>ON</td><td>针对骁龙 8 Gen 2 / 8 Gen 3 / 8 Elite 的低延迟硬解</td></tr>
  <tr><td>启用 HDR（实验性）</td><td>OFF</td><td>ON</td><td>10-bit 管线已打通</td></tr>
  <tr><td>启用性能信息</td><td>OFF</td><td>ON</td><td>左上角实时浮层监控</td></tr>
  <tr><td>使用虚拟显示器</td><td>OFF</td><td>OFF（暂缓）</td><td>本次不动书房物理双屏布局</td></tr>
</table>

<h3>实测对比（历史基线与本次三阶段）</h3>

<table>
  <tr><th>测试阶段</th><th>分辨率与场景</th><th>实测帧率</th><th>平均解码时间</th><th>平均网络延迟（抖动）</th><th>主机处理延迟</th><th>网络丢帧</th></tr>
  <tr><td>改造前：原版 Moonlight</td><td>历史基线</td><td>—</td><td><b>14.31 ms</b></td><td>—</td><td>—</td><td>—</td></tr>
  <tr><td>Artemis 默认参数</td><td>720p 静态桌面（超低延迟关）</td><td>20.22 FPS</td><td>10.74 ms</td><td>4 ms（1 ms）</td><td>1.4 ms</td><td>0.00%</td></tr>
  <tr><td>Artemis 调优后（静态）</td><td>4K 10-bit 静态桌面（超低延迟开）</td><td>17.98 FPS</td><td>9.73 ms</td><td>3 ms（0 ms）</td><td>3.0 ms</td><td>0.00%</td></tr>
  <tr><td><b>Artemis 4K60 游戏实战</b></td><td><b>4K 10-bit 动态游戏</b>（18 组 10 秒间隔，23:22:31–23:25:43）</td><td><b>平均 57.87 FPS（峰值 60.22）</b></td><td><b>6.19 ms（最低 5.39 / 最高 7.48）</b></td><td><b>3.39 ms（抖动 1.06 ms）</b></td><td><b>4.82 ms</b></td><td><b>0.00%（全程零丢帧）</b></td></tr>
</table>

<p class="log-note">读表说明：① 原版 Moonlight 的 14.31 ms 来自 12-06 的 AV1 测试，和现在的 HEVC / Artemis 不是同条件对照，只作历史参照；② 720p 默认那组来自 12-26 23:08 的延迟报告；③ 4K 静态那组来自 12-26 23:17 的测试截图 artemis_latency_tuned.png 与对应时段的 Apollo sunshine.log；④ 编码器是 hevc_nvenc（HEVC P1 async 10-bit two-pass rfi，Color depth: 10-bit），解码器是 c2.qti.hevc.decoder.low_latency。</p>

<h3>18 组游戏采样说了什么</h3>

<p>23:22:31 到 23:25:43，每 10 秒一张浮层截图，共 18 组，设置是 4K、HEVC + 低延迟解码器：</p>

<ul>
  <li>帧率：平均 57.87 FPS，峰值 60.22；18 组里 17 组都在 60 附近，去掉第 9 组后其余 17 组平均 59.24 FPS；</li>
  <li>第 9 组 34.47 FPS、带宽同步掉到 5.52 MB/s——是过场/低变化画面在按需降频，下一组马上回到 60.07 FPS；</li>
  <li>平均解码 6.19 ms（最低 5.39 / 最高 7.48）；</li>
  <li>平均网络延迟 3.39 ms（平均抖动 1.06 ms）；</li>
  <li>主机处理延迟平均 4.82 ms；</li>
  <li>丢帧：每张都是 0.00%；</li>
  <li>带宽：高动态画面的采样值在 10.17–12.38 MB/s，约 81.4–99.0 Mbps。</li>
</ul>

<p><b>同比看，解码耗时接近腰斩：</b>从原版 Moonlight 的 14.31 ms 降到 4K60 满帧下的 6.19 ms（最好 5.39）。分辨率从 720p 拉到 4K、还上了 10-bit，开了高通超低延迟后解码反而更快——不是手机变强了，是硬件本来就能做、之前没被打开。</p>

<p><b>三段相加：</b>主机编码 4.82 ms + 网络 3.39 ms + 客户端解码 6.19 ms ≈ <b>14.40 ms</b>，低于 60Hz 单帧 16.67 ms。手柄操作很跟手。需要说明：这是三项平均值相加，不含显示输出与手柄输入本身的延迟，不等于标准的输入到显示总延迟。</p>

<h3>折腾中顺带搞清的 4 件事</h3>

<p><b>1. 为什么静止桌面只有 ~18–20 FPS？</b><br>
不是配置失效或卡顿。Windows 底层的 DXGI Desktop Duplication 只在画面像素变化时才输出新帧；静止网页/输入框的场景下，编码端按需降频省算力和带宽，<code>min_fps_factor = 1</code> 已经到官方可调极限。测真实延迟得在视频或游戏等动态画面下看。</p>

<p><b>2. 10-bit 管线通了，为什么还不是真 HDR？</b><br>
Apollo 日志里已经有 <code>Client dynamicRange: 1</code>，也成功创建了 10-bit HEVC 编码器；但 <code>Display is HDR: false</code>——现在复制的还是书房的 SDR 物理主屏，还没切到支持 HDR 的虚拟显示器。</p>

<p><b>3. 双实体屏 PC 用虚拟显示器，别按 Win + P。</b><br>
单屏电脑接上虚拟屏可以 Win + P 选「仅第二屏幕」；双实体屏接上虚拟屏后会变成 3 块屏，Win + P 只会切到第二块物理屏。正确做法：第一次连上虚拟屏后，在 Windows「显示设置」里把虚拟屏（屏幕 3）设为 4K60 + 开 HDR，再把两块物理屏分别设为「断开此显示器的连接」。设一次后 Windows 会记住拓扑：之后串流自动熄掉书房双屏，退出自动恢复。</p>

<p><b>4. 手机改盒子能不能刷原生电视系统？</b><br>
美版 SM-F731U 的 Bootloader 锁死，也没有成熟的 Android TV ROM；强刷会丢掉骁龙 8 Gen 2 的硬件低延迟解码和 HDMI 驱动。现在 Flip5 + Projectivy Launcher + Artemis 这套界面体验已经接近原生电视，4K60 解码算力还明显领先市面上大多数原生电视盒子。</p>

<h3>后续待办</h3>

<ul>
  <li>择日完成「双实体屏 + Apollo 虚拟屏 + Win10 真 HDR」的一次性拓扑配置；</li>
  <li>真 HDR 稳定后，彻底卸载 PC 端原版 Sunshine 和 Flip5 端原版 Moonlight 及旧脚本。</li>
</ul>

<h2>纠正记录：我推翻了自己两条</h2>

<table>
  <tr><th>旧结论</th><th>实际</th></tr>
  <tr><td>改 AV1 导致静态锁不住 60</td><td>AV1 与 HEVC 静态表现一致，都约 35 帧</td></tr>
  <tr><td>min_fps_factor=1 能让静态 60</td><td>不能；只在有动态内容时有效，静态帧数取决于画面变不变</td></tr>
  <tr><td>HDR 必须用 HEVC</td><td>AV1 同样支持 HDR</td></tr>
  <tr><td>150 Mbps 越高越好</td><td>150 不稳，109–120 更稳</td></tr>
</table>

<p class="log-note">这四条都是同一天内推翻的。教训很直接：<b>看到一次"60 帧"，不等于这个状态下能稳定 60 帧</b>——当时屏幕上正好有滚动内容，就把它当成了静态基线。</p>

<h2>配置留档</h2>

<h3>现在（2026-12-26）：Apollo + Artemis</h3>

<table>
  <tr><th>项</th><th>值</th></tr>
  <tr><td>服务端</td><td>Apollo v0.4.6；sunshine.conf：<code>locale = zh</code>、<code>min_fps_factor = 1</code>；apps.json 的 Desktop 项带 <code>"virtual-display": true</code></td></tr>
  <tr><td>客户端</td><td>Artemis（com.limelight.noir）</td></tr>
  <tr><td>视频分辨率 / 帧数</td><td>4K（3840×2160）/ 60 FPS（已开「解锁所有可用帧数」）</td></tr>
  <tr><td>视频码率</td><td>106.5 Mbps</td></tr>
  <tr><td>超低延迟（实验性）</td><td>开</td></tr>
  <tr><td>启用 HDR（实验性）</td><td>开</td></tr>
  <tr><td>启用性能信息</td><td>开</td></tr>
  <tr><td>使用虚拟显示器</td><td>暂缓（OFF）</td></tr>
</table>

<h3>上一阶段（2026-12-06）：Sunshine + Moonlight（留作对照）</h3>

<p>手机端 Moonlight：4K（3840×2160）、120 FPS（配合「解锁所有可用帧数」）、150 Mbps（滑块上限）、视频帧速调节「优先最低延迟」、首选 AV1（实验性）、启用 HDR 开。</p>

<p>PC 端 Sunshine：<code>min_fps_factor = 1</code>。</p>

<p>手机系统：<code>设置 → 显示 → 相机图案 → Moonlight → 显示相机图案</code>。</p>

<h2>运维：启停与测量</h2>

<p class="log-note">2026-12-26 升级 Apollo 后，Apollo 有自己的桌面快捷方式「开启Apollo」「Apollo管理后台」；下面这套 <code>sc query SunshineService</code> / 端口检查对应的是原版 Sunshine（现在手动停止、留作退路）。</p>

<h3>服务启停</h3>

<p>原来桌面的快捷方式直接指向 <code>sc.exe start</code>，<b>没有管理员权限会一闪而过</b>。现在改成自动提权脚本，执行后窗口停留、显示服务状态与端口：</p>

<pre><code>K:\workdata\生程序\stream控制\开启串流.cmd
K:\workdata\生程序\stream控制\关闭串流.cmd</code></pre>

<p>手动自检：</p>

<pre><code>sc query SunshineService          → STATE 应为 RUNNING
netstat -ano | findstr 47984      → 应有 LISTENING</code></pre>

<h3>测量方法</h3>

<p>用浮层 OCR 脚本定时截手机屏幕、裁剪左上角浮层、Windows OCR 读数、写 CSV：</p>

<pre><code>powershell -NoProfile -File 串流浮层监控.ps1 -IntervalSeconds 20 -OutFile &lt;csv路径&gt;</code></pre>

<p>能读帧数、丢帧%、网络延迟、抖动、解码时间；<b>解码时间偶尔读不到</b>（OCR 把数值和标签拆到两行），其余稳定。前提是浮层必须开着。</p>

<p><b>已废弃的测量方法</b>（走过弯路）：</p>

<table>
  <tr><th>方法</th><th>为什么不行</th></tr>
  <tr><td><code>dumpsys gfxinfo</code></td><td>视频走 SurfaceView，不计入应用帧</td></tr>
  <tr><td><code>SurfaceFlinger --timestats</code></td><td>每次会话新建图层，容易匹配到旧会话残留</td></tr>
  <tr><td><code>SurfaceFlinger --latency</code></td><td>128 帧环形缓冲，3 秒窗口会把 60 帧截成 42.7</td></tr>
</table>

<h2>已知限制与不做的事</h2>

<ol>
  <li><b>静态画面约 18–20 FPS（Apollo/Artemis 下）</b>——不是故障，见上文 DXGI 说明；12-06 的 Moonlight 是 32–35 帧，同样原因；</li>
  <li><b>4K120 不可得</b>——受主机输出和 USB-C 输出双重限制；</li>
  <li><b>HDR 还没真正通</b>——Apollo 已能创建 10-bit HEVC 编码器且 <code>Client dynamicRange: 1</code>，但主机仍在复制 SDR 物理主屏（<code>Display is HDR: false</code>），要等虚拟显示器 + 虚拟屏开 HDR；Win10 没有 Win11 那种显眼开关，显示器不支持 HDR 时整块选项会消失；</li>
  <li><b>不要升级手机系统</b>（卖家明示）；</li>
  <li><b>不要关闭蓝牙、不要用其他设备连鼠标</b>——会失去对盒子的控制；</li>
  <li><b>不要用 <code>wm size</code> 改分辨率</b>，用预装的 SecondScreen。</li>
</ol>

<h2>复盘</h2>

<p>三个坑指向三个错误方向：</p>

<table>
  <tr><th>症状</th><th>我以为是</th><th>实际是</th></tr>
  <tr><td>27 帧、满屏马赛克</td><td>分辨率/码率太高</td><td>电视解码跟不上（芯片未验证）</td></tr>
  <tr><td>卡在 46 帧上不去</td><td>旧手机性能不足</td><td>系统以为自己只有 30 帧</td></tr>
  <tr><td>左侧一条黑边</td><td>分辨率没对齐</td><td>挖孔区域被系统遮挡</td></tr>
</table>

<p>三个症状都指向"能力不足"，实际都是<b>设备对自身状态的认知出了问题</b>：电视不觉得自己弱，手机不觉得自己是 120 帧的屏，系统不觉得自己那块屏没有挖孔。</p>

<p>参数是给知道自己状态的设备准备的。</p>

<p>12-26 的 Apollo/Artemis 升级又印证了一次：同一个骁龙 8 Gen 2，把「超低延迟硬解」打开，4K60 满帧下解码从 14.31 ms 降到 6.19 ms——不是硬件变了，是客户端没开那个开关。</p>

<p class="meta">数据说明：帧数、丢帧、解码时间来自 Moonlight / Artemis 性能浮层（部分由 OCR 脚本连续采样）；12-06 游戏实测为 14 分钟 42 个样本；12-26 为 18 组 10 秒间隔采样，4K 静态数据来自 23:17 测试截图与对应时段的 Apollo sunshine.log；时间线按实际发生顺序整理（12-05 电视方案，12-06 无头方案与两轮调优，12-26 升级 Apollo + Artemis）。</p>
