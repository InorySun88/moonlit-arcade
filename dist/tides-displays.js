// Wall order N E S W. Each object has east/north offsets in 3.8 m half bays and yaw in degrees (+Z faces south).
export const displays={
  0: ['falls sluice archive chart', 'gate 3 1 -90', 'chart -3 1 72', 'valve 3 -3 -169', 'ledger -3 -3 159', 'pump -7 -1 90', 'capstan 7 -1 -98', 'chalk 7 3 -78', 'stores -7 3 77'], // 逆潮闸
  1: ['falls chart weapons winch', 'winch -1 -1 106', 'guard -3 3 69', 'chart 1 5 -11', 'spears -1 -5 169', 'banner -3 9 0', 'chalk 1 9 -6', 'capstan 1 -7 -172', 'mooring -1 7 8', 'spearcase -3 -7 167', 'ore 1 -3 180'], // 轮下守闸队
  2: ['chart winch falls archive', 'brake 1 1 -11', 'chart -3 1 72', 'books -5 -3 90', 'valve 5 1 -79', 'tools -1 7 8', 'press 3 -5 180', 'chalk -9 3 78', 'pistons 7 -3 -90', 'stores -1 -5 169', 'gauge -9 -5 90', 'mill -9 -1 96'], // 制动钳室
  3: ['hearth chart falls pump', 'brazier 1 1 -11', 'pump -1 3 0', 'cask 5 -3 -111', 'furnace -3 3 11', 'rope 5 1 -79', 'cot -5 -5 180', 'tools 1 -7 -172', 'firecage -7 -1 98', 'chalk 5 5 -12', 'bench -7 5 77', 'stores 1 -3 -167', 'filter -3 -1 101'], // 泵房篝火
  4: ['windows archive lamps gear', 'axle -3 -3 169', 'hook 3 -1 -106', 'rope 5 3 -69', 'cargo -5 -1 90', 'capstan 9 -3 -103', 'pistons -9 3 90', 'tools -11 -3 103', 'winch 11 3 -77', 'cask -5 3 77', 'press -15 3 90', 'mill 15 -3 -101', 'anchor 7 -1 -98', 'chalk -17 -3 100', 'valve 17 3 -80', 'chainjack -1 1 13'], // 轮轴背廊
  5: ['gear pump falls archive', 'rocker 1 1 -11', 'pool -1 1 11', 'valve 5 -3 -101', 'chart -5 1 79', 'pistons -1 -7 180', 'gauge -7 -5 90', 'spill 9 1 -90', 'tools -3 -3 167', 'filter 13 -3 -101', 'chalk 5 1 -79', 'bench 9 -5 -103', 'mill -9 1 84', 'pipe 13 1 -90', 'rope -3 -9 167'], // 泵杆穿廊
  6: ['altar gear archive shrine', 'tongue 1 3 0', 'votive -1 1 21', 'books -3 -3 180', 'shrine 5 1 -79', 'bench -7 1 82', 'pew -3 7 0', 'banner 5 7 0', 'urns 1 7 -8', 'chart 1 -5 -169', 'bell 9 3 -90', 'candles -7 5 77'], // 铁舌祭坛
  7: ['winch weapons archive store', 'counterweight -1 1 8', 'spears 1 3 -18', 'armor 3 -3 -159', 'coin -5 1 79', 'ore 7 1 -90', 'spearcase -3 7 13', 'press -9 -3 90', 'tools -9 5 77', 'stores 3 7 -13', 'blade 7 -3 -103', 'chalk -5 -3 102', 'hammer 7 5 -77'], // 配重武库
  8: ['falls filter gear chart', 'twin 1 3 -11', 'pump -1 3 0', 'pool -5 1 79', 'cask 3 1 -72', 'mill 5 -5 -167', 'filter -1 -7 172', 'survey 5 7 -8', 'press -5 7 0', 'chalk 9 -1 -96', 'valve 7 3 -79', 'stores 3 -11 -167', 'jet -5 -11 169', 'pistons -9 3 90', 'pipe 9 7 -90', 'chute 1 7 0'], // 双滤池
  9: ['falls winch archive store', 'chute 1 1 0', 'salt -1 1 21', 'cargo 5 -3 -90', 'winch -5 1 79', 'tools -1 -7 172', 'sacks 5 5 -13', 'stores -7 -5 103', 'mill 11 -3 -103', 'cart -3 5 13', 'ore 3 -7 180', 'chalk -3 -3 168', 'press -7 5 90'], // 卸砂坝
  10: ['weapons falls winch chart', 'windlass -1 1 16', 'guard 1 1 -21', 'armor -5 -3 111', 'hook 5 1 -79', 'capstan -1 7 8', 'winch 1 -7 -172', 'banner 7 -5 -90', 'valve -7 5 79', 'chalk 9 5 -78', 'rope 11 -1 -95', 'gearstand 3 11 -13', 'cot -7 -7 180', 'cheststand -1 13 0'], // 铜绞盘卫士
  11: ['chart falls winch gear', 'well -1 -3 169', 'winch 1 -1 -164', 'chart 5 -3 -111', 'rope -3 -3 159', 'capstan 1 -9 -174', 'chainjack 9 -7 -103', 'press 9 -1 -90', 'mill -3 -7 167', 'gauge 5 -7 180', 'tools 5 -13 -167', 'gearstand -3 -11 167'], // 沉井西梯
  12: ['valve pump store gear', 'pipe 1 1 0', 'gate -1 3 0', 'rope -5 -3 111', 'ledger 5 1 -79', 'pistons 1 -7 180', 'pump 7 -5 -90', 'press -7 5 90', 'chalk 3 5 -12', 'valve -7 1 82', 'gauge -3 -7 180', 'mill 3 -3 -167', 'stores 7 5 -77'], // 铜管东梯
  13: ['net archive winch hearth', 'firecage -1 1 11', 'rope 1 3 -18', 'cask 3 -3 -159', 'net -5 1 79', 'mooring -5 -5 167', 'timber -3 7 11', 'netbox 5 3 -77', 'cot -1 -5 180', 'anchor -5 5 13', 'chalk -7 -1 98', 'stores 5 -5 -167'], // 缆房余烬
  14: ['ribs net chart falls', 'jaw 3 1 -80', 'net -3 1 72', 'harpoon -5 -1 101', 'whale 5 1 -79', 'chalk -9 3 78', 'ore 11 1 -90', 'oars -13 -1 90', 'lantern -9 -1 96', 'anchor 7 -1 -98', 'ribs -7 1 82', 'capstan 7 3 -77', 'filter -5 3 79', 'spearcase 15 1 -90', 'chimes -15 3 90'], // 鲸口沉滩
  15: ['shrine urn altar candles', 'moonboat -1 1 72', 'urn 1 1 -69', 'pall 1 5 0', 'votive 1 -5 -169', 'candles 1 -11 -175', 'urns 1 11 -5', 'chimes -1 -7 180', 'banner -1 7 0', 'lampstand -1 -3 180'], // 引魂侧廊
  16: ['ribs jet falls altar', 'tail 3 -1 -100', 'jet -3 -1 101', 'pearl 5 3 -81', 'shrine -5 -1 101', 'pool 9 -1 -96', 'anchor -9 3 77', 'reeds -13 -1 90', 'shell -5 3 90', 'chalk 13 3 -78', 'whale -9 -1 96', 'mooring 9 3 -77', 'candles 15 -1 -90', 'net -15 3 79'], // 鲸尾涌泉
  17: ['altar archive gear weapons', 'saltcell 1 1 -11', 'scale 1 3 -18', 'salt 5 -3 -111', 'guard -5 1 79', 'coin -3 -1 103', 'sacks -1 -7 172', 'ore 7 5 -90', 'cheststand 5 -9 180', 'chalk 7 1 -82', 'stores -5 -7 167', 'press 9 -5 -90', 'banner 1 -3 180', 'ledger 9 -9 -167'], // 盐税金库
  18: ['chart ribs falls lamps', 'ribs 1 -1 -107', 'salt -1 3 18', 'net -1 5 11', 'lantern -1 -5 169', 'netbox -1 -11 175', 'chalk -1 11 5', 'jaw 1 -7 -172', 'oars 1 7 -8', 'harpoon -1 -17 180', 'shell 1 17 0'], // 肋间滩道
  19: ['mast net fins chart', 'fins -1 -1 100', 'harpoon 1 3 -18', 'rope 1 5 -11', 'ribs 1 -5 -169', 'shell 1 -11 180', 'anchor 1 11 -5', 'netbox -1 -7 172', 'oars -1 7 8', 'lantern 1 -17 180', 'whale -1 15 0'], // 悬鳍栈道
  20: ['winch net weapons gear', 'net 1 1 -31', 'guard -1 3 18', 'spears -5 -3 111', 'cask 5 1 -79', 'hook 3 5 -13', 'netbox 1 -7 -172', 'press 7 -5 -90', 'oars -5 7 13', 'anchor -5 -9 167', 'chalk 11 1 -85', 'armor 5 -11 -167', 'winch -1 7 8', 'harpoon 11 -7 -103'], // 拖网哨
  21: ['falls hull store gear', 'wreck -1 1 31', 'crane 1 1 -8', 'timber -5 -3 101', 'winch -5 3 74', 'tools 7 1 -82', 'mooring -1 7 8', 'oars 3 -5 -167', 'drift 7 7 -12', 'cask -11 1 85', 'capstan 3 5 -13', 'anchor 7 -3 -103', 'rope -5 7 13'], // 废弃船坞
  22: ['altar urn candles tomb', 'bier 1 1 -23', 'pall -1 1 0', 'urn -5 -3 111', 'lantern 5 1 -79', 'urns 5 -5 -167', 'bench 1 7 -8', 'pew -5 5 0', 'candles -1 -7 172', 'banner 11 1 -90', 'chimes -7 1 90', 'tomb 5 5 -13', 'votive -7 9 13'], // 水葬甬道
  23: ['altar candles urn hull', 'upturned -1 1 16', 'votive 1 1 -21', 'shrine 3 -3 -169', 'cask -5 1 79', 'pew -5 -5 180', 'chimes -1 7 0', 'anchor 3 -9 -167', 'oars -1 -7 172', 'bench -9 -9 167', 'shell -9 -1 90', 'candles -5 -9 167'], // 覆舟龛
  24: ['ribs gear weapons chart', 'dragon 1 1 0', 'hull -3 1 72', 'chart -5 -3 111', 'rope 3 1 -72', 'tools 1 -7 -172', 'ribs 7 -3 -103', 'anchor -5 -9 167', 'banner -7 1 90', 'chalk 3 -3 -168', 'timber -1 -3 169', 'press -3 -7 180'], // 龙骨阶
  25: ['net hearth gear chart', 'fishlight 1 1 -11', 'cask -1 3 18', 'rope 5 -3 -111', 'lantern -3 1 79', 'lampstand -5 -5 180', 'mooring 5 5 -13', 'oars 1 -7 -172', 'stores -5 7 13', 'netbox 1 9 -6', 'anchor 9 1 -84', 'capstan 5 -7 -167', 'net 5 9 -13'], // 渔火返阶
  26: ['scales weapons archive shrine', 'scales -1 1 11', 'votive 1 3 -18', 'net -5 -3 111', 'fork 5 1 -79', 'shell 5 -5 180', 'banner -5 5 0', 'candles -1 -7 172', 'urns 5 7 -13', 'anchor 1 7 -8', 'scaleguard 9 -1 -96', 'pew -5 -7 180', 'mirror 9 5 -79'], // 鱼鳞龛
  27: ['urn pearl ribs archive', 'pearl 1 1 -9', 'ribs -1 3 17', 'coin 5 -3 -111', 'urn -3 1 72', 'shell -5 -5 180', 'scales 5 5 -11', 'netbox 1 -7 -172', 'urns -7 5 77', 'chalk -9 -1 96', 'ore 9 1 -90', 'banner -9 -9 180', 'gearstand 5 -9 -167', 'tomb -3 -9 167'], // 骸珠库
  28: ['falls stone winch chart', 'rift 1 1 -13', 'pick -1 3 18', 'crystal -1 -3 175', 'lantern 5 1 -79', 'ore 3 7 0', 'lampstone 3 -7 -167', 'cart 9 -3 -103', 'tools 9 5 -77', 'press -1 7 0', 'sacks -1 -7 172', 'winch 13 1 -90', 'drift 7 -9 -168'], // 河床裂巷
  29: ['falls pump gear chart', 'spill -1 1 0', 'valve 1 3 -11', 'pump 3 -3 180', 'gate -5 1 90', 'mill -5 -5 167', 'chute -11 -1 90', 'pistons -1 -7 180', 'hook 3 -7 -167', 'chalk 5 3 -78', 'gearstand -9 3 77', 'filter -9 -7 101', 'gauge -17 3 90'], // 倒灌管道
  30: ['stone weapons gear chart', 'drill -1 1 7', 'guard 1 1 -21', 'pick -5 -3 111', 'winch 5 1 -79', 'tools 1 -7 -172', 'ore -5 5 0', 'armor 7 -5 -103', 'hammer -9 1 84', 'press -5 -9 180', 'chalk 3 5 -12', 'cart -11 -7 103', 'lantern -13 5 79', 'shelfcase 3 -11 180', 'chainjack -13 -11 103', 'lampstone -13 -1 90', 'crystal 9 1 -85'], // 凿岩卫士
  31: ['pearl falls net archive', 'krill -1 1 11', 'crystal 1 3 -5', 'pearl 3 -3 -171', 'net -5 1 79', 'shell -5 -5 180', 'netbox 7 1 -82', 'reeds 1 -9 -174', 'jelly 9 -5 -101', 'anchor -9 5 77', 'lantern -11 -1 95', 'ice -5 5 5', 'lampstone -19 -1 90', 'fishlight -11 -9 101', 'grotto -17 -5 96', 'chimes 7 5 -90', 'oars 7 -9 -167', 'well -5 -9 169'], // 磷虾洞
  32: ['weapons armor tomb gear', 'lead 1 1 -31', 'armor -1 3 18', 'pall -5 -3 90', 'spears 5 1 -79', 'blade 1 -7 -172', 'banner 3 7 0', 'spearcase 7 -5 -103', 'chalk -7 1 82', 'tools -1 7 8', 'guard -3 -7 167', 'lampstand 3 -3 180', 'ore -7 -7 180'], // 铅衣队列
  33: ['hearth mast shrine lamps', 'furnace 1 1 -11', 'ferry -1 3 18', 'rope 5 -3 -111', 'cask -3 1 72', 'mooring -5 -5 167', 'bench 5 5 -13', 'oars 1 -7 -172', 'hammer 1 9 -6', 'cart 9 1 -84', 'cot 9 -7 -90', 'lantern 5 -7 -169', 'stores 5 11 -13', 'press -3 5 0'], // 摆渡人火炉
  34: ['tomb falls urn weapons', 'tomb -1 1 28', 'fall 1 3 -11', 'urn -5 -3 111', 'bier 3 1 -72', 'urns 5 -5 -167', 'lampstand -1 -7 180', 'pall -7 3 90', 'candles 9 3 -77', 'chimes 7 -1 -90', 'seal 3 -11 -169', 'bench -9 -1 96', 'bell -1 -11 180', 'pearl -9 -5 99'], // 铅棺水道
  35: ['pall urn altar candles', 'pall -1 1 0', 'incense 1 3 0', 'lantern 3 -3 -169', 'urn -5 1 79', 'shrine -5 3 79', 'banner -5 -5 180', 'urns 7 1 -82', 'pew 5 7 0', 'votive -1 9 6', 'candles 3 -9 -167', 'chimes -1 -7 180', 'lampstand 7 -5 -90', 'bench -7 7 13'], // 送葬旗道
  36: ['shrine candles falls urn', 'canopy 1 1 -11', 'shrine -1 3 11', 'votive -5 -3 111', 'urn 5 1 -79', 'candles 1 -7 -172', 'shell 7 -5 -90', 'urns -7 5 77', 'bench -5 -9 167', 'lampstand -11 1 90', 'pew 3 5 0', 'banner 5 -11 180', 'chimes -9 -7 90'], // 安魂水坛
  37: ['winch hull gear store', 'sled 1 1 -12', 'winch -1 1 16', 'hook 5 -3 -106', 'hull -5 1 79', 'stores -3 -5 167', 'capstan -9 -3 103', 'rope 7 1 -82', 'anchor -5 5 13', 'oars 1 -5 -169', 'timber -9 1 84'], // 挽船坡
  38: ['lamps winch bell gear', 'diving -1 1 11', 'rope 1 3 -18', 'well -5 -3 101', 'hook 3 1 -74', 'bell 5 7 0', 'gearstand 9 -1 -96', 'chalk 7 3 -78', 'chainjack -5 3 77', 'mooring 3 -3 -167', 'crane 3 11 -8', 'oars -1 -3 167', 'press 7 11 0'], // 潜钟阶
  39: ['hearth mast net lamps', 'fireboat -1 1 18', 'brazier 1 3 -11', 'wick 3 -3 -169', 'rope -5 1 79', 'oars -5 -5 167', 'pew 7 1 -90', 'lantern -1 9 6', 'mooring 7 -7 -167', 'anchor -1 -7 172', 'cot 3 7 0', 'firecage -5 5 11', 'chalk 3 11 -12', 'urns 7 5 -77'], // 灯船余火
  40: ['bell gear armor weapons', 'bell -1 1 0', 'guard 1 1 -21', 'spears -5 -5 159', 'armor 3 1 -72', 'chimes 1 -7 180', 'spearcase 7 -5 -103', 'hammer 3 5 -13', 'banner -1 5 0', 'survey 3 -3 -172', 'gearstand -5 -9 167', 'tools -1 -3 167', 'scales 7 -9 -169'], // 铜钟护卫
  41: ['gear bell chart winch', 'hourglass 1 1 -11', 'bell -1 3 0', 'chart 5 -3 -111', 'scale -5 1 79', 'gearstand -5 -5 167', 'hammer 5 5 -13', 'chimes 1 -7 180', 'survey -5 7 8', 'chalk 1 9 -6', 'press -11 1 90', 'banner 7 1 -90', 'tools 7 -11 -167', 'bench -5 -11 167', 'wick -9 -5 101', 'lampstand 7 9 0', 'books -11 5 90'], // 镂空钟腰
  42: ['hull winch tools mast', 'cradle 1 1 -14', 'timber -1 1 11', 'hook -5 -3 106', 'chart 3 1 -72', 'cart 1 7 -8', 'tools 1 -7 -172', 'chainjack -5 5 13', 'oars -9 1 84', 'press -7 -9 180', 'hammer -3 11 13', 'mooring -9 9 13', 'gearstand -1 17 0', 'cargo -5 17 0'], // 渡船修造厂
  43: ['lamps hull chart winch', 'shipyard 1 1 -8', 'lantern -1 1 11', 'timber 5 -3 -101', 'brazier -5 1 79', 'ribs 1 7 -8', 'lampstand -1 -7 180', 'oars -7 -5 103', 'anchor 7 5 -77', 'candles -7 7 13', 'stores 9 -7 -103', 'bench -3 5 13', 'ledger -3 -13 167', 'wick 9 -1 -96', 'banner -9 1 90'], // 船架灯窝
  44: ['store winch hull gear', 'drift -1 1 12', 'hook 1 1 -16', 'cargo -5 -3 90', 'cask 5 1 -79', 'timber -1 7 8', 'gearstand 1 -7 -172', 'mooring -7 5 77', 'tools 5 9 -13', 'cart -9 -7 103', 'press 3 5 0', 'chalk -5 11 12', 'hammer 1 13 0', 'pick -9 -1 96'], // 沉木仓
  45: ['tools ribs hearth gear', 'keelpress -1 1 19', 'furnace 1 3 -11', 'timber 3 -3 -169', 'hull -5 1 79', 'ribs -5 -5 167', 'press 7 1 -90', 'tools 5 7 -13', 'crane -1 9 6', 'brazier 1 -9 -174', 'gearstand 7 -7 -167', 'hammer -5 5 13', 'anchor -7 -9 167'], // 船肋弯坊
  46: ['ribs candles altar weapons', 'keel -1 1 0', 'shrine 1 3 -11', 'votive -5 -3 111', 'blade 3 1 -72', 'dragon 5 -5 180', 'pew -1 -7 180', 'urns -7 3 77', 'ribs 5 7 -13', 'candles 9 -1 -96', 'banner -7 -9 180', 'shell 7 3 -90', 'bench 11 -9 -103', 'lampstand 5 -9 180', 'incense 11 3 -90', 'seal 1 7 -8'], // 龙骨神龛
  47: ['mast armor chart gear', 'sail 1 1 0', 'coin -1 3 18', 'spears 5 -3 -111', 'armor -3 1 72', 'ore -5 -5 180', 'tools 5 5 -13', 'guard 1 -7 -172', 'chalk -5 7 12', 'anchor -9 -1 96', 'banner 9 1 -90', 'spearcase 1 7 -8', 'books -13 7 90', 'shell -13 -5 90', 'cargo 9 -5 -90', 'scale 9 7 -77'], // 黑帆宝库
  48: ['winch gear net store', 'crane 1 1 -8', 'cask -1 1 21', 'rope -1 -3 162', 'cargo 3 1 -90', 'chainjack 3 -7 -167', 'cart 9 -7 -103', 'hook -1 -7 172', 'capstan 3 -3 -167', 'stores 7 -5 -103'], // 吊钩台
  49: ['net winch gear chart', 'broken 1 1 -11', 'rope -1 1 21', 'winch 5 -3 -106', 'mast -5 1 79', 'capstan -3 -5 167', 'mooring -9 -3 103', 'chainjack -7 -9 167', 'lampstand 1 -5 180', 'tools 5 1 -79', 'netbox -9 1 84', 'chalk -7 -1 98'], // 残索道
  50: ['sluice pump gear chart', 'outfall 1 1 -11', 'pump -1 1 0', 'chart -5 -3 111', 'valve 5 1 -79', 'mill 1 7 -8', 'survey -5 5 8', 'capstan 9 -3 -103', 'press 9 5 -90', 'gauge 5 5 0', 'jet 5 -3 -101', 'gearstand -3 9 13', 'chalk 1 -3 -168'], // 东排水闸
  51: ['tomb candles altar urn', 'crypt -5 -1 -11', 'tomb -1 1 69', 'urn 3 -1 -108', 'key 1 5 -11', 'ledger -5 5 77', 'gate 7 3 -90', 'candles 5 9 -13', 'urns 7 -1 -98', 'chimes 1 9 0', 'banner 5 5 -90', 'shrine -1 7 8'], // 西墓穴闸
  52: ['bell altar pearl pall', 'sunk -3 3 11', 'shrine 3 3 -11', 'pearl -5 -3 99', 'pall 5 1 -90', 'pew -9 3 90', 'chimes 9 -3 -90', 'urns 7 7 -13', 'shell -11 -3 90', 'candles 11 3 -77', 'banner -5 7 0', 'votive 5 -3 -103', 'bell -13 7 90', 'mirror 17 1 -90', 'anchor -17 -1 90', 'lampstone 17 7 -77', 'brazier 15 -3 -101', 'cask -17 5 77'], // 沉钟湖
  53: ['seal archive armor urn', 'seal -1 1 11', 'urn 1 3 -18', 'tomb 3 -3 -159', 'books -5 1 90', 'pew -5 -5 180', 'chimes 7 1 -90', 'candles -3 7 13', 'chart 5 7 -13', 'urns 1 -9 -174', 'banner 9 -5 -90', 'key -9 5 77', 'lampstand 1 11 0', 'press -5 -11 180', 'shell 1 7 0', 'guard -5 13 13', 'gearstand -13 1 90', 'crystal -13 9 85', 'lampstone -9 -7 103', 'ledger 9 7 -77'], // 秘仪 · 封印
  54: ['mirror candles shrine chart', 'mirror 1 1 -11', 'moon -1 3 11', 'lantern -5 -3 101', 'shrine 5 1 -79', 'chimes 1 -7 180', 'chalk 3 7 -12', 'books 7 -5 -90', 'shell -7 5 90', 'lampstand -3 9 0', 'pew -5 -9 180', 'pearl 9 5 -81', 'banner -11 -3 90', 'survey 11 -1 -95', 'seal 9 -11 -169', 'urns 5 13 -13', 'chart -11 -11 167', 'lampstone -11 5 77', 'scale -3 13 13'], // 秘仪 · 镜影
  55: ['falls gear chart urn', 'forgotten -3 1 79', 'seal 1 1 -11', 'mirror 5 1 -79', 'urn -3 -3 159', 'gearstand 5 -5 -167', 'candles -1 7 8', 'chalk 5 7 -12', 'urns -1 -9 174', 'banner -9 -1 90', 'chart -7 7 13', 'pew -7 -7 180', 'chimes 5 -11 180', 'tomb 9 -1 -96', 'shelfcase -9 -13 180', 'lampstone 9 -9 -167', 'books -11 5 90', 'jet 9 5 -79', 'pool -3 -13 169', 'ledger -11 -7 103', 'valve 9 -13 -169'], // 秘仪 · 遗忘
  56: ['falls gear lamps chart', 'cascade 1 1 -11', 'rope -3 1 72', 'winch -5 -1 101', 'chart 5 1 -79', 'jet -1 1 11', 'mill -9 3 77', 'capstan 9 -1 -96', 'spill -9 -1 90', 'chalk 9 3 -78', 'anchor -7 1 82', 'cask -5 3 77', 'lantern 3 3 -11'], // 引潮台阶
  57: ['crystal gear store tools', 'crystal 1 1 -5', 'salt -1 3 18', 'pick 5 -3 -111', 'cargo -5 1 90', 'well -5 -5 169', 'ore 5 5 0', 'cart 9 1 -84', 'lampstone -9 5 77', 'tools -5 5 13', 'chalk 11 7 -78', 'sacks -9 -1 96', 'survey 15 3 -82', 'anchor -1 -5 169', 'hammer 9 -3 -103'], // 盐晶滩
  58: ['tools archive net boots', 'boots -1 1 31', 'cloth 1 3 -18', 'cask -5 -3 111', 'rope 3 1 -72', 'bench 5 -5 -167', 'cot -5 5 0', 'banner -1 9 0', 'press -9 1 90', 'tools -1 -5 169', 'ledger -5 1 79', 'books -9 -5 90'], // 晾鞋窗
  59: ['falls pump chart jet', 'grotto 1 1 -6', 'jet -1 3 11', 'apothecary 5 -3 -111', 'well -3 1 79', 'bench -5 -5 167', 'shelfcase 5 5 0', 'chalk -7 5 78', 'reeds -9 -1 96', 'mill 9 1 -84', 'shell 7 -9 180', 'filter 11 -5 -101', 'votive -7 -11 167', 'shrine -11 -5 101'], // 地底涌泉
  60: ['gear sluice winch pump', 'rust 1 -1 -90', 'axle -3 1 79', 'valve -3 5 11', 'hook -1 -5 169', 'gearstand 1 9 -6', 'mill 1 -9 -174', 'rustygear -3 -9 169', 'pump -3 9 0', 'chalk 1 3 -12', 'mooring -1 7 8'], // 锈闸
  61: ['ledger archive chart gear', 'ledger 1 1 -31', 'books -1 1 0', 'chart 5 -3 -111', 'scale -5 1 79', 'chalk -1 -7 172', 'pew -7 -5 90', 'shelfcase 9 1 -90', 'press 5 3 -90', 'survey 3 -7 -172', 'gauge -3 -3 180', 'lampstand 1 -3 180'], // 水位簿室
  62: ['archive mast bottles chart', 'medicine 1 1 -18', 'apothecary -1 3 18', 'cask -3 -3 159', 'books 5 1 -90', 'shelfcase -7 1 90', 'chalk 9 -3 -102', 'ledger 9 5 -77', 'mooring 5 5 -13', 'oars -7 -3 103', 'shell 5 -3 -90', 'lampstand -7 5 90', 'stores 1 -3 -167'], // 旧药船
  63: ['net falls winch gear', 'bollard 1 1 -11', 'hook -3 3 16', 'winch 5 -3 -106', 'net -3 1 72', 'cask -5 -5 167', 'cargo 3 3 0', 'capstan 9 3 -77', 'oars -9 3 77', 'mooring -7 -1 98', 'anchor -11 -5 103', 'stores 1 -5 -169', 'netbox 9 -5 -103', 'chalk 9 -1 -96'], // 系缆柱
  64: ['archive keys ledger chart', 'ticket 1 3 -18', 'ledger -1 3 18', 'books -3 -1 90', 'coin 3 1 -72', 'chalk 5 -5 -168', 'chart 5 7 -13', 'mooring 9 -1 -96', 'rope 7 3 -77', 'press -3 7 0', 'shelfcase 1 7 0', 'lantern -1 -5 169', 'banner 15 1 -90', 'bench 15 -3 -101'], // 船票亭
  65: ['store winch gear archive', 'sacks 1 1 -19', 'scale -3 1 72', 'cargo 5 -3 -90', 'pick -7 1 82', 'crane 5 1 -82', 'timber -5 -5 169', 'cart 1 -7 -172', 'ore 1 -13 180', 'stores -9 -9 167', 'tools -3 -9 167', 'cask 5 -7 -167', 'chalk -9 -5 102'], // 淤沙库
  66: ['chart pearl archive lamps', 'jelly 1 1 -79', 'lantern -1 3 11', 'net -1 5 11', 'pearl -1 -5 171', 'shell -1 11 0', 'lampstand 1 -9 180', 'reeds 1 7 -8', 'oars 1 -3 -167'], // 水母拱廊
  67: ['archive bell urn candles', 'resonator -1 1 11', 'shrine 1 3 -11', 'wick 3 -3 -169', 'pall -5 1 90', 'bell -5 -5 180', 'candles 7 1 -82', 'banner -3 7 0', 'chimes 3 9 0', 'pew -9 5 90', 'urns -11 -1 95', 'shell 7 -5 -90', 'chart -5 11 13', 'mirror -11 -5 101', 'lampstand 7 5 -90'], // 沉钟内腔
  68: ['net gear winch chart', 'ebb 1 1 -11', 'valve -1 3 11', 'winch -3 -3 164', 'ledger 5 1 -79', 'capstan 5 -5 -167', 'chalk -7 1 82', 'gearstand 3 7 -13', 'press -5 7 0', 'tools -1 -9 174', 'mill -7 -7 167', 'chainjack 9 5 -77', 'bell 5 -15 180', 'crystal 9 -9 -175', 'hook 1 -15 180', 'survey 9 -1 -96', 'chimes 5 -11 180'], // 退潮井
  69: ['chart gear ledger archive', 'survey -1 1 8', 'lampstone 1 1 -17', 'chart 3 -3 -159', 'cargo -5 1 90', 'stores -5 -5 167', 'chalk -9 5 78', 'cart -1 -7 172', 'tools -3 5 13', 'lampstand 3 5 0', 'ore -9 -1 90', 'gearstand 3 -7 -167', 'ledger -17 1 90', 'sacks -9 -7 103'], // 石板小巷
  70: ['falls jet valve shrine', 'pure 1 1 -10', 'filter -1 3 11', 'jet -3 -3 169', 'shrine 5 1 -79', 'mill 5 -5 -167', 'shell -7 1 90', 'reeds -9 -5 103', 'pool 9 5 -79', 'mist 1 -7 180', 'banner 5 5 0', 'lampstand 9 -1 -90', 'candles -7 5 77', 'survey 9 -7 -98', 'lantern -3 -7 169'], // 上游净池
  71: ['sluice winch gear archive', 'backgate -1 1 16', 'valve 3 3 -11', 'rope 3 -3 -159', 'guard -3 -1 108', 'chainjack -1 -7 172', 'key 9 3 -77', 'capstan 5 -9 -167', 'mill 7 -1 -98', 'gearstand 7 -5 -103', 'press -1 5 0', 'chalk 3 -7 -168'], // 铁栅背面
  72: ['pump falls filter chart', 'foundation 1 1 -9', 'gate -1 3 0', 'hook -5 -1 101', 'pump 3 -1 -90', 'mill 1 -7 -172', 'valve -7 5 79', 'gauge -7 1 90', 'capstan -5 3 77', 'gearstand -3 5 13', 'tools 3 3 -13'], // 水闸基座
  73: ['lamps winch store archive', 'manifest 1 1 0', 'crane -1 1 8', 'ledger 5 -3 -111', 'cask -5 1 79', 'scale -1 3 13', 'cart -1 -7 172', 'rope 5 5 -13', 'timber -5 7 11', 'mooring 1 9 -6', 'chalk 9 1 -84', 'stores -7 -7 167', 'ore 9 -7 -90', 'sacks 9 9 -13', 'winch -9 3 77', 'chimes -9 -1 90'], // 搁浅货栈
  74: ['falls ledger hearth chart', 'cot 1 1 0', 'guard -3 1 72', 'cloth -5 -3 111', 'brazier 3 -3 -169', 'ledger 7 1 -82', 'tools -9 3 77', 'cask -5 -9 167', 'bench 7 -3 -103', 'stores -9 -1 96', 'armor -1 -3 167', 'press -7 1 90'], // 水闸营地
  75: ['jet gear falls pump', 'cistern 1 1 -8', 'cascade -1 1 11', 'chart 3 -5 -159', 'well -5 3 79', 'mill -5 -5 167', 'pump 7 1 -90', 'valve -1 7 8', 'jet 5 5 -11', 'press 3 11 0', 'survey 7 -3 -98', 'gearstand -5 -1 101', 'gauge -1 11 0'], // 高架蓄水渠
  76: ['sluice gear winch chart', 'lock 1 1 -31', 'winch -1 3 16', 'axle -5 -3 101', 'chart 5 1 -79', 'gearstand 1 -7 -172', 'gate 3 7 0', 'capstan -7 5 77', 'chalk -5 -9 168', 'chainjack -7 1 82', 'tools -1 7 8', 'survey -1 -13 180'], // 斗门前廊
  77: ['chart weapons falls gear', 'sluicewheel -1 1 0', 'guard 1 3 -18', 'valve 3 -3 -169', 'ledger -5 1 79', 'mill -5 -5 167', 'armor 7 1 -82', 'banner -3 7 0', 'gauge -11 -1 90', 'spearcase 7 -5 -103', 'tools -9 3 77', 'press -1 -5 180'], // 高渠卫所
  78: ['jet lamps archive keys', 'drip 1 1 -11', 'lantern -1 1 11', 'well -5 -3 101', 'key 5 1 -79', 'lampstand -5 5 0', 'reeds 3 -5 -167', 'chalk 9 -3 -102', 'gearstand -7 1 82', 'mist -1 -5 180', 'mill 9 1 -84', 'capstan 7 -1 -98'], // 滴水密道
  79: ['falls keys weapons armor', 'thunder -1 1 11', 'key 1 1 -21', 'spears 3 1 -72', 'armor -3 1 72', 'guard -3 -3 167', 'spearcase 1 -7 -172', 'banner -7 5 90', 'blade -9 -1 96', 'cheststand -5 -9 180', 'tools 5 5 -13', 'books 5 -3 -90', 'lampstand -3 5 0', 'press -9 -5 90'], // 铜钥藏兵室
  80: ['candles lamps shrine hearth', 'bouquet -1 1 11', 'lantern 3 1 -79', 'wick -3 -3 169', 'brazier 3 -3 -169', 'candles -7 1 82', 'lampstand -7 -7 180', 'bench -5 5 13', 'urns 1 -7 -172', 'pew -11 -3 90', 'votive -11 5 77', 'banner 1 5 0', 'chimes -19 -1 90', 'shelfcase -13 -7 90', 'mirror -15 1 90'], // 灯芯龛
  81: ['falls pump pipes store', 'split -1 1 0', 'capstan 1 3 -14', 'pump 3 -3 180', 'rope -5 -1 101', 'chute -1 -7 180', 'valve 7 1 -82', 'filter -3 7 11', 'gearstand -9 3 77', 'chalk 5 -9 -168', 'mill -9 -5 103', 'jet -5 -5 169', 'tools -7 -9 167'], // 溢流阶梯
  82: ['jet winch valve chart', 'overflow 1 -1 -169', 'valve -1 -1 169', 'gate -3 -3 180', 'chart 5 -1 -101', 'mill -7 1 82', 'jet 7 7 -11', 'survey -7 7 8', 'press 11 -1 -90', 'pump -13 -1 90', 'capstan 7 3 -77', 'tools 11 7 -77', 'filter -13 3 79', 'rope -7 -3 103'], // 溢流渠
  83: ['armor weapons jet ledger', 'whiteguard -1 1 31', 'fork 3 1 -72', 'jet -1 3 11', 'ledger -3 -3 159', 'banner -7 1 90', 'spearcase 1 -7 -172', 'guard 3 7 -13', 'mill -5 7 13', 'oars -7 -7 167', 'chalk -11 -3 102', 'lampstand 5 -3 -90', 'valve -13 1 90'], // 白浪卫所
  84: ['mirror falls seal archive', 'court -1 1 11', 'moon 1 3 -11', 'jet 3 -1 -101', 'canopy -3 3 11', 'fall -5 -5 169', 'reeds 3 -7 -167', 'banner 7 3 -90', 'pearl -7 7 9', 'lampstand -7 -1 90', 'grotto -1 7 6', 'pew 11 -3 -90', 'chart -5 -9 167'], // 落水内庭
  85: ['weapons crystal armor gear', 'maelstrom 1 1 -11', 'fork 3 3 -21', 'armor -3 1 72', 'guard -1 -1 159', 'spears 1 -7 -172', 'key -5 -5 167', 'banner 5 -3 -90', 'cheststand -3 -11 180', 'tools 5 -11 -167', 'blade -3 5 13', 'chimes 5 -7 180', 'scaleguard 1 -19 180'], // 银叉藏兵室
  86: ['crystal jet candles pearl', 'cage 1 -1 -169', 'fall 1 -3 -169', 'votive 5 3 -69', 'shrine 1 1 -11', 'candles -1 7 8', 'lampstand 7 -3 -90', 'banner 1 -9 180', 'pew 5 9 0', 'jet 11 3 -79', 'shell 7 -9 180', 'bell 11 9 -90', 'wick 11 -7 -101'], // 落水灯龛
  87: ['crystal keys falls gear', 'aquagate 1 1 -6', 'crystal -1 3 5', 'key 5 -3 -111', 'valve -3 1 79', 'ice -5 -5 175', 'survey 1 -7 -172', 'ledger 1 9 -6', 'gearstand 9 1 -84', 'chalk -7 -1 98', 'filter 7 -9 -169', 'mill -3 7 13'], // 水晶闸门
  88: ['falls valve ledger store', 'divide -1 1 11', 'filter 1 3 -11', 'pump 3 3 0', 'chart -3 -1 108', 'mill -1 -7 172', 'gauge 5 -5 180', 'chalk -7 3 78', 'survey -7 -5 98', 'tools 9 3 -77', 'valve 7 -1 -98', 'jet 11 -5 -101', 'capstan -1 -15 180', 'rope 13 3 -77'], // 分水前廊
  89: ['crystal gear armor archive', 'prism -1 1 0', 'guard 1 3 -18', 'spears 3 -3 -159', 'scale -5 1 79', 'crystal -5 -5 175', 'armor -3 7 13', 'ore 5 7 0', 'chalk -1 -7 172', 'banner 1 11 0', 'spearcase 1 7 -8', 'pick 3 -7 -167', 'ledger -3 15 11', 'lampstand -7 7 0', 'hammer 5 3 -77', 'tools 1 15 0'], // 水晶卫所
  90: ['crystal falls ledger chart', 'veil -1 1 11', 'mirror 1 3 -11', 'lantern -3 -1 101', 'well 3 -3 -169', 'reeds -1 -7 172', 'candles -3 7 13', 'lampstand -7 3 90', 'pearl -7 -5 99', 'shell 5 7 0', 'netbox 5 -9 -167', 'mist -7 -1 90'], // 雾帘密道
  91: ['armor net weapons scales', 'gown -1 1 11', 'scaleguard 1 1 -21', 'fork 3 1 -72', 'net 3 -3 -159', 'armor -1 7 8', 'banner -7 5 90', 'guard 5 5 -13', 'spearcase -3 -3 167', 'cheststand 3 7 0', 'shell -5 3 90'], // 鳞甲藏兵室
  92: ['mirror archive jet candles', 'moonwell -1 1 11', 'wick -1 3 11', 'lantern 3 -3 -169', 'pool -3 -1 101', 'lampstand -1 -7 180', 'shrine 5 3 -79', 'pew -7 3 90', 'candles -7 -5 103', 'shell -1 9 0', 'mirror 5 -9 -169', 'chimes 9 -5 -90', 'pearl -5 -11 171', 'books 5 7 0', 'votive -7 7 13'], // 水镜灯龛
  93: ['fins jet chart falls', 'breach 1 1 -7', 'mist -1 3 0', 'jet 5 -5 -169', 'shrine -3 1 79', 'whale -5 -5 167', 'shell 7 3 -90', 'pool -5 7 11', 'pew -7 -1 90', 'chimes 1 7 0', 'chalk 1 -7 -172', 'reeds 5 -11 -167'], // 雾鲸天池
  94: ['pipes bell jet chart', 'organ 1 1 -20', 'jet -1 3 11', 'score -1 1 21', 'bell 5 -3 -90', 'chimes -1 -7 180', 'mill 5 5 -13', 'oars -5 -3 103', 'books -5 7 0', 'chalk 1 9 -6', 'gearstand 9 1 -84', 'survey 7 -9 -172', 'chart 7 13 -13', 'wick -5 -11 169', 'tools 11 7 -77', 'netbox 11 -5 -103', 'lampstone 1 -11 -175', 'reeds 11 -11 -167'], // 鸣泉前廊
  95: ['falls armor weapons ledger', 'fogguard -1 1 13', 'veil 1 3 -11', 'spearcase 3 -3 -159', 'lantern -5 1 79', 'guard -5 -5 167', 'banner 7 1 -90', 'lampstand -3 7 0', 'fork 5 7 -13', 'armor 1 -9 -174', 'mill 7 -7 -167', 'reeds 1 11 -5', 'netbox 5 11 -13'], // 白雾卫所
  96: ['pearl crystal tomb lamps', 'shards 1 1 -11', 'crystal 1 3 -5', 'pearl -1 -3 171', 'mirror -1 1 11', 'shell 7 1 -90', 'ice 5 -5 -175', 'wick 5 7 -11', 'books -1 9 0', 'candles 11 -3 -103', 'chimes 11 5 -90', 'pew 5 13 0', 'incense 9 17 0', 'shrine 9 11 -11'], // 碎月内庭
  97: ['weapons ribs armor gear', 'slippers 1 1 -11', 'harpoon -3 1 72', 'whale -1 3 18', 'armor 3 -1 -108', 'fork 5 1 -79', 'banner -5 -5 180', 'spearcase 3 7 -13', 'tools 7 -5 -103', 'guard -5 7 13', 'anchor -9 -1 96', 'cheststand -1 11 0', 'oars -7 3 77', 'scaleguard -13 7 77', 'pearl -13 -5 99', 'ledger 1 -5 -169'], // 鲸枪藏兵室
  98: ['crystal candles falls archive', 'frost -1 1 0', 'ice 3 -1 -95', 'pearl -3 3 9', 'wick -3 -3 169', 'shell 1 -7 180', 'lampstand 1 7 0', 'candles -9 -1 96', 'banner -5 -9 180', 'pew -5 9 0', 'crystal -9 5 85', 'chimes -7 -5 90', 'lantern 1 13 0', 'mirror -5 13 11', 'moon -9 -9 169'], // 冰潮灯龛
  99: ['falls chart gear valve', 'gaugepool -1 1 11', 'gate 1 3 0', 'chart 5 -3 -111', 'pump -5 1 90', 'reeds -1 -7 172', 'jet -3 7 11', 'moon -7 -5 101', 'survey 5 7 -8', 'filter 5 -9 -169', 'banner -11 1 90', 'lampstand 1 7 0', 'candles -7 9 13'], // 月潮水庭
  100: ['shrine gear weapons chart', 'orrery -1 1 11', 'valve 3 3 -11', 'ledger -1 3 18', 'banner 5 -3 -90', 'gauge -1 -7 180', 'gearstand -7 1 82', 'moon -5 7 11', 'books 1 9 0', 'lantern -7 -7 169', 'survey 7 7 -8', 'chalk 7 1 -82', 'chart 7 -9 -167', 'pew -5 13 0', 'cask -9 7 77'], // 月潮前廊
  101: ['armor mirror chart weapons', 'moonguard -1 1 31', 'banner 1 3 0', 'blade 3 -3 -159', 'moon -7 3 79', 'candles -1 -7 172', 'armor -7 -5 103', 'spears 5 -9 -167', 'guard 9 -5 -103', 'jet -5 -11 169', 'tools -7 -1 98', 'press 1 -13 180', 'chainjack -9 -13 167'], // 月潮卫所
  102: ['keys valve chart falls', 'rainbow -1 1 11', 'prism 1 1 0', 'mirror -5 -3 101', 'key 5 1 -79', 'crystal -1 7 5', 'lampstand 3 -5 180', 'shell -7 5 90', 'mist 7 7 0', 'books 9 -3 -90', 'chart 11 3 -77', 'pearl 3 5 -9', 'jet -5 15 11', 'scale -5 11 13', 'shrine 11 7 -79'], // 暗虹密道
  103: ['weapons armor archive chart', 'codex 1 1 0', 'blade -1 3 18', 'armor -3 1 72', 'moon 5 -3 -101', 'spearcase -1 -7 172', 'banner 5 5 0', 'cheststand -7 -3 90', 'books -5 7 0', 'chalk 1 9 -6', 'ledger 9 1 -84', 'guard 7 -9 -167', 'press 11 7 -90', 'candles 5 13 -13', 'pew -3 13 0', 'urns -5 -9 167'], // 月刃藏兵室
  104: ['mirror chart hull windows', 'sextant 1 1 -9', 'chart 1 3 -18', 'lantern -5 -5 169', 'brazier 3 -1 -101', 'chalk 1 -7 -172', 'moon -7 1 82', 'survey -7 7 8', 'lampstand -1 7 0', 'books -3 -11 180', 'gearstand 3 7 -13', 'pew -7 -9 180', 'valve -7 -15 169', 'bench -3 -15 169', 'candles -9 -5 103'], // 候潮露台
  105: ['valve chart shrine archive', 'horns 1 1 -23', 'chart -1 -1 159', 'well -1 3 11', 'valve 3 -3 -169', 'ledger 3 1 -77', 'gauge -1 -7 180', 'pump 3 -11 180', 'chalk 3 -7 -168', 'survey -3 -11 172', 'chimes -3 -5 180', 'rope 1 -5 -169'], // 听水台
  106: ['gear winch tools store', 'sheared 1 1 0', 'hook -1 1 16', 'timber -3 -3 169', 'pick 1 5 -11', 'gearstand 3 -7 -167', 'hammer -3 -9 167', 'capstan -3 5 13', 'tools 3 -3 -167', 'rustygear -1 -7 172', 'cart 1 -5 -169'], // 断齿架
  107: ['pall ledger hull candles', 'palanquin -3 3 10', 'pall 3 1 -90', 'lantern 5 -1 -101', 'ticket -5 1 79', 'pew 9 3 -90', 'candles -11 1 85', 'urns 13 -1 -90', 'anchor 9 -1 -96', 'tomb -7 -1 98', 'lampstand 7 1 -90', 'mast -17 1 90', 'banner 17 3 -90', 'ledger 17 -1 -90'], // 淹没的渡船礼堂
  108: ['urn pall altar tomb', 'incense -1 1 0', 'urn 1 -3 -162', 'tomb 1 -7 -172', 'votive -1 -3 162', 'urns -1 9 6', 'candles 1 5 -11', 'pall -1 -11 180'], // 送葬桥
  109: ['ribs net lamps chart', 'vertebra 1 1 -21', 'whale -1 1 19', 'lantern 1 -3 -169', 'harpoon -1 -3 162', 'shell -1 9 0', 'ribs -1 -7 172', 'jaw -1 5 10', 'lampstand -1 17 0', 'netbox 1 13 0', 'mooring 1 25 0'], // 鲸骨暗河
  110: ['tomb ledger seal pall', 'padlock 1 1 -31', 'tomb -3 1 72', 'key -3 -3 159', 'pall 5 1 -90', 'gate 5 -5 180', 'urns 1 7 -8', 'ledger -1 -9 174', 'banner 1 -5 180', 'candles 3 -9 -167', 'chimes -3 -7 180'], // 封铅门阶
  111: ['pall lamps urn bell', 'urntower 1 1 -31', 'pall -1 3 0', 'bell 5 -3 -90', 'lantern -5 1 79', 'chimes -5 -5 180', 'banner 5 5 0', 'urns -5 7 13', 'pew 9 1 -90', 'tomb -1 7 8', 'candles -1 -5 169', 'lampstand 5 1 -90', 'incense 13 1 -90'], // 葬仪东阶
  112: ['mast hull net tools', 'ebony 1 1 0', 'timber -1 1 11', 'rope -5 -3 111', 'lantern 5 1 -79', 'oars 5 -5 -167', 'drift 1 7 -8', 'tools -5 5 13', 'anchor -1 -7 172', 'mooring -9 1 84', 'crane -7 -9 172', 'capstan 5 5 -13', 'mill 5 -9 -167'], // 黑檀泊位
  113: ['altar store lamps mast', 'vigil -1 1 10', 'shrine 1 3 -11', 'clothboat 5 -3 -90', 'rope -5 -3 111', 'candles 7 5 -77', 'banner 11 -3 -90', 'oars -3 -7 167', 'pew 7 1 -90', 'mooring 1 7 -8', 'anchor 13 3 -77', 'shell -1 -3 180'], // 水手祭室
  114: ['pall keys lamps hull', 'tribute 1 1 -10', 'orrery -1 1 11', 'coin -3 1 72', 'cargo -3 -3 180', 'pall 5 1 -90', 'chalk 5 -5 -168', 'ore 1 7 0', 'stores -3 -9 167', 'banner 1 -7 180', 'mooring 5 5 -13', 'cart -3 5 13', 'cask 5 -9 -167'], // 贡船阶
  115: ['lamps mast tools ledger', 'loom -1 1 20', 'clothboat 1 1 0', 'ledger 5 -3 -111', 'cloth -5 1 79', 'banner -5 -5 180', 'shelfcase 1 -7 180', 'chalk 7 3 -78', 'stores 11 -3 -103', 'oars 7 -9 -167', 'press -3 -11 180', 'tools 3 -11 -167', 'spearcase 15 -3 -101'], // 叠帆作坊
  116: ['mast archive store winch', 'splinter 1 1 -10', 'hook -1 1 16', 'rope -3 -3 159', 'timber 5 1 -79', 'anchor -1 7 8', 'cargo 1 -7 180', 'oars 7 -5 -103', 'capstan -3 -11 167', 'hammer 3 11 -13', 'stores 3 5 -13', 'chainjack 5 -11 -167'], // 断桅坡道
}

// Corners in the same half-bay grid as the models. Each run joins adjacent
// corners under a water inlet, machine rail, timber dock, velvet runner or ice.
export const floors={
  0: 'W -5 3 -1 3 | W 1 3 5 3 5 -1 3 -1 | M -5 -1 -5 -3 -3 -3',
  1: 'W -1 7 1 7 1 3 | M -1 -1 -1 -5',
  2: 'M 1 1 3 1 3 3 | W 5 3 5 -5 1 -5',
  3: 'M -1 3 3 3 3 1 | W 5 3 5 -3 -1 -3',
  4: 'M -5 -3 -1 -3 -1 1 | W -11 3 -11 -3 -7 -3',
  5: 'M 1 1 5 1 5 -3 | W -7 1 -7 -5 -3 -5',
  6: 'V 1 3 3 3 3 5 | W 5 1 5 7',
  7: 'M -1 1 -3 1 -3 5 | W -9 -3 -9 3',
  8: 'W 3 3 7 3 7 5 3 5 | W 3 -1 7 -1 7 -3 3 -3 | M -3 3 1 3',
  9: 'W 1 3 3 3 3 -3 -1 -3 -1 1 | T -5 -3 -5 1',
  10: 'M -1 1 -3 1 -3 -3 | W -3 5 5 5',
  11: 'W -3 -3 -3 -7 1 -7 1 -3 -1 -3 | M 1 -1 5 -1',
  12: 'W 3 3 3 -3 -1 -3 | M -3 1 1 1',
  13: 'W 3 3 3 -5 | M -3 1 -1 1 -1 3',
  14: 'W 3 1 7 1 7 -1 | T -5 -1 -3 -1 -3 1',
  15: 'W -1 -3 -1 5 | V 1 1 1 7',
  16: 'W 1 -1 5 -1 5 1 | I -7 1 -3 1',
  17: 'M 1 1 5 1 5 3 | W -5 1 -5 -5 | V 1 -3 5 -3',
  18: 'W 1 -7 1 3 | T -1 1 -1 7',
  19: 'W -1 -3 -1 7 | T 1 -9 1 -3',
  20: 'W 1 3 3 3 3 -1 1 -1 | T -5 1 -5 5',
  21: 'T -3 -3 -3 5 1 5 | W 1 3 1 -1 -1 -1',
  22: 'V -1 1 3 1 3 3 | W 5 -3 5 5 | W -3 -3 -3 1',
  23: 'T -1 -1 -1 3 1 3 | W 3 -5 3 1 | V -3 -5 1 -5',
  24: 'T -5 -3 -1 -3 -1 1 | W 3 1 3 -5 -1 -5',
  25: 'W 1 1 3 1 3 5 | T -3 -3 -3 1',
  26: 'W -3 -1 -3 -5 1 -5 | V 1 1 5 1',
  27: 'V 1 1 3 1 3 -1 | W -5 -5 3 -5 | I 1 3 5 3',
  28: 'W 1 -3 3 -3 3 1 7 1 | M -1 1 -1 -3',
  29: 'W -3 1 1 1 1 3 | M -5 -3 -5 1 | W -3 -5 1 -5',
  30: 'M -1 1 1 1 1 5 3 5 | T -5 -5 -5 -1',
  31: 'W 1 1 3 1 3 3 | I -7 -3 1 -3 1 -5',
  32: 'M 1 1 5 1 5 -3 | T -3 3 1 3',
  33: 'M -1 3 -3 3 -3 1 | W 1 5 3 5 3 -3',
  34: 'W -5 -1 -5 1 1 1 1 -5 | V 3 -3 5 -3',
  35: 'V -3 1 -1 1 -1 5 | W 3 5 3 -1 | T 1 -5 3 -5',
  36: 'W -1 3 -3 3 -3 -1 1 -1 1 3 | W 5 -3 5 5 | V -3 -5 1 -5',
  37: 'T -3 1 3 1 | W 5 1 5 -1 1 -1',
  38: 'W 5 3 5 7 3 7 3 1 -1 1 | T -3 -3 1 -3',
  39: 'W 1 -1 3 -1 3 5 1 5 1 1 | V -3 -1 -3 3',
  40: 'V -1 1 -1 3 1 3 | T -3 -5 3 -5',
  41: 'M 1 1 1 3 3 3 | W 3 1 3 -3 -3 -3 -3 3',
  42: 'T -1 3 1 3 1 1 | W -3 5 -3 -3 | M 3 -3 3 -7',
  43: 'W -3 -3 -3 3 | W 3 3 3 -3 | T 1 -3 1 3',
  44: 'T -1 1 -1 5 -3 5 | W 3 5 3 7 -1 7 | M 1 1 3 1',
  45: 'T -1 1 -1 3 3 3 3 1 | M -5 -3 -5 3',
  46: 'V -1 1 -1 3 3 3 | W -3 -3 -3 -7 3 -7 3 -3',
  47: 'T 1 1 3 1 3 3 | V 1 -3 5 -3 | W -3 3 -3 5 1 5',
  48: 'M -1 1 1 1 1 -3 | W 3 -5 5 -5 5 -7',
  49: 'M -1 1 -1 -1 -5 -1 | T 1 -3 3 -3 3 1 | W -9 1 -5 1',
  50: 'W 1 1 1 3 5 3 5 -1 3 -1 | M -3 1 -1 1',
  51: 'W -1 1 -1 3 3 3 | V -5 -1 -3 -1 -3 3',
  52: 'W -5 -3 -5 1 -1 1 -1 3 | V 3 3 7 3',
  53: 'V -1 1 1 1 1 5 | W 3 3 3 -3 | T -3 -3 -3 3',
  54: 'W -5 -3 -5 5 -1 5 | W 3 5 3 1 1 1 | I -1 1 -1 3',
  55: 'W -3 5 -3 1 -5 1 -5 -5 | W 1 1 5 1 5 5 | V 1 3 3 3',
  56: 'W -5 -1 -3 -1 -3 1 -1 1 | W 5 3 5 -1 3 -1 | M 1 1 3 1',
  57: 'I -1 1 3 1 3 3 5 3 | W -5 -1 -5 -3 -1 -3',
  58: 'T -1 1 -1 3 1 3 | W 3 3 3 -3 -1 -3',
  59: 'W -5 -1 -5 1 -1 1 -1 3 | I 1 1 3 1 3 5',
  60: 'M -1 1 -1 5 | W 1 7 1 -3 -1 -3',
  61: 'T -1 1 3 1 3 3 | W -5 3 -5 -5 1 -5',
  62: 'T -3 -1 -3 1 1 1 | W -7 -3 -7 1 -5 1',
  63: 'M -3 1 1 1 1 -1 | W 5 -3 5 3',
  64: 'V -1 3 3 3 | T 1 1 5 1 5 -3',
  65: 'T -3 1 1 1 1 -3 | M -7 -1 -7 -5 -3 -5',
  66: 'W 1 5 1 1 1 -5 | V -1 -3 -1 3',
  67: 'V -1 -1 -1 1 1 1 | W 1 3 1 7 3 7 3 1',
  68: 'W -3 3 1 3 1 -1 -3 -1 -3 1 | M 3 3 3 -5',
  69: 'W -3 3 -3 -1 -5 -1 | T 1 1 1 -3',
  70: 'W -1 3 -1 -1 1 -1 1 3 | W 5 3 5 -3 | V -5 -3 -5 1',
  71: 'M -1 1 -1 -3 1 -3 | W 1 3 5 3 | T 5 1 5 -3',
  72: 'W -1 3 3 3 3 -1 -1 -1 | M 1 1 -1 1 | T -5 3 -5 -1',
  73: 'T -5 3 -1 3 -1 -1 | M 1 1 3 1 3 5 | W 7 3 7 -5',
  74: 'V -3 1 1 1 | W 3 1 5 1 5 -1 | T -5 -3 -5 -9',
  75: 'W -3 3 3 3 3 1 1 1 | W 1 5 1 7 | M -3 -3 1 -3',
  76: 'M 1 1 1 3 -1 3 | W -3 -3 5 -3 5 1',
  77: 'W -5 1 -1 1 -1 -3 1 -3 | M -3 3 1 3',
  78: 'M -1 1 1 1 | W -5 3 -5 -3 -1 -3 | W 3 1 3 -3 5 -3',
  79: 'V -3 -3 -1 -3 -1 1 | I -3 5 3 5 | T 1 1 5 1',
  80: 'V -5 1 -1 1 -1 5 | W -3 -3 1 -3',
  81: 'W -3 3 -3 7 | W 3 1 3 3 5 3 | M -1 1 1 1',
  82: 'W 1 -1 7 -1 7 5 | V -7 -1 -7 3',
  83: 'M -3 1 -1 1 -1 5 | W 3 -1 3 3 | T -7 -3 -3 -3',
  84: 'W -1 -3 -1 3 1 3 1 -3 3 -3 3 3 | V 1 5 3 5',
  85: 'W 1 1 1 3 3 3 3 -1 | I -3 -3 -1 -3 -1 -7',
  86: 'I 1 3 3 3 3 7 | W 1 -3 3 -3 3 1',
  87: 'W -3 -3 -3 1 1 1 1 5 | W 3 -3 3 -1 5 -1 | I -1 3 -1 7',
  88: 'W -3 -3 -3 1 1 1 1 -3 | W -7 -3 -5 -3 | M 3 1 5 1',
  89: 'I -1 1 -1 5 1 5 | W -3 -3 3 -3 | V 1 1 3 1',
  90: 'W -5 1 -3 1 -3 3 | I 1 5 1 1 3 1 | T 1 -3 5 -3',
  91: 'V -3 1 1 1 1 3 | M 3 1 3 5',
  92: 'W -3 3 -1 3 -1 1 | V 1 5 3 5 | W -3 -5 3 -5',
  93: 'I -5 1 -3 1 -3 -3 | W 1 1 1 -5 5 -5',
  94: 'M -5 3 -1 3 -1 5 1 5 | W 1 1 5 1 5 3 | V -1 -3 3 -3',
  95: 'I -3 3 1 3 1 7 | W -5 3 -5 -3 -3 -3 | M -1 1 3 1',
  96: 'W 1 1 1 5 3 5 | I 3 1 5 1 5 3 7 3 | V 5 -3 7 -3',
  97: 'V -3 1 1 1 1 5 | T 3 3 3 -3 | M -5 -3 -5 3',
  98: 'I -3 1 -3 5 1 5 1 1 | W -3 -3 1 -3',
  99: 'W -5 3 -1 3 -1 1 1 1 1 3 3 3 | V -3 -3 1 -3',
  100: 'W -3 5 -3 -1 1 -1 | M -1 1 1 1 | I 3 -3 3 3',
  101: 'V -1 1 1 1 1 5 | W 3 -5 3 -3 5 -3',
  102: 'W -3 3 -3 1 -1 1 | I 1 1 3 1 3 5 | T 5 -3 7 -3',
  103: 'V -1 3 1 3 1 1 | M -3 1 -3 -3 | W -1 -5 3 -5',
  104: 'M 1 1 1 5 | V -3 -5 1 -5 | W -7 -5 -7 -1',
  105: 'M -1 -1 1 -1 1 1 | W -1 3 3 3',
  106: 'W 1 5 1 3 | M -1 1 1 1 1 -3 | T -3 -3 -3 -7',
  107: 'V -3 3 -3 -1 | V 3 3 3 -1 | T -7 -1 -5 -1',
  108: 'V -1 1 -1 5 | V 1 -3 1 -7',
  109: 'W -1 3 -1 9 | T 1 -3 1 1 | W 1 11 1 17',
  110: 'V -3 1 1 1 1 5 | W -3 -3 -3 -5 -1 -5',
  111: 'V 1 1 1 3 5 3 | W 3 1 3 -3 1 -3',
  112: 'T 1 1 3 1 3 5 | W 5 3 5 -5 1 -5',
  113: 'W -1 1 -1 -1 3 -1 | V 3 1 3 5 5 5',
  114: 'T -3 -3 1 -3 1 -1 | W 3 3 3 -5 | V -1 1 1 1 1 5',
  115: 'V -3 1 1 1 | T 3 -3 3 -5 -3 -5',
  116: 'W -1 3 -1 5 1 5 | M 1 1 3 1 3 -1 | T -3 -3 1 -3 1 -5',
}
