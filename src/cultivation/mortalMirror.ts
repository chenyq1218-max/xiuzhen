import { DiscipleTrait, MortalRealmId } from './types';

export const MORTAL_MIRROR_STONE_COST = 80;
export const MORTAL_MIRROR_COOLDOWN_SEASONS = 2;

export interface MortalChoiceOption {
  id: string;
  label: string;
  stance: string; // e.g. 护道温情 / 铁血磨心 / 太上旁观
  hint: string;
  outcomeNarrative: string; // Supports {P} = patriarchName, {D} = discipleName
  patriarchExp: number;
  discipleExp: number;
  powerGain?: number;
  lifespanGain?: number;
  loyaltyDelta: number;
  prestigeGain?: number;
  grantTrait?: DiscipleTrait;
}

export interface MortalRealmScenario {
  id: MortalRealmId;
  name: string;
  eraTag: string;
  themeFocus: string;
  accentHex: string;
  summary: string;
  insightPreview: string;
  act1Title: string;
  act1Prompt: string; // Supports {P} and {D}
  act1Choices: MortalChoiceOption[];
  act2Title: string;
  act2Prompt: string;
  act2Choices: MortalChoiceOption[];
}

export function formatMortalText(template: string, patriarchName: string, discipleName: string): string {
  return template.replace(/\{P\}/g, patriarchName).replace(/\{D\}/g, discipleName);
}

export const MORTAL_REALMS: MortalRealmScenario[] = [
  {
    id: 'border_snow',
    name: '孤城雪夜 · 边关烽火世',
    eraTag: '兵戈铁血世',
    themeFocus: '战意淬炼 · 师徒生死托付',
    accentHex: '#B5332A',
    summary:
      '化作北境孤城中的老帅与年轻副将，大雪封关、外敌压境，于刀光剑影与家国抉择间淬炼无畏道心。',
    insightPreview: '偏重：弟子战力根基与修为、宗主杀伐悟道',
    act1Title: '第一幕 · 风雪断粮夜',
    act1Prompt:
      '尘缘镜光流转，你与「{D}」封禁修为，坠入大雪纷飞的雁门孤城。你化作鬓发斑白的守城老帅「{P}」，而「{D}」则是随你征战三载的少年副将。此刻城中粮尽援绝，敌军斥候已摸上北城箭楼，城内百姓哀鸿遍野。',
    act1Choices: [
      {
        id: 'bs_1_protect',
        label: '亲率亲兵死守缺口，命其退守内城护民',
        stance: '师恩护短 · 忠心大涨',
        hint: '大增弟子忠心，双双感悟守护之道',
        outcomeNarrative:
          '你横刀立于风雪缺口，将唯一一件御寒虎皮大氅披在「{D}」肩头。少年眼眶微红，连夜安顿城中妇孺后执戈赶回城头与你并肩浴血。',
        patriarchExp: 55,
        discipleExp: 65,
        powerGain: 10,
        loyaltyDelta: 12,
      },
      {
        id: 'bs_1_trial',
        label: '命其孤身夜袭敌营烧粮，不胜勿归',
        stance: '铁血磨砺 · 忠心下降但战力猛增',
        hint: '严酷试炼会降低弟子忠心，却极大激发其斗法潜能',
        outcomeNarrative:
          '你冷声下达军令。「{D}」虽觉师尊绝情，仍咬牙率三十死士冲入冰原火烧连营。一夜死战后，其眼神愈发凌厉如剑，心底却埋下一丝寒意。',
        patriarchExp: 70,
        discipleExp: 95,
        powerGain: 28,
        loyaltyDelta: -10,
      },
      {
        id: 'bs_1_observe',
        label: '静坐帅帐推演阵势，任其自行决断军机',
        stance: '顺道放手 · 悟道均衡',
        hint: '双方修为感悟极高，忠心小幅波动',
        outcomeNarrative:
          '你收起帅印闭目养神，将一城生杀交予「{D}」权衡。其在慌乱与决断间陡然开窍，以空城疑兵之计逼退敌军先锋。',
        patriarchExp: 85,
        discipleExp: 80,
        powerGain: 14,
        loyaltyDelta: 4,
      },
    ],
    act2Title: '第二幕 · 破城黎明劫',
    act2Prompt:
      '七日后援军仍无音讯，敌酋亲率十万铁骑撞开南门。火海漫天之中，一道仅容一人突围的暗道出现在你们面前，而帅旗之下仍有数百残兵死战不退。',
    act2Choices: [
      {
        id: 'bs_2_together',
        label: '毁掉暗道，师徒背靠背战至尘缘镜碎',
        stance: '生死与共 · 铭刻道心',
        hint: '大幅提升忠心，有几率令弟子领悟【红尘剑心】',
        outcomeNarrative:
          '你们相视一笑，拔刀斩断退路，于漫天风雪与铁蹄声中并肩死战至最后一息。镜碎梦醒时，两人的灵台俱被滚烫剑意涤荡一空！',
        patriarchExp: 90,
        discipleExp: 110,
        powerGain: 18,
        loyaltyDelta: 14,
        prestigeGain: 18,
        grantTrait: {
          name: '红尘剑心',
          effectText: '红尘悟道 · 战力 +28 · 修炼 +12%',
          powerBonus: 28,
          cultivationMult: 1.12,
        },
      },
      {
        id: 'bs_2_betray_test',
        label: '佯装投敌换取全城百姓活命，令其背负骂名突围',
        stance: '忍辱负重 · 极损忠心但悟绝世心境',
        hint: '忠心大降，但宗主与弟子皆获巨额大道感悟',
        outcomeNarrative:
          '你亲手震晕试图拼命的「{D}」送出暗道，自己孤身迎向敌阵。百年幻梦一朝苏醒，「{D}」虽明真相却仍心绪难平，然两人对苍生与大道的体悟已入化境！',
        patriarchExp: 135,
        discipleExp: 145,
        powerGain: 30,
        loyaltyDelta: -14,
        prestigeGain: 25,
        grantTrait: {
          name: '劫火淬心',
          effectText: '红尘劫火 · 战力 +35 · 破境 +8%',
          powerBonus: 35,
          breakthroughBonus: 0.08,
        },
      },
      {
        id: 'bs_2_escape',
        label: '携手护送孤老幼童潜出暗道，留得青山',
        stance: '仁心济世 · 稳健圆满',
        hint: '忠心稳定上升，双方获寿元与修为感悟',
        outcomeNarrative:
          '你劝住血气上涌的「{D}」，掩护残民退入山林重整河山。二十载后山河光复，两人于青松白雪间含笑坐化出镜。',
        patriarchExp: 80,
        discipleExp: 90,
        lifespanGain: 10,
        loyaltyDelta: 8,
        prestigeGain: 12,
      },
    ],
  },
  {
    id: 'jiangnan_scholar',
    name: '江南烟雨 · 书院科举世',
    eraTag: '文心尘网世',
    themeFocus: '心境打磨 · 宗主大道反哺',
    accentHex: '#1F6A5A',
    summary:
      '化身白鹿书院山长与寒门书生，经历十年寒窗、科场舞弊与朝堂风波，参悟世情冷暖与破境清明。',
    insightPreview: '偏重：宗主修为感悟、弟子破境与修炼加速',
    act1Title: '第一幕 · 杏花春试案',
    act1Prompt:
      '烟雨江南，你化作清贫书院山长「{P}」，收留了寄人篱下的寒门学子「{D}」。春闱将至，权贵子弟遣人送来千两白银，只求「{D}」在乡试考场中故意交白卷让出解元之位。',
    act1Choices: [
      {
        id: 'js_1_refuse',
        label: '当庭掷银于雨中，护徒堂堂正正赴考',
        stance: '清流风骨 · 忠心大涨',
        hint: '忠心上升，师徒道心通透',
        outcomeNarrative:
          '你将银票撕碎掷入青石雨水，执伞护送「{D}」步入贡院。那日雨声淅沥，少年心中铭记师尊脊梁如松。',
        patriarchExp: 65,
        discipleExp: 75,
        loyaltyDelta: 11,
        prestigeGain: 12,
      },
      {
        id: 'js_1_scheme',
        label: '教其收下银两却暗中呈递密折反制权贵',
        stance: '权谋入世 · 悟性极高但心生芥蒂',
        hint: '大量修为与宗主感悟，但忠心略降',
        outcomeNarrative:
          '你传授纵横权术，助「{D}」借力打力扳倒考官。虽一举高中，然「{D}」见识了师尊深沉城府，敬畏之余多了几分防备。',
        patriarchExp: 95,
        discipleExp: 90,
        loyaltyDelta: -6,
      },
      {
        id: 'js_1_withdraw',
        label: '焚毁考卷，带其游历名山大川写尽风物',
        stance: '逍遥出世 · 延年益寿',
        hint: '淡泊名利，增进寿元与修炼速度',
        outcomeNarrative:
          '你笑言功名不过纸上烟云，携「{D}」乘一叶扁舟遍游江南山水。十年诗酒唱和，尘心涤尽。',
        patriarchExp: 75,
        discipleExp: 70,
        lifespanGain: 12,
        loyaltyDelta: 7,
      },
    ],
    act2Title: '第二幕 · 庙堂白发雪',
    act2Prompt:
      '三十载光阴如流水，「{D}」已官拜翰林学士，却因直言进谏触怒天颜，贬谪岭南瘴疠之地。临行长亭外，寒鸦孤鸣，旧友星散。',
    act2Choices: [
      {
        id: 'js_2_accompany',
        label: '辞去山长之位，拄杖万里相送共赴岭南',
        stance: '亦师亦友 · 忠心暴涨',
        hint: '忠心大幅提升，弟子领悟【青灯文骨】',
        outcomeNarrative:
          '白发苍苍的你背起旧书箱，陪「{D}」在岭南结茅讲学二十载。大梦醒来，「{D}」泪洒襟怀，执弟子礼久久不愿起身。',
        patriarchExp: 100,
        discipleExp: 105,
        loyaltyDelta: 16,
        grantTrait: {
          name: '青灯文骨',
          effectText: '红尘文心 · 修炼 +18% · 破境 +7%',
          cultivationMult: 1.18,
          breakthroughBonus: 0.07,
        },
      },
      {
        id: 'js_2_cold',
        label: '闭门不见，只留一纸「世情如霜，自渡方成仙」',
        stance: '斩断依恋 · 忠心大跌但破境顿悟',
        hint: '弟子忠心下降，却换来极高修为与宗主大道反哺',
        outcomeNarrative:
          '「{D}」在雨中枯立三日未见师尊一面，心灰意冷独赴岭南。绝境中反倒看破红尘虚妄，一朝顿悟破茧而出！',
        patriarchExp: 145,
        discipleExp: 135,
        powerGain: 15,
        loyaltyDelta: -15,
        grantTrait: {
          name: '太上忘情',
          effectText: '斩断尘缘 · 修炼 +24% · 破境 +9%',
          cultivationMult: 1.24,
          breakthroughBonus: 0.09,
        },
      },
      {
        id: 'js_2_petition',
        label: '广邀江南士林联名上书，以清议保其平安',
        stance: '仁义守望 · 声望大涨',
        hint: '稳健提升宗门声望、修为与忠心',
        outcomeNarrative:
          '你奔走江南七州唤起千名学子联名请愿，终令朝廷改判。「{D}」由此洞悉人心向背之道，受益匪浅。',
        patriarchExp: 90,
        discipleExp: 95,
        loyaltyDelta: 9,
        prestigeGain: 30,
      },
    ],
  },
  {
    id: 'plague_village',
    name: '瘟疫荒村 · 悬壶济世世',
    eraTag: '苍生悲悯世',
    themeFocus: '济世丹心 · 寿元与造化',
    accentHex: '#267262',
    summary:
      '化作山野赤脚郎中与采药学徒，直面赤地千里与百年大疫，于生死无常中体悟造化生机。',
    insightPreview: '偏重：弟子寿元、慈悲丹心词条、宗门气运忠心',
    act1Title: '第一幕 · 荒村孤药罐',
    act1Prompt:
      '赤日炎炎，江南大疫横行。你与「{D}」化作山村老医与药童，背篓中仅剩三株救命雪莲。村口倒卧着十余名染疫流民，而「{D}」也已隐隐发热咳嗽。',
    act1Choices: [
      {
        id: 'pv_1_save_disciple',
        label: '先煎雪莲救治徒儿，再另寻草药救村',
        stance: '护徒心切 · 忠心骤升',
        hint: '忠心大涨，弟子寿元增加',
        outcomeNarrative:
          '你毫不犹豫将头锅雪莲汤喂给「{D}」，随后独入毒瘴深山另采奇草。醒来后的「{D}」感激涕零，誓死追随。',
        patriarchExp: 55,
        discipleExp: 65,
        lifespanGain: 12,
        loyaltyDelta: 14,
      },
      {
        id: 'pv_1_save_all',
        label: '以身试毒拆方熬成百人汤，令徒儿忍痛分药',
        stance: '大爱无私 · 造化顿悟',
        hint: '双方修为与寿元感悟极高，忠心温和上升',
        outcomeNarrative:
          '师徒二人强撑病体日夜煎药施粥，竟在九死一生间悟出以毒攻毒之古方，救活荒村三百口性命！',
        patriarchExp: 90,
        discipleExp: 85,
        lifespanGain: 14,
        loyaltyDelta: 6,
        prestigeGain: 18,
      },
      {
        id: 'pv_1_study',
        label: '冷眼记录疫病脉象，借凡人死生推演生机法则',
        stance: '冷酷求道 · 忠心大跌但修为暴涨',
        hint: '违背常情降低忠心，却极大加速悟道',
        outcomeNarrative:
          '你压下「{D}」的悲悯之心，命其逐一诊脉录案。「{D}」虽对师尊冷血心生寒意，却在生死一线间窥见了生命轮回的真谛。',
        patriarchExp: 115,
        discipleExp: 105,
        loyaltyDelta: -12,
      },
    ],
    act2Title: '第二幕 · 百草枯荣夜',
    act2Prompt:
      '大疫终平，然你因试药过多气血枯竭，油尽灯枯之际，昔日被救的村童们跪满破庙院落，手持野花祈求神医长生。',
    act2Choices: [
      {
        id: 'pv_2_pass_torch',
        label: '微笑将一生药典托付徒儿，安然坐化出镜',
        stance: '薪火相传 · 悟【慈悲丹心】',
        hint: '忠心大涨，弟子寿元大增且获丹心词条',
        outcomeNarrative:
          '你在夕阳药香中安详合眼，「{D}」接过染满草汁的药锄行医四十载，终在满头白发时梦醒出镜，周身生机盎然！',
        patriarchExp: 95,
        discipleExp: 95,
        lifespanGain: 18,
        loyaltyDelta: 14,
        grantTrait: {
          name: '慈悲丹心',
          effectText: '悬壶悟道 · 产率 +22% · 寿元 +25年',
          yieldMult: 1.22,
          lifespanBonus: 25,
        },
      },
      {
        id: 'pv_2_burn_life',
        label: '催动最后一缕残魂点化草木，强行续命十年教徒',
        stance: '逆天燃魂 · 极高修为反哺',
        hint: '双双获得巨额修为，忠心大增',
        outcomeNarrative:
          '你逆天借来山川草木生机，为「{D}」细讲十载天地枯荣之理。梦醒之后，师徒羁绊坚不可摧！',
        patriarchExp: 115,
        discipleExp: 120,
        lifespanGain: 10,
        loyaltyDelta: 12,
      },
      {
        id: 'pv_2_vanish',
        label: '不辞而别悄然离去，令其独自品味生离死别',
        stance: '孤寂悟道 · 忠心微降但宗主悟道深',
        hint: '忠心略降，宗主获得极高红尘感悟',
        outcomeNarrative:
          '清晨破庙人去楼空，唯有灶上温着一碗苦药。「{D}」寻遍群山不得，于怅然若失间洞明世事无常。',
        patriarchExp: 130,
        discipleExp: 100,
        lifespanGain: 12,
        loyaltyDelta: -8,
      },
    ],
  },
  {
    id: 'changan_merchant',
    name: '繁华长安 · 豪门商贾世',
    eraTag: '财欲情关世',
    themeFocus: '破除心魔 · 聚财与定力',
    accentHex: '#B58225',
    summary:
      '化身朱雀大街首富东家与掌柜，沉浸万贯家财、脂粉销金与商战背叛，拷问修道本心。',
    insightPreview: '偏重：声望与产率悟道、破除心魔稳固境界',
    act1Title: '第一幕 · 销金窟中局',
    act1Prompt:
      '十里长安灯火如昼，你化作富甲一方的巨贾「{P}」，「{D}」则是替你执掌丝绸商路的年轻掌柜。对手设下美人计与千金赌局，引诱「{D}」挪用商号银票。',
    act1Choices: [
      {
        id: 'cm_1_trust',
        label: '全然信任，亲手将全号印鉴交予徒儿压阵',
        stance: '疑人不用 · 忠心大增',
        hint: '忠心大幅提升，弟子定力大进',
        outcomeNarrative:
          '你连账簿都未曾过目，反将金库钥匙交到「{D}」手中。这份沉甸甸的信赖令其瞬间清醒，反手设局击溃对手！',
        patriarchExp: 60,
        discipleExp: 80,
        loyaltyDelta: 15,
        prestigeGain: 15,
      },
      {
        id: 'cm_1_trap',
        label: '将计就计任其堕入破产深渊，看其能否自拔',
        stance: '破而后立 · 忠心大降但修为猛涨',
        hint: '放任其吃尽苦头，忠心骤降但心魔尽消',
        outcomeNarrative:
          '你袖手旁观商号倾覆，令「{D}」一夜沦落街头受尽白眼。其在寒冬破窑中痛定思痛，虽怨你冷眼旁观，道心却如百炼精钢！',
        patriarchExp: 105,
        discipleExp: 115,
        powerGain: 16,
        loyaltyDelta: -13,
      },
      {
        id: 'cm_1_donate',
        label: '散尽半数家财修桥铺路，以功德化解商战',
        stance: '散财积德 · 声望大涨',
        hint: '宗门声望提升，忠心稳升',
        outcomeNarrative:
          '你笑言金银乃身外浊物，携「{D}」开仓赈灾修堤，万民称颂间不战而屈人之兵。',
        patriarchExp: 80,
        discipleExp: 75,
        loyaltyDelta: 8,
        prestigeGain: 32,
      },
    ],
    act2Title: '第二幕 · 繁华落尽时',
    act2Prompt:
      '三十年后商号冠绝天下，然金玉满堂却难买青春永驻。除夕夜雪落朱门，钟鼓齐鸣，你们登楼远眺万家灯火。',
    act2Choices: [
      {
        id: 'cm_2_toast',
        label: '举杯对饮，笑叹百年繁华皆为修仙资粮',
        stance: '财道通玄 · 悟【尘世通明】',
        hint: '平衡修为、产率词条与忠心',
        outcomeNarrative:
          '你们于飞雪琼楼举杯共饮，看穿红尘万丈皆是灵机流转。梦醒出镜，两人都觉神思清明！',
        patriarchExp: 95,
        discipleExp: 100,
        loyaltyDelta: 10,
        prestigeGain: 20,
        grantTrait: {
          name: '尘世通明',
          effectText: '红尘历练 · 产率 +25% · 修炼 +12%',
          yieldMult: 1.25,
          cultivationMult: 1.12,
        },
      },
      {
        id: 'cm_2_burn_ledger',
        label: '一把火焚毁万贯契书，令其体验一无所有之空境',
        stance: '顿悟真空 · 宗主修为暴涨',
        hint: '宗主获得极高修为，忠心略降',
        outcomeNarrative:
          '火光冲天而起，数十载心血化作飞灰。「{D}」初时惊怒，旋即在寂静雪夜中听见道音回响！',
        patriarchExp: 140,
        discipleExp: 115,
        loyaltyDelta: -8,
      },
      {
        id: 'cm_2_legacy',
        label: '将商号改建为千间义学，静待白首出镜',
        stance: '润物无声 · 忠心寿元双收',
        hint: '提升忠心、寿元与宗门声望',
        outcomeNarrative:
          '朱门化作琅琅书声，师徒二人在稚童笑语中含笑化光归返仙山。',
        patriarchExp: 85,
        discipleExp: 85,
        lifespanGain: 12,
        loyaltyDelta: 11,
        prestigeGain: 24,
      },
    ],
  },
  {
    id: 'peach_blossom',
    name: '渔舟唱晚 · 归隐桃源世',
    eraTag: '淡泊长生世',
    themeFocus: '自然之道 · 寿元与灵气契合',
    accentHex: '#2E8B78',
    summary:
      '化身深山老樵与垂钓少年，远离争锋杀伐，于春耕秋收、草木枯荣中参悟长生久视之真意。',
    insightPreview: '偏重：大幅增寿、稳升忠心、自然修炼感悟',
    act1Title: '第一幕 · 溪畔悟垂纶',
    act1Prompt:
      '群山深处桃花夹岸，你与「{D}」褪去仙袍，化作隐居老翁与山中少年。春雨初歇，「{D}」对着空空如也的鱼篓心浮气躁，问你为何不入世争雄。',
    act1Choices: [
      {
        id: 'pb_1_gentle',
        label: '烹茶煮笋，轻声点拨「慢即是快」的自然大道',
        stance: '春风化雨 · 忠心寿元双涨',
        hint: '大幅安抚心境，增加寿元与忠心',
        outcomeNarrative:
          '青烟袅袅间，你为「{D}」斟上一盏新茶。少年渐渐静下心来，听见溪水与草木呼吸同频。',
        patriarchExp: 65,
        discipleExp: 70,
        lifespanGain: 15,
        loyaltyDelta: 12,
      },
      {
        id: 'pb_1_labour',
        label: '罚其不许言修仙，劈柴挑水整整十载磨去锋芒',
        stance: '苦行磨性 · 忠心略降但根基暴涨',
        hint: '忠心小降，但修为与寿元根基深厚',
        outcomeNarrative:
          '日复一日的农耕苦役让「{D}」怨声载道，直到第十年春风拂面，一斧落下竟自然暗合天地韵律！',
        patriarchExp: 90,
        discipleExp: 105,
        powerGain: 16,
        lifespanGain: 12,
        loyaltyDelta: -7,
      },
      {
        id: 'pb_1_star',
        label: '夜半共卧渔舟观星斗流转，体悟宙宇沧桑',
        stance: '天人合一 · 宗主悟道深',
        hint: '宗主与弟子修为皆显著精进',
        outcomeNarrative:
          '银河倒映在静谧江面，师徒彻夜无言，却在星轨流转中各自捕捉到一缕仙道玄机。',
        patriarchExp: 100,
        discipleExp: 85,
        loyaltyDelta: 6,
      },
    ],
    act2Title: '第二幕 · 百年桃花雨',
    act2Prompt:
      '百年凡世弹指而过，当年青涩少年已双鬓染霜。最后一场桃花雨落满竹院，尘缘镜的召唤在天际悄然响起。',
    act2Choices: [
      {
        id: 'pb_2_eternal',
        label: '相约归山后共证长生，互赠一枝落英出镜',
        stance: '道途相伴 · 悟【桃源道体】',
        hint: '忠心暴涨，弟子寿元大增且获道体词条',
        outcomeNarrative:
          '桃花瓣在掌心化作点点灵光，百年宁静滋养了师徒元神，梦醒时两人眉宇间皆添仙气！',
        patriarchExp: 95,
        discipleExp: 95,
        lifespanGain: 24,
        loyaltyDelta: 15,
        grantTrait: {
          name: '桃源道体',
          effectText: '长生感悟 · 寿元 +35年 · 修炼 +15%',
          lifespanBonus: 35,
          cultivationMult: 1.15,
        },
      },
      {
        id: 'pb_2_shatter',
        label: '亲手折断桃树唤醒梦境，告诫莫恋凡尘安逸',
        stance: '棒喝惊梦 · 忠心下降但修为极高',
        hint: '打破温馨幻境降低忠心，换取巨额修为突破',
        outcomeNarrative:
          '百年桃树轰然倒塌，幻境瞬间支离破碎。「{D}」怔然回神，虽觉师尊不近人情，却彻底斩去贪恋安逸的念头！',
        patriarchExp: 135,
        discipleExp: 130,
        loyaltyDelta: -11,
      },
      {
        id: 'pb_2_flute',
        label: '临别合奏一曲渔舟唱晚，以音律入道',
        stance: '雅致圆满 · 全面均衡',
        hint: '修为、寿元、忠心与声望全面提升',
        outcomeNarrative:
          '竹笛与古琴和鸣于山水之间，余音绕梁直透尘缘镜外，令山门灵脉都为之轻颤！',
        patriarchExp: 95,
        discipleExp: 100,
        lifespanGain: 14,
        loyaltyDelta: 10,
        prestigeGain: 20,
      },
    ],
  },
  {
    id: 'jianghu_blade',
    name: '乱世江湖 · 恩仇快意世',
    eraTag: '侠义试心世',
    themeFocus: '极限战力 · 信任与背叛的试炼',
    accentHex: '#7F1D1D',
    summary:
      '坠入刀光血影的武林乱世，魔教悬赏十万两追杀师徒二人，于背叛传闻与决死一战中见证道心成色。',
    insightPreview: '偏重：极限战力根基、高风险高回报忠诚试炼',
    act1Title: '第一幕 · 断崖反间计',
    act1Prompt:
      '残阳如血，你化作身中奇毒的武林盟主「{P}」，「{D}」是你一手带大的关门弟子。魔教长老围堵断崖，竟当众亮出一封伪造的密信，声称「{D}」早已出卖师门换取解药！',
    act1Choices: [
      {
        id: 'jb_1_believe',
        label: '连信都懒得看，将后背完全亮给徒儿共战群魔',
        stance: '绝对信任 · 忠心飙升',
        hint: '忠心暴涨，师徒战意共振',
        outcomeNarrative:
          '你大笑三声震碎伪信，背身将命门托付给「{D}」。少年热泪滚烫，长剑出鞘竟迸发出超越凡俗的凌厉杀意！',
        patriarchExp: 70,
        discipleExp: 85,
        powerGain: 20,
        loyaltyDelta: 18,
      },
      {
        id: 'jb_1_test',
        label: '故意假装怀疑将其逐出崖边，逼其绝境独战',
        stance: '狠辣试心 · 忠心骤降但战力爆棚',
        hint: '极大损伤忠心，却令其激发惊人战力潜能',
        outcomeNarrative:
          '你的冷酷质问如冰刃刺心。「{D}」惨笑一声独闯魔教阵中杀得血流成河，虽保住性命，望向你的眼神却冰冷如铁。',
        patriarchExp: 100,
        discipleExp: 110,
        powerGain: 36,
        loyaltyDelta: -18,
      },
      {
        id: 'jb_1_expose',
        label: '冷静拆穿伪信破绽，反施离间令魔教内讧',
        stance: '智勇双全 · 稳健悟道',
        hint: '宗主与弟子皆获丰厚修为与声望',
        outcomeNarrative:
          '你三言两语点破墨迹与印泥破绽，反令魔教左右护法互相猜忌。「{D}」深服师尊智计，获益良多。',
        patriarchExp: 90,
        discipleExp: 80,
        powerGain: 12,
        loyaltyDelta: 8,
        prestigeGain: 15,
      },
    ],
    act2Title: '第二幕 · 绝顶论剑劫',
    act2Prompt:
      '十年后魔教覆灭，武林推举新任盟主。华山绝顶之上，唯有你与「{D}」二人持剑相对——江湖规矩，胜者为尊，败者退隐。',
    act2Choices: [
      {
        id: 'jb_2_handover',
        label: '收剑归鞘，微笑成全徒儿登顶武林至尊',
        stance: '托举成全 · 忠心满溢',
        hint: '忠心大增，弟子领悟【侠骨丹心】',
        outcomeNarrative:
          '你散去剑势，将盟主令牌亲手系于「{D}」腰间。绝顶云海翻涌，师徒情义化作滚滚灵机直冲九霄！',
        patriarchExp: 95,
        discipleExp: 115,
        powerGain: 22,
        loyaltyDelta: 15,
        grantTrait: {
          name: '侠骨丹心',
          effectText: '红尘侠意 · 战力 +32 · 破境 +8%',
          powerBonus: 32,
          breakthroughBonus: 0.08,
        },
      },
      {
        id: 'jb_2_full_power',
        label: '倾尽全力将其击败折剑，告诫仙途永无止境',
        stance: '严师压迫 · 忠心微损但战力暴增',
        hint: '小幅降低忠心，双方战力与修为暴涨',
        outcomeNarrative:
          '三百回合激战后你一指震断其长剑。「{D}」跪于绝顶雪地久久沉默，心中燃起誓要超越一切的滔天斗志！',
        patriarchExp: 130,
        discipleExp: 140,
        powerGain: 38,
        loyaltyDelta: -9,
        grantTrait: {
          name: '孤绝剑意',
          effectText: '绝顶悟剑 · 战力 +45 · 修炼 +10%',
          powerBonus: 45,
          cultivationMult: 1.1,
        },
      },
      {
        id: 'jb_2_draw',
        label: '以剑论道不分胜负，双双弃剑隐入云海',
        stance: '大道同归 · 宗主修为极高',
        hint: '宗主与弟子同步暴涨修为与忠心',
        outcomeNarrative:
          '双剑相交百招后同时抛入万丈云海，哈哈大笑声中尘缘镜化作漫天金雨洒落仙山！',
        patriarchExp: 120,
        discipleExp: 110,
        powerGain: 18,
        loyaltyDelta: 10,
      },
    ],
  },
];
