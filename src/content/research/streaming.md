---
title: 电视串流失败之后：一台无头手机怎么救回来的（两天实录）
summary: 第一天在电视上折腾到 27 帧，第二天换无头手机，又从 46 帧爬到 60 帧。中间修了三个坑，最后换 AV1、锁静态帧率，把 4K60 跑稳——但游戏还没实测。
status: ongoing
started: 2026-12-05
updated: 2026-12-06
version: 4
tags: [串流, Sunshine, Moonlight, 无头手机, AV1, 硬件, 实录]
verdicts:
  - date: 2026-12-05
    type: hard
    confidence: 高
    claim: 电视直连串流卡顿的瓶颈是解码算力和 WiFi 吞吐，不是分辨率。降分辨率、降码率都试过，越调越差——降码率后帧数反而从 46 掉到 39。
    basis: 电视 4K/109Mbps 实测 27.56 FPS、丢帧 75.33%、解码 101.25 ms；1080p 只到 50 FPS；60 Mbps 时解码 134.23 ms
  - date: 2026-12-06
    type: hard
    confidence: 高
    claim: 无头手机帧率卡在 46，不是性能不够，是拆掉 LTPO 内屏后系统读不到刷新率、把帧率锁低了；解锁帧数并设 120 后到 60。
    basis: Sunshine 日志 Minimum FPS target 从 ~30 变 ~60，实测 46 → 60
  - date: 2026-12-06
    type: hard
    confidence: 高
    claim: 静止画面掉到 30 帧不是故障，是 Sunshine 的省带宽设计（min_fps_factor 默认 2，即 60÷2）；改成 1 后静态也满 60，带宽几乎不涨。
    basis: 改前静态 38.1 帧，改后 60.10 帧；静态上行实测 26.1 Mbps（约为 150 上限的 17%）
  - date: 2026-12-06
    type: hard
    confidence: 高
    claim: AV1 全面优于 HEVC——帧数 63.03 vs 56–60、延迟 3 ms vs 4 ms、解码 14.31 ms vs 15.38 ms，且无代价。原因是骁龙 8 Gen 2 有 AV1 专用硬解、NVENC 的 AV1 压缩效率更高。
    basis: 同参数 4K/150Mbps 对比，客户端解码器 c2.qti.av1.decoder vs c2.qti.hevc.decoder
  - date: 2026-12-06
    type: hard
    confidence: 高
    claim: 4K 120Hz 在这套硬件上不存在——主机侧没有任何 120Hz 模式，手机 DP Alt Mode 的 4K 输出上限就是 60Hz，120Hz 只在 1080p 可用。
    basis: Windows EnumDisplaySettings 枚举 108 个模式，4K 仅 30/60；手机 HDMI 输出 4K 最高 60Hz
openQuestions:
  - q: 游戏实测的延迟和手感到底怎样？
    why: 跑通了桌面和视频，还没进游戏，输入延迟和转视角没测。
  - q: 150 Mbps 与 109 Mbps 的观感差别值不值？
    why: 150 能跑但帧数爬升慢、抖动翻倍，实际差别可能看不出来，没做盲测。
  - q: 连续跑三小时会不会过热降频？
    why: 散热风扇是后加的，没有长时间数据。
---

<h2>起点</h2>

<p>75 寸电视挂在客厅，PC 在书房。想躺着玩 4K 游戏，最省事的办法是让电视自己连 PC——串流客户端电视上有，Sunshine 装 PC 上就行。</p>

<p>这事看起来半小时能搞定。实际花了两天。</p>

<h2>实施条件</h2>

<p>先说清楚环境，不然下面的数据没法复现。</p>

<table>
  <tr><th>环节</th><th>具体配置</th></tr>
  <tr><td>PC（串流服务端）</td><td>AMD Ryzen 7 9700X · RTX 4070 Ti SUPER · ASUS B650M-PLUS · 32 GB DDR5 · 星璨 1000W</td></tr>
  <tr><td>手机（串流客户端）</td><td>三星 Galaxy Z Flip5（SM-F731U），骁龙 8 Gen 2，<b>无头改机</b>（内屏已拆），外接散热风扇</td></tr>
  <tr><td>电视（显示端）</td><td>酷开 75K6 Ultra（75P8F），75 寸 Mini LED 2304 分区，4000 尼特，144Hz 面板，<b>百兆网口</b></td></tr>
  <tr><td>主路由</td><td>小米 6500 Pro</td></tr>
  <tr><td>副路由</td><td>红米 AX6000，与主路由<b>有线 Mesh 回程</b></td></tr>
  <tr><td>显示器（主机侧）</td><td>Redmi 27 NU（影响 120Hz 结论，见后文）</td></tr>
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
  <li><b>手机走 WiFi 6E</b>。Flip5 支持 6E，串流帧率能上 60 靠的就是这一条。</li>
</ul>

<h2>第一天（12-05）：电视怎么调都不行</h2>

<p>接上跑 4K，性能浮层给出第一组数：</p>

<table>
  <tr><th>指标</th><th>电视直连</th></tr>
  <tr><td>分辨率 / 码率</td><td>3840×2160 / 109 Mbps</td></tr>
  <tr><td>帧数</td><td>27.56 FPS</td></tr>
  <tr><td>丢帧率</td><td>75.33%</td></tr>
  <tr><td>解码时间</td><td>101.25 ms</td></tr>
</table>

<p>画面糊、卡、满屏马赛克。第一反应是画质开太高，于是开始降。</p>

<p><b>降分辨率</b>：4K → 1440p → 1080p。帧数从 46 涨到 50，就 4 帧。<b>像素砍到四分之一，帧数几乎没动</b>——这条路走不通。</p>

<p><b>降码率</b>：149 → 109 Mbps，帧数反而从 46 掉到 39。降码率不但没救，还更差。</p>

<p><b>再试电视的 60 Mbps 档</b>：帧数 29.76，解码时间 134.23 ms——比 109 Mbps 时还慢。</p>

<p>结论：电视端的 4K HEVC 解码要 101–134 ms，而 60 帧的帧间隔只有 16.7 ms——<b>每显示一帧，后面已经积压了六七帧</b>。这不是调参能解决的，是算力不够。</p>

<h2>转折：想起一台碎屏手机</h2>

<p>第二天晚上，突然想起柜子里有一台屏幕坏掉的三星 Z Flip5（SM-F731U，骁龙 8 Gen 2）。之前拆了内屏改成"无头盒子"，一直吃灰。</p>

<p>它有两个正好对症的能力：</p>

<ul>
  <li><b>WiFi 6E</b>——电视的 WiFi 6 实测扛不住 109 Mbps，丢帧 75% 里有相当一部分是网络丢的；</li>
  <li><b>USB-C DP Alt Mode</b>——能直接输出 4K60，不需要 DeX。</li>
</ul>

<p>于是链路改成：PC →（Sunshine，NVENC）→ WiFi 6E → Flip5 → USB-C 转 HDMI → 电视。电视从此只当显示器。</p>

<h2>第一个坑：接上只有 46 帧</h2>

<p>画面出来了，但帧数卡在 40–46，怎么调参数都不上 60。我第一反应是"旧手机性能不够"。</p>

<p>助手说先看 Sunshine 的日志，里面有一行：</p>

<blockquote>Minimum FPS target ~30fps</blockquote>

<p>意思是推流端认为客户端只能吃 30 帧，于是按低帧率在发。助手往上追，找到原因：<b>Flip5 的内屏是 LTPO 自适应屏，拔掉内屏排线后，系统读不到刷新率反馈，把帧率锁在了低档。</b></p>

<p>解法是在 Moonlight 里做两件事：</p>

<ol>
  <li><b>高级设置 → 解锁所有可用帧数</b>（不勾这个，120 帧的选项根本不出现）；</li>
  <li><b>视频帧数设成 120</b>。</li>
</ol>

<p>改完日志变成 <code>Minimum FPS target ~60fps</code>，实测从 46 直接跳到 60。</p>

<p class="log-note">这个坑是助手解决的，价值在于：<b>它不是"手机算不动"，是手机在"以为自己只有 30 帧"的状态下工作。</b>无头设备缺传感器反馈，这类问题会反复出现。</p>

<h2>第二个坑：左边一条 94 像素的黑边</h2>

<p>帧数上去了，但电视左侧有一条黑竖条，画面整体偏右。第一反应还是分辨率没设对。</p>

<p>这次卡住了。我和助手都在"分辨率/电视显示模式"这个方向上试，没结果。</p>

<p>后来我<b>自己去网上翻</b>，看到有人提"三星的相机挖孔区域会被系统遮挡，横屏时跑到左边"这个说法。把这条线索丢给助手，让它用 adb 去验证：</p>

<blockquote>dumpsys window → mAppBounds = Rect(94, 0 - 1920, 1035)</blockquote>

<p>那个 <b>94</b> 就是答案：应用的可绘制区域从横向第 94 像素才开始，系统主动切掉了左边一条，跟电视、跟分辨率、跟串流都无关。</p>

<p>解法在手机设置里：<b>设置 → 显示 → 相机图案 → 往下滑到应用列表 → 找到 Moonlight → 选「显示相机图案」</b>。</p>

<p class="log-note">操作上有个陷阱：这个页面上半部分是两张示意图卡，<b>点卡片不生效</b>，必须滑到应用列表，按字母序找到 Moonlight 点进去改。这一步是助手在 adb 里反复试出来的。</p>

<h2>第三个坑：分辨率怎么改</h2>

<p>黑边解决后，还差最后一步：把输出分辨率对齐到电视的 3840×2160。</p>

<p>先用 adb 手改：<code>wm size 3840x2160</code> 配 <code>wm density 420</code>，结果部分界面布局错乱，只能用 <code>wm size reset</code> / <code>wm density reset</code> 还原。</p>

<p>卖家其实预装了 <b>SecondScreen</b>，用它一键选 4K 就行。<b>能用图形工具就别手改系统参数。</b></p>

<h2>第二轮（12-06 下午）：从"能跑"到"跑稳"</h2>

<p>第一轮结束时是 4K60、HEVC、109 Mbps。下午开始压榨剩下的空间，四个实验。</p>

<h3>实验一：码率能推多高</h3>

<p>把滑块右推到顶，停在 <b>150 Mbps</b>——这是客户端版本允许的上限。</p>

<table>
  <tr><th>采样时点</th><th>帧数</th><th>丢帧</th><th>网络延迟</th></tr>
  <tr><td>刚连上</td><td>34.7</td><td>0%</td><td>4 ms</td></tr>
  <tr><td>约 40 秒</td><td>47.9</td><td>0%</td><td>3 ms（抖动大）</td></tr>
  <tr><td>约 90 秒</td><td>56.7</td><td>0%</td><td>5 ms（抖动 4 ms）</td></tr>
</table>

<p>对比 109 Mbps：<b>58–60 帧、抖动 1 ms</b>。</p>

<p>也就是说，150 Mbps 已经踩在 WiFi 链路的实际吞吐临界区：不丢包，但靠"少发帧"维持，表现为帧数爬得慢、抖动翻倍。</p>

<p><b>结论：推荐 109–120 Mbps。</b>4K HEVC 在 109 Mbps 已经是 2 bit/像素，再加码率的观感收益极小。</p>

<h3>实验二：静止画面只有 30 帧</h3>

<p>看文档、看网页、看静态图片时，帧数掉到 30–38；一播视频、一动游戏，立刻回到 56–60。</p>

<p>不是故障。<b>Sunshine 有个省带宽设计</b>：画面不变时捕获不到新帧，编码器按最小帧率跑。<code>min_fps_factor</code> 默认 2，就是 60 ÷ 2 = 30。</p>

<p>改法：配置文件里加一行</p>

<pre><code>min_fps_factor = 1</code></pre>

<p>改完静态帧数 38.1 → <b>60.10</b>，丢帧仍 0%，解码时间 13.06 → 15.38 ms。</p>

<p><b>代价几乎为零</b>：静态画面本机上行实测 26.1 Mbps，只有 150 上限的 17%——静止帧体积只有几 KB，锁 60 帧不会把带宽顶满。</p>

<h3>实验三：换 AV1（本轮最大提升）</h3>

<p>在 Moonlight 里切到 AV1（实验性），服务端日志确认用的是 <code>av1_nvenc</code>。</p>

<table>
  <tr><th>指标</th><th>HEVC</th><th>AV1</th></tr>
  <tr><td>客户端解码器</td><td>c2.qti.hevc.decoder</td><td>c2.qti.av1.decoder</td></tr>
  <tr><td>帧数</td><td>56–60</td><td><b>63.03</b></td></tr>
  <tr><td>丢帧</td><td>0%</td><td>0%</td></tr>
  <tr><td>网络延迟</td><td>4 ms</td><td><b>3 ms</b></td></tr>
  <tr><td>解码时间</td><td>15.38 ms</td><td><b>14.31 ms</b></td></tr>
</table>

<p>三项不劣化、两项变好，没有代价。原因有两层：骁龙 8 Gen 2 对 AV1 有专用硬解；NVENC 的 AV1 压缩效率比 HEVC 高。</p>

<p>顺带排除一个选项：<b>AV1 不支持 4:4:4</b>，日志会报 <code>gpu doesn't support YUV444 encode</code>。4:4:4 只能配 HEVC。<b>AV1 + 4:2:0 + 10-bit 是这台机器的最优组合。</b></p>

<h3>实验四：120Hz 到底行不行</h3>

<p>不行，两头都堵。主机侧枚举了 108 个显示模式：</p>

<pre><code>当前：3840x2160@60Hz
4K 可用：30, 60
1080p 可用：50, 59, 60, 75
120Hz 及以上：0 个</code></pre>

<p>显示器是 Redmi 27 NU，根本不上报 120Hz。手机侧：4K 输出最高 60Hz，120Hz 只在 1080p 可用。</p>

<p>要跑 120Hz，得同时满足"主机输出 1080p120 + 手机输出 1080p120"，当前一条都不具备。<b>4K120 物理上不存在——USB-C DP Alt Mode 的输出上限就是 4K60。</b></p>

<p>所以当前硬件天花板写死：<b>4K / 60Hz / AV1 / 150 Mbps / 零丢帧</b>。</p>

<h2>现在的状态</h2>

<table>
  <tr><th>指标</th><th>电视直连（12-05）</th><th>无头 Flip5（12-06）</th></tr>
  <tr><td>帧数</td><td>27.56 FPS</td><td>60–63 FPS</td></tr>
  <tr><td>丢帧率</td><td>75.33%</td><td>0.00%</td></tr>
  <tr><td>解码时间</td><td>101.25 ms</td><td>14.31 ms</td></tr>
  <tr><td>网络延迟</td><td>1 ms</td><td>3 ms</td></tr>
</table>

<p><b>普通串流已经完善</b>：4K60、AV1、丢帧 0、解码 14 ms，桌面和视频都流畅。</p>

<p><b>但还缺游戏实测。</b>性能浮层好看不等于手感好——游戏里的输入延迟、快速转视角的撕裂、连续跑两小时会不会过热降频，这些都还没测。所以标"进行中"。</p>

<h2>运维备忘（新踩到的）</h2>

<ul>
  <li><b>Sunshine 服务可能处于 STOPPED</b>，表现是串流直接连不上。查 <code>sc query SunshineService</code>，启动要管理员；端口自检 <code>netstat -ano | findstr 47984</code> 应有 LISTENING；</li>
  <li>手机端 Moonlight 的设置入口在<b>主机列表页左上角齿轮</b>，不在应用列表页；</li>
  <li>长按 app 图标有控制菜单：恢复串流 / 退出串流 / 查看详情。<b>恢复串流才能复用已有会话</b>；</li>
  <li>不显示浮层时也能读帧数：<code>adb shell dumpsys gfxinfo com.limelight</code>，取 <code>Total frames rendered</code> 差值除以时间。</li>
</ul>

<h2>复盘：三次误判</h2>

<table>
  <tr><th>症状</th><th>我以为是</th><th>实际是</th></tr>
  <tr><td>27 帧、满屏马赛克</td><td>分辨率/码率太高</td><td>电视解码算力不够</td></tr>
  <tr><td>卡在 46 帧上不去</td><td>旧手机性能不足</td><td>系统以为自己只有 30 帧</td></tr>
  <tr><td>左侧一条黑边</td><td>分辨率没对齐</td><td>挖孔区域被系统遮挡</td></tr>
</table>

<p>三个症状指向三个错误方向，但根因有共同点：<b>都是"设备对自身状态的认知"出了问题，不是能力出了问题。</b>电视不觉得自己弱，手机不觉得自己是 120 帧的屏，系统不觉得自己那块屏没有挖孔。</p>

<p>这也是为什么"调参数"没用：参数是给知道自己状态的设备准备的。</p>

<h2>还没做的事</h2>

<ul>
  <li>进游戏实测：输入延迟、快速转视角、半小时以上的稳定性；</li>
  <li>HDR：客户端开了，但主机 Windows 还是 SDR，链路没闭；</li>
  <li>长时散热：无头机加的风扇没跑过长时间；</li>
  <li>150 vs 109 Mbps 的盲测：观感差别到底有没有。</li>
</ul>

<p class="meta">数据说明：帧数、丢帧率、解码时间来自 Moonlight 性能浮层，单次测量未重复；时间线按实际发生顺序整理（12-05 电视方案，12-06 无头方案与两轮调优）。</p>
