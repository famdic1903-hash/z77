---
title: 电视串流失败之后：一台无头手机怎么救回来的
summary: 第一天在电视上折腾到 27 帧，第二天换无头手机，从 46 帧爬到 60 帧。最后进游戏实测 14 分钟：平均 60.31 帧、零丢帧、AV1 + HDR。中间推翻了自己两个结论。
status: frozen
started: 2026-12-05
updated: 2026-12-06
version: 5
tags: [串流, Sunshine, Moonlight, 无头手机, AV1, HDR, 硬件, 实录]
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
openQuestions:
  - q: 瑞昱 8R710 的 4K HEVC 解码能力到底如何？
    why: 没查芯片规格，也没单独验证，直接换方案绕过去了。欢迎查过的人留言。
  - q: 用虚拟显示器能不能跑 120Hz？
    why: 主机显示器不上报 120Hz，虚拟显示器也许能绕开，但没测；显卡跑不满 120 帧，测了也没意义。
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

<h2>纠正记录：我推翻了自己两条</h2>

<table>
  <tr><th>旧结论</th><th>实际</th></tr>
  <tr><td>改 AV1 导致静态锁不住 60</td><td>AV1 与 HEVC 静态表现一致，都约 35 帧</td></tr>
  <tr><td>min_fps_factor=1 能让静态 60</td><td>不能；只在有动态内容时有效，静态帧数取决于画面变不变</td></tr>
  <tr><td>HDR 必须用 HEVC</td><td>AV1 同样支持 HDR</td></tr>
  <tr><td>150 Mbps 越高越好</td><td>150 不稳，109–120 更稳</td></tr>
</table>

<p class="log-note">这四条都是同一天内推翻的。教训很直接：<b>看到一次"60 帧"，不等于这个状态下能稳定 60 帧</b>——当时屏幕上正好有滚动内容，就把它当成了静态基线。</p>

<h2>最终配置（可直接照抄）</h2>

<h3>手机端 Moonlight</h3>

<table>
  <tr><th>项</th><th>值</th></tr>
  <tr><td>视频分辨率</td><td>4K（3840×2160）</td></tr>
  <tr><td>视频帧数</td><td>120 FPS（配合「解锁所有可用帧数」）</td></tr>
  <tr><td>视频码率</td><td>150 Mbps（滑块上限）</td></tr>
  <tr><td>视频帧速调节</td><td>优先最低延迟</td></tr>
  <tr><td>编解码器</td><td>首选 AV1（实验性）</td></tr>
  <tr><td>启用 HDR</td><td>开</td></tr>
</table>

<h3>PC 端 Sunshine</h3>

<pre><code>min_fps_factor = 1</code></pre>

<h3>手机系统</h3>

<pre><code>设置 → 显示 → 相机图案 → Moonlight → 显示相机图案</code></pre>

<h2>运维：启停与测量</h2>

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
  <li><b>静态约 35 帧</b>——不用处理，没有观感差异；</li>
  <li><b>4K120 不可得</b>——受主机输出和 USB-C 输出双重限制；</li>
  <li><b>主机 HDR 需手动开</b>（设置 → 系统 → 屏幕 → 显示器 1 → Windows HD Color），Win10 没有 Win11 那种显眼开关，显示器不支持 HDR 时整块选项会消失；</li>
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

<p class="meta">数据说明：帧数、丢帧、解码时间来自 Moonlight 性能浮层（部分由 OCR 脚本连续采样）；游戏实测为 14 分钟 42 个样本；时间线按实际发生顺序整理（12-05 电视方案，12-06 无头方案、两轮调优与定稿）。</p>
