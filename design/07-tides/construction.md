# 07　施工坐标与视线

> 历史设计材料、图示与离线制作步骤：链接指向固定历史版本；如需执行下述离线命令，请按[归档恢复指南](../ASSET-ARCHIVE.md)在本地设计工作区恢复所需材料，不要提交回游戏主线。

[起始方案](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/07-tides/scheme.svg) · [实装图](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/07-tides/routes.svg) · [轴测与剖面](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/07-tides/structure.svg) · [实机记录](acceptance.md)

[水斗、骨架、渡船和构件的 ImageGen 设计样稿（历史图示）](https://github.com/InorySun88/moonlit-arcade/blob/f47f0ac6dec9ff1737a5ee7b5e4610bbf62292dd/design/07-tides/study.png)

## 放线

沿用大道世界坐标。东向 X，北向 −Z。局部格心为 X = 7.6(i − 3)，Z = −7.6(j + 140)，Y = −4.48b。格边长 7.6 米。以下三处按外墙内侧格心定位，门面沿外法线再偏 3.8 米。

| 房号 | 全城格 E, N | 世界格心 X, Y, Z（米） | 外向 | 相邻区域 |
|---|---|---|---|---|
| 0 | −3, 140 | −22.8, −103.04, −1064 | 南 | 03 北窖 |
| 50 | 30, 163 | 228, −80.64, −1238.8 | 南 | 06 东塔排水闸 |
| 51 | −42, 200 | −319.2, −116.48, −1520 | 西 | 08 墓穴 |

全区最低 B29，最高 B12，垂直差 76.16 米。十九段楼梯由 93 格连续斜坡承载，视觉踏步每级 0.16 米。门宽 5 米，格心及连边左右各留 1.2 米，近景碰撞按层登记。各处天花检查上层楼板及楼梯下缘。钥匙、点图参观与触发事件沿用公共接口。

## 三个大跨与溢流井

| 空间 | 局部轴线和结构 | 动作与辨认线索 |
|---|---|---|
| 逆潮轮厅 | i −9…9，j 0…24。轮心 (0,14) 高出 B23 八米，半径约 31 米，轴线朝南，挑空到 62 米 | 橡木斗、双道铜箍、轮辐上的薄荷色灯和东侧高槽共用一根轴。刹钳控制转速与落水宽度 |
| 鲸骨暗河 | i −31…−15，j 24…50。三格宽的步道贴着鲸脊，左右河道各四格。B29 顶约 25.5 米，上方船厂楼板高差 26.88 米 | 分开的下颌、肩胛、鳍骨、34 节椎骨与 14 对渐收的肋骨。水面有断环涟漪 |
| 渡船礼堂 | i −9…9，j 40…63。双泊位各宽 38 米，拱顶高 54 米。桥西泊船，桥东沉钟，北端王座下方能穿行 | 黑金蓬舟随水面横摇，钟身侧倾，紫色冠灯与背后的月窗共同标出终点 |
| 溢流渠 | B12 的 i 35…39，j 55…57 留空。五口铜管向 B18 放水，两层相差 26.88 米 | 渠边可俯视悬环，从 55 房能反向看到管口与栏杆。下层水渍可踩过，井边有实体栏杆 |

## 视线和材质

地面用湿石板与窄幅铜条分出主线。暗河以骨白、铜绿和青磷灯定向，渡船换成紫色帷幕和暗金船舷。封闭的检修房以压力管、手轮、药瓶架、盐晶、棺台或兵器指示用途。构件取自原 Sculta 实体库，轮斗、骨骼、船壳、沉钟与流水用 Three.js 建成。样稿仅辅助构图。

B12 两座天井直接引用大道的实体天际线。98 朝西南望处于全城西北的主塔，86 朝南偏东看时计塔。两塔仍分别高 1,008、556 米，红窗中心 Y 744，钟盘 Y 452。保留原长桥错层与塔身遮挡。48° 镜头按 360×800 与 1280×760 校验。

## 组织参照

从[《晓月圆舞曲》区域图](https://www.castlevaniacrypt.com/aos-maps/)与[《血污》地下水道](https://www.nintendolife.com/guides/bloodstained-walkthrough-part-4-livre-ex-machina-and-forbidden-underground-waterway)研究水下支路如何回接入口。这里将绕行终点放在锈闸背后。[史东薇尔的高低分路](https://eldenring.wiki.gg/wiki/Stormveil_Castle)、[高墙](https://www.neoseeker.com/dark-souls-iii/walkthrough/High_Wall_of_Lothric)、[幽邃教堂](https://primagames.com/eguides/dark-souls-iii-eguide-steam/walkthrough/cathedral-of-the-deep)和[王城](https://www.neoseeker.com/dark-souls-iii/walkthrough/Lothric_Castle)用于比较先见后开的门和回程距离。[冷冽谷到亚诺尔隆德](https://www.neoseeker.com/dark-souls-iii/walkthrough/Irithyll_of_the_Boreal_Valley_%E2%80%93_Part_2)用于研究远处地标与高度变化。实际轮廓、坐标、构件和门位均在本项目内设计。
