---
title: 小米澎湃 OS 下拉栏：把控制中心和通知中心合回一个下拉
summary: 澎湃 OS 默认把下拉分成左右两块：右边控制中心、左边通知。用一条 ADB 属性把布局改回经典的合并样式——改完重启 SystemUI 生效，可一键回滚。
status: frozen
started: 2026-12-27
updated: 2026-12-27
version: 2
tags: [小米, 澎湃OS, ADB, 系统设置, 安卓]
verdicts:
  - date: 2026-12-27
    type: hard
    confidence: 高
    claim: 下拉栏的分离/合并由系统属性 debug.sysui.use_control_center 控制：设成 -1 后重启 SystemUI，通知与控制中心合并成经典样式；use_control_panel 不需要动。
    basis: 改前该属性为空、use_control_panel=1；setprop 设为 -1 并重启 SystemUI 后回读仍为 -1，从屏幕左上、右上分别下拉均变成合并样式
openQuestions:
  - q: 手机重启后这个属性还在不在？
    why: debug.* 属性跨重启是否保留取决于系统版本，脚本每次重连后可以重新应用，但没有做跨版本验证。
---

<h2>问题</h2>

<p>澎湃 OS 把下拉栏拆成了两块：从右边下拉是控制中心（开关、亮度、音量），从左边下拉是通知中心。很多人还是习惯老的 iOS/安卓样式——<b>一次下拉，通知和快捷开关在同一个面板</b>，也就是设置里那个「经典样式」。</p>

<p>系统设置里能选「经典样式」，但有些版本选了不一定生效，或者仍然分左右。这次直接走 ADB 把系统属性改掉，一步到位。</p>

<h2>改前：分离的控制中心</h2>

<figure>
  <a href="/z77/images/xiaomi-shade-before-a.jpg" target="_blank" rel="noopener">
    <img src="/z77/images/xiaomi-shade-before-a.jpg" alt="改前：澎湃 OS 控制中心，开关、亮度、音量分块显示" loading="lazy" />
  </a>
  <figcaption>改前：下拉出来的是控制中心，大卡片 + 滑块，通知不在同一屏。</figcaption>
</figure>

<h2>一条属性</h2>

<p>关键属性是 <code>debug.sysui.use_control_center</code>：</p>

<ul>
  <li>值为空 / <code>0</code>：默认——控制中心与通知中心分离；</li>
  <li>值为 <code>-1</code>：合并成经典样式（通知和控制中心在同一个下拉面板里）。</li>
</ul>

<p>另一个属性 <code>use_control_panel</code> 不用动。改前读出来是 <code>1</code>，改完还是 <code>1</code>。</p>

<h2>操作步骤</h2>

<p>前提：手机打开开发者选项和无线调试，电脑端 ADB 能连上。以下命令中的设备地址用 <code>-s</code> 指定，避免误伤连着 ADB 的其他设备。</p>

<pre><code># 1. 连上手机（无线调试；第一次要配对）
adb connect &lt;手机地址&gt;

# 2. 看当前值（改前应为空）
adb -s &lt;手机地址&gt; shell getprop debug.sysui.use_control_center

# 3. 设为合并
adb -s &lt;手机地址&gt; shell setprop debug.sysui.use_control_center -1

# 4. 重启 SystemUI，让属性生效
adb -s &lt;手机地址&gt; shell am crash com.android.systemui

# 5. 等几秒后回读，确认是 -1
adb -s &lt;手机地址&gt; shell getprop debug.sysui.use_control_center</code></pre>

<p>重启 SystemUI 之后，从屏幕左上、右上分别下拉，都会变成合并的经典样式。</p>

<h2>改后：合并样式</h2>

<figure>
  <a href="/z77/images/xiaomi-shade-after.jpg" target="_blank" rel="noopener">
    <img src="/z77/images/xiaomi-shade-after.jpg" alt="改后：通知与控制中心合并的经典样式" loading="lazy" />
  </a>
  <figcaption>改后：一次下拉就是合并面板——上面一排快捷开关，下面就是通知区。</figcaption>
</figure>

<p class="meta">截图已脱敏：Wi-Fi 名、运营商名、手环名和歌名都打了模糊。</p>

<h2>回滚与脚本</h2>

<p>想回默认分离样式，把属性设回 <code>0</code> 再重启 SystemUI 即可：</p>

<pre><code>adb -s &lt;手机地址&gt; shell setprop debug.sysui.use_control_center 0
adb -s &lt;手机地址&gt; shell am crash com.android.systemui</code></pre>

<p>这次顺手写了两个可独立运行的 PowerShell 脚本：<code>恢复合并_v1.ps1</code>（设为 -1）和<code>回滚默认分离_v1.ps1</code>（设为 0）。两个脚本都只操作 <code>-Target</code> 指定的那一台设备，所有 ADB 调用都带 <code>-s</code>，默认地址也写在参数里；写入失败会提示去开发者选项里开「USB 调试（安全设置）」。</p>

<h2>几个注意</h2>

<ul>
  <li><b>重启后无线调试端口会变</b>，先重新打开无线调试，再用新端口重连；</li>
  <li><b>需要重新配对</b>的话，用手机上的「使用配对码配对设备」端口和配对码；配对码不要写进任何文件；</li>
  <li><code>debug.*</code> 属性在手机重启后是否保留，取决于系统版本；如果失效，重跑一次脚本就行；</li>
  <li>不同的澎湃 OS 版本可能行为不同，改之前建议先记下原值，方便回滚。</li>
</ul>

<p class="meta">记录日期 2026-12-27。手机为澎湃 OS 4.0，改前属性为空，改后回读为 -1，目视确认生效。</p>
