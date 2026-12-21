---
title: 换了个电源，8T 硬盘突然认不到了——结果不是盘坏，是新电源把它“关”了
summary: 换电源后盘从系统里消失。第一反应是盘坏了，查到最后：新电源按 ATX 规范在 SATA 第 3 脚供了 3.3V，触发了企业盘的 PWDIS（Power Disable），盘被“关掉”了。修好认盘之后又冒出一个“需要格式化”——那是另一笔账。按真实时间线整理。
status: frozen
started: 2026-11-14
updated: 2026-12-21
version: 1
tags: [硬盘, 修复, PWDIS, NTFS, 数据恢复, 实录]
verdicts:
  - date: 2026-12-21
    type: hard
    confidence: 高
    claim: 换电源后 8T 盘消失，不是盘坏，是 PWDIS（Power Disable）：新电源按 ATX 规范在 SATA 第 3 脚提供 3.3V，触发企业盘的电源禁用。老电源那一代 SATA 线没有 3.3V，所以以前能用。
    basis: 型号 WUS721208BLE604 支持 PWDIS；SMART 健康、05/C5/C6=0；硬盘盒（USB 供电无 3.3V）能认；换数据线/换 SATA 口无效
  - date: 2026-12-21
    type: hard
    confidence: 高
    claim: “需要格式化”是另一件事：分区表起点比文件系统起点早 1024 字节（2 扇区），加上 MFT 的 $Volume 记录槽位全 0。Windows 按分区起点找引导扇区读到 0，判成 RAW。
    basis: 只读诊断发现分区起始 LBA 4096，但前 1024 字节全 0；真实 NTFS 引导扇区在 LBA 4098；$Volume 完好记录在 MFT 起始前一条位置
  - date: 2026-12-21
    type: hard
    confidence: 高
    claim: 文件内容损坏不可逆：约 1.07 万张 JPG、6,604 张 PNG 无法恢复。SMART 的 C7（UltraDMA CRC 错误计数）24,567 次说明硬盘盒或旧 SATA 线一直在静默写坏数据。
    basis: chkdsk /f 后只读复查无坏扇区；图片修复统计表
openQuestions:
  - q: 损坏的 JPG 和 PNG 还有没有专业工具能救？
    why: 只试过补头、旋转重建两种办法，没上更贵的专业恢复工具。
  - q: CRC 错误到底是硬盘盒还是线？
    why: 换了线之后 C7 没再涨，但没做“只换盒”和“只换线”的对照。
---

<h2>最反直觉的地方</h2>

<p>2026 年 11 月 14 日，把用了七八年的海韵 750W 换成爱国者星璨 1000W。换完开机，4T、6T 都在，<b>8T 不见了</b>。</p>

<p>第一反应是盘坏了。查到最后：<b>不是盘坏，是新电源“太好”了。</b>新电源按 ATX 规范在 SATA 供电的第 3 脚供了 3.3V，触发了这块企业盘支持的一个功能——<b>PWDIS（Power Disable）</b>，盘直接保持“电源禁用”状态，不启动。旧电源那一代 SATA 线没有 3.3V，所以用了几年都没事。</p>

<p>这个点就是整件事最绕的地方：<b>换电源把盘弄“消失”，第一反应一定是盘坏了，谁会想到是电源按新规范多供了一路电。</b></p>

<h2>先看时间线</h2>

<p>这盘的问题其实是<b>两次</b>，时间间隔了一个多月，而且第二次是在第一次修好之后才露出来的。所以先按真实日期排一遍，免得把两件事混在一起。</p>

<table>
  <tr><th>时间</th><th>发生了什么</th></tr>
  <tr><td>2026-11-14</td><td>海韵 750W 换成爱国者星璨 1000W 后，8T 盘在机箱 SATA 下认不到；4T、6T 正常</td></tr>
  <tr><td>2026-12-18 前后</td><td>排查判断是 PWDIS（供电协议），方案定为大 4P → SATA 转接线</td></tr>
  <tr><td>2026-12-21</td><td>转接线到货装上，盘认到了（F:），但系统提示“需要格式化才能使用”</td></tr>
  <tr><td>20:31–20:34</td><td>只读诊断：GPT、引导扇区、MFT 原始扇区扫描</td></tr>
  <tr><td>20:36</td><td>备份 GPT 头尾，修正分区表起点（4096 → 4098）</td></tr>
  <tr><td>20:40–20:44</td><td>恢复 $Volume 记录，只读 chkdsk 扫描</td></tr>
  <tr><td>20:44–20:50</td><td>发现 C7 = 24,567，换新 SATA 线，结果不变（损坏已落盘）</td></tr>
  <tr><td>20:48</td><td>备份整个 $MFT（157.5 MB）</td></tr>
  <tr><td>20:49–20:57</td><td>chkdsk /f /x，4.89 分钟完成</td></tr>
  <tr><td>21:05–21:08</td><td>复查无问题；普通账户打不开，用 icacls 重建权限</td></tr>
  <tr><td>21:10 起</td><td>整理 found.000：迁移 6,172 个音频</td></tr>
  <tr><td>21:35–22:09</td><td>修复 JPG</td></tr>
</table>

<h2>第一次故障：换电源后盘“消失”</h2>

<p>2026 年 11 月 14 日，把用了七八年的海韵 750W 换成爱国者星璨 1000W。换完开机，4T（D:）和 6T（E:）都在，唯独 8T（F:）不见了。</p>

<p>当时系统里只有 D: 和 E:；<code>diskpart</code> 的 <code>list disk</code> 里没有那块约 7452 GB 的盘；进 BIOS 也看不到。<b>这说明盘在硬件或供电层就没被认到，不是缺盘符。</b></p>

<h3>为什么是 PWDIS，不是盘坏</h3>

<p>型号 <b>WUS721208BLE604</b> 是西数 8T 企业级盘，支持 <b>PWDIS（Power Disable）</b>。SATA 供电 15 针里第 1–3 脚是 3.3V，第 3 脚就是 PWDIS 触发脚：上电时收到 3.3V，盘就保持“电源禁用”状态，不启动。</p>

<ul>
  <li><b>新电源会触发它。</b>星璨 1000W 按新 ATX 规范提供 3.3V；</li>
  <li><b>旧电源不会。</b>海韵 750W 那一代的 SATA 线没有 3.3V，所以以前一直能用；</li>
  <li>时间点完全吻合：换电源之后才认不到。</li>
</ul>

<p>排除盘坏和线的问题：<b>硬盘盒（USB 供电不走 3.3V）能认、能读</b>，SMART 健康，05/C5/C6 全是 0；换数据线、换 SATA 口都不解决认不到。</p>

<h3>验证思路</h3>

<ul>
  <li><code>diskpart → list disk</code>：看有没有约 7452 GB 的盘。照着做了，结果“没有那个盘”——硬件层就没认到；</li>
  <li>进 BIOS 的存储/SATA 页面看。PWDIS 触发时 BIOS 也看不到；反过来说，BIOS 能看到，就不是 PWDIS；</li>
  <li>胶带法：用胶带贴住 SATA 电源第 3 脚（或 1–3 脚一起贴），上电能认就证明是 PWDIS。缺点是操作空间小、胶带可能被顶破导致短路，<b>只适合临时验证，不推荐长期用</b>。</li>
</ul>

<p class="log-note">一条容易犯的错：<b>不要用老电源的模组线</b>。海韵和爱国者的模组线针脚定义可能不同，混用会烧盘。</p>

<h3>解决：大 4P → SATA 转接线</h3>

<p>长期方案是买一根大 4P（Molex/IDE 4pin）→ SATA 15pin 转接线。大 4P 只有 5V 和 12V、没有 3.3V，PWDIS 不会被触发；可逆、不伤盘、不伤电源。买的时候注意方向（大 4P 母头接电源，SATA 公头接硬盘），线标 18AWG。</p>

<p>2026-12-21 转接线到货装上，8T 被识别为 F: 盘：<b>WUS721208BLE604，7.28 TiB（7,452 GB），GPT，Healthy</b>。认盘的问题到此解决。</p>

<p class="log-note">补一句当时的心理：这个判断我先拿去让 Claude、GPT、Gemini 都确认了一遍，三个都说逻辑完美无缺。但我还是抱着<b>试试的心态</b>去买的线——毕竟所有证据都是间接的，万一不是 PWDIS，线就白买了。装上通电，F: 出来了，才算落地。</p>

<h2>第二次故障：认到了，但要格式化</h2>

<p>盘认出来之后，系统弹窗：<b>“需要格式化才能使用”</b>。F: 盘符在，但文件系统类型显示 <b>Unknown</b>，容量 0。</p>

<p>这不是 PWDIS 造成的——是更早以前，硬盘盒或旧 SATA 线传输错误把 GPT 之后的 NTFS 元数据写坏了（后来查出来 C7 错误计数 24,567 次，见后文）。换新线之后症状也不变，因为损坏已经落盘了。</p>

<h2>只读诊断：不改动任何数据</h2>

<p>诊断脚本用管理员权限跑，直接读 <code>\\.\PhysicalDrive1</code>，全程只读。摸清了盘里的结构：</p>

<table>
  <tr><th>检查项</th><th>结果</th></tr>
  <tr><td>保护性 MBR</td><td>存在（0xEE 项），正常</td></tr>
  <tr><td>GPT 头（LBA 1）</td><td>“EFI PART”，头 CRC 与分区数组 CRC 均校验通过</td></tr>
  <tr><td>GPT 备份头（LBA 15628053167）</td><td>读取失败（驱动器找不到请求的扇区），未更新</td></tr>
  <tr><td>分区</td><td>起始 LBA 4096 → 结束 LBA 15628050431，共 15,628,046,336 扇区（约 7,452 GiB）</td></tr>
  <tr><td>分区开头</td><td><b>前 1024 字节全 0</b>——本应是 NTFS 引导扇区</td></tr>
  <tr><td>真实 NTFS 引导扇区</td><td>在分区内偏移 +1024（LBA 4098）：NTFS、512 B/扇区、8 扇区/簇、MFT 起始簇 786,432</td></tr>
  <tr><td>备份引导扇区</td><td>分区最后扇区，与 LBA 4098 的引导扇区逐字节一致</td></tr>
  <tr><td>$MFT</td><td>从 3,223,323,648 读到 “FILE” 记录 0，可读</td></tr>
  <tr><td>$MFTMirr</td><td>镜像区读到 FILE 记录 0/1/2，与预期一致</td></tr>
</table>

<p><b>关键发现：分区起点比文件系统起点早了 1024 字节（2 个扇区）。</b>Windows 按分区起点 4096 去找引导扇区，读到的是全 0，于是判成 RAW。</p>

<p>还有一处损坏：MFT 起始处往后第 3 条记录（$Volume，文件记录 3）的槽位是全 0。而在 MFT 起始前一条记录的位置（3,223,322,624）找到了一条完好的 $Volume 记录。把它写回 MFT 槽位 3 后，Windows 能识别 NTFS，chkdsk 可以继续扫描。</p>

<p>只读 chkdsk 扫描暴露了大面积损坏：<b>$UpCase 大写表损坏；118,739 处“不正确的信息”文件记录；9,968 个孤立记录。</b>不是修一两个扇区能解决的。</p>

<h2>修复步骤（按实际时间）</h2>

<table>
  <tr><th>时间</th><th>操作</th><th>结果</th></tr>
  <tr><td>20:31–20:34</td><td>只读诊断：Get-Disk / GPT / 引导扇区 / MFT 原始扇区扫描</td><td>发现 1024 字节错位与 $Volume 槽位为空</td></tr>
  <tr><td>20:36</td><td>备份 GPT 头尾（各 1 MB）；修改主 GPT 分区项：Starting LBA 4096→4098、Ending LBA +1；重算 CRC</td><td>Windows 开始把 F: 当 NTFS</td></tr>
  <tr><td>20:38</td><td>调整分区终点（15628050432→15628050431→再改回 15628050432）</td><td>最终 start 4098 / end 15628050432，Windows 认 NTFS</td></tr>
  <tr><td>20:40–20:41</td><td>从 MFT 起始前一条记录取出完好 $Volume 记录，写回 MFT 记录 3 槽位（1 KB）</td><td>chkdsk 能识别卷并进入扫描</td></tr>
  <tr><td>20:41–20:44</td><td>只读 chkdsk</td><td>$UpCase 损坏；118,739 处记录错误；9,968 个孤立项</td></tr>
  <tr><td>20:44–20:50</td><td>CrystalDiskInfo 检查 → 发现 C7 = 24,567；换新 SATA 线并接入机箱</td><td>只读 chkdsk 结果不变 → 损坏已落盘</td></tr>
  <tr><td>20:48</td><td>备份整个 $MFT（38,464 簇 = 157,548,544 字节）</td><td>mft-backup.bin</td></tr>
  <tr><td>20:49–20:57</td><td><code>chkdsk F: /f /x</code>，管理员窗口（中途两次被打断）</td><td>最终一次 4.89 分钟完成：“Windows 已更正文件系统。”</td></tr>
  <tr><td>21:05</td><td>只读复查 chkdsk</td><td>“已扫描文件系统并且没有发现问题”，坏扇区 0</td></tr>
  <tr><td>21:05</td><td>普通账户打不开 F:（Access is denied）</td><td>ACL 只剩 SYSTEM + Administrators</td></tr>
  <tr><td>21:06–21:08</td><td><code>icacls F:\ /grant wyborne:(OI)(CI)F /T /C /Q</code></td><td>136,999 个文件授权成功，12 个失败（路径过长）</td></tr>
  <tr><td>21:10 起</td><td>处理 found.000 音频迁移、扁平化</td><td>6,172 个音频（50.31 GB）迁到 F:\找回音频</td></tr>
  <tr><td>21:35–21:40</td><td>修复 85 张 JPG：补 JPEG SOI、裁到 EOI，Pillow 逐张验证</td><td>85/85 成功</td></tr>
  <tr><td>21:46–22:09</td><td>全量修复 found.000 的 JPG：补头 + 旋转还原</td><td>24,698 个有效 JPG 中修好 13,916 个，失败 10,697 个</td></tr>
</table>

<h2>修复结果</h2>

<p>F: 盘恢复为可读写 NTFS（卷序列号 0EFB-8060），普通账户可访问。chkdsk /f 完成统计：</p>

<table>
  <tr><th>项目</th><th>数值</th></tr>
  <tr><td>总磁盘空间</td><td>7,630,881 MB</td></tr>
  <tr><td>处理文件</td><td>126,766 个（6,445,421 MB）；修复后只读复查 127,217 个</td></tr>
  <tr><td>索引</td><td>9,810 个（44,324 KB）</td></tr>
  <tr><td>坏扇区</td><td>0 KB</td></tr>
  <tr><td>孤立记录</td><td>约 9,968 条，被 chkdsk 收进 F:\found.000</td></tr>
  <tr><td>chkdsk 耗时</td><td>4.89 分钟</td></tr>
</table>

<h3>文件整理</h3>

<p><b>音频：</b>6,172 个音频（50.31 GB）从 F:\found.000 迁到 F:\找回音频，最后扁平化为单层存放。139 组 152 个重名文件按“父目录名 - 文件名”加前缀，清单在 flatten_audio.txt。之后 9,264 个子目录全部删除。</p>

<h3>图片修复</h3>

<p>损坏原因是文件丢了 JPEG 的 SOI/EXIF 头和开头几 KB，但主体还在；或者文件发生了旋转错位。修复做法：在文件内找到真正的 JPEG 数据起点，补 FFD8 并按 FFD9 截断，Pillow 完整解码验证后覆盖原文件。</p>

<table>
  <tr><th>类型</th><th>总数</th><th>已正常</th><th>无法修复</th><th>说明</th></tr>
  <tr><td>JPG/JPEG</td><td>24,728</td><td>14,001</td><td>10,697</td><td>另有 30 个 0 字节文件；本次新修 13,916 张（补头 6,022、旋转还原 7,894）</td></tr>
  <tr><td>PNG</td><td>6,807</td><td>203</td><td>6,604</td><td>缺 PNG 签名与 IHDR，补签名/旋转重建均失败（抽查 0/60）</td></tr>
  <tr><td>GIF</td><td>67</td><td>0</td><td>67</td><td>全部损坏</td></tr>
  <tr><td>BMP</td><td>346</td><td>3</td><td>343</td><td>基本全坏</td></tr>
  <tr><td>WebP</td><td>3</td><td>0</td><td>3</td><td>全部损坏</td></tr>
  <tr><td>相机 RAW（ARW/CR2/X3F）</td><td>657</td><td>657</td><td>0</td><td>文件头正常（ARW 462、CR2 71、X3F 124）</td></tr>
</table>

<p class="log-note">算一笔账：JPG + PNG + GIF + BMP + WebP 加起来，<b>无法恢复的图片约 1.7 万张</b>，其中 JPG 约 1.07 万张、PNG 6,604 张。这些是坏了之后补不回来的，不是“还没修”。</p>

<h2>几条经验</h2>

<ol>
  <li><b>硬盘盒或劣质 SATA 线会静默写坏数据。</b>SMART 的 C7（UltraDMA CRC 错误计数）是排查关键，本次 0x5FF7 = 24,567；</li>
  <li><b>chkdsk 只修文件系统元数据，不修文件内容。</b>修完可能把 ACL 重置成只剩 SYSTEM/Administrators，要用 icacls 补权限；</li>
  <li><b>修复前先备份 GPT 头尾（各 1 MB）和 $MFT。</b>本案 $MFT 157.5 MB，成本低、回退有底；</li>
  <li><b>chkdsk /f 要在能看到输出的管理员窗口跑</b>，中途不要杀窗口，否则会中断重来；</li>
  <li><b>图片文件头丢失不等于整张图没救</b>：JPG 可以补 SOI 后完整解码；PNG 缺 IHDR 基本救不回；</li>
  <li><b>换新电源后硬盘消失，先查 PWDIS</b>：SATA 第 3 脚 3.3V 会让支持 Power Disable 的企业盘不启动。最省事的是大 4P→SATA 供电线（无 3.3V），不是换数据线；</li>
  <li><b>不同品牌/型号的模组电源线不能混用</b>（针脚定义可能不同，会烧盘）。PWDIS 盘在 BIOS 里也看不到；用 USB 硬盘盒（无 3.3V）能认，可以证明盘本身没坏；</li>
  <li>别再使用原来的硬盘盒；重要数据先备份；换线稳定后关注 C7 是否继续增长。</li>
</ol>

<h2>相关文件</h2>

<table>
  <tr><th>类别</th><th>路径</th></tr>
  <tr><td>工作目录</td><td>K:\workdata\_临时\8t-diag\</td></tr>
  <tr><td>GPT 头/尾备份</td><td>gpt-head-backup.bin（1 MB）、gpt-tail-backup.bin（1 MB）</td></tr>
  <tr><td>$MFT 备份</td><td>mft-backup.bin（157,548,544 字节）</td></tr>
  <tr><td>图片失败清单</td><td>repair_all_jpg_failed.txt（10,697 行）</td></tr>
  <tr><td>音频重名清单</td><td>flatten_audio.txt（152 条改名记录）</td></tr>
  <tr><td>诊断/修复脚本</td><td>diag.ps1、scan.ps1、scan2.ps1、scan3.ps1、parse.ps1、verify.ps1、fix_gpt.ps1、fix_gpt2.ps1、fix3_volinfo.ps1、restore_volrec2.ps1、backup_mft.ps1、fix_acl.ps1、repair_all_found.py</td></tr>
  <tr><td>备用工具</td><td>DMDE 4.4.4（最终未使用）</td></tr>
  <tr><td>整理后目录</td><td>F:\找回音频（6,172 个音频，单层）</td></tr>
</table>

<p class="meta">本文据 2026-12-21 的《8T硬盘修复流程记录_v3.docx》整理，按真实时间线重排：PWDIS（11-14 发现）→ 认盘后“需要格式化”（12-21）→ 只读诊断 → GPT/$Volume 修复 → chkdsk → ACL → 文件整理 → 图片修复。数字未改，只调整叙述顺序。</p>
