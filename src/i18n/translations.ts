import type { LevelTier } from '../game/levels';
import type { CasingStyle, Language, PlatformEdition } from '../game/storage';

export interface TranslationStrings {
  pageTitle: string;
  menuButton: string;
  menuTitle: string;
  close: string;
  tabs: {
    main: string;
    levels: string;
    settings: string;
  };
  actions: {
    hint: string;
    undo: string;
    reset: string;
    resetView: string;
  };
  levelLabel: string;
  parLabel: string;
  movesLabel: string;
  litLabel: string;
  prevLevel: string;
  nextLevel: string;
  casingTitle: string;
  casings: Record<CasingStyle, { name: string; desc: string }>;
  progressSummary: string;
  starsSummary: string;
  tiers: Record<LevelTier, string>;
  tierRanges: Record<LevelTier, string>;
  victory: {
    title: string;
    subtitleBoss: string;
    moves: string;
    par: string;
    newBest: string;
    nextLevel: string;
    replay: string;
  };
  settings: {
    language: string;
    edition: string;
    editionDesktop: string;
    editionMobile: string;
    sound: string;
    soundDesc: string;
    crossGuide: string;
    crossGuideDesc: string;
    controlsTitle: string;
    controlsDesktop: string;
    controlsMobile: string;
    rulesTitle: string;
    rulesBody: string;
    resetProgress: string;
    resetProgressConfirm: string;
    cancel: string;
  };
  lcd: {
    clear: string;
    lvl: string;
    mov: string;
    par: string;
  };
  on: string;
  off: string;
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  'zh-HK': {
    pageTitle: 'Lights Out 3D — 100 關實體電子機',
    menuButton: '選單',
    menuTitle: '遊戲選單',
    close: '關閉',
    tabs: {
      main: '主選單',
      levels: '100 關',
      settings: '設定',
    },
    actions: {
      hint: '提示',
      undo: '撤銷',
      reset: '重置本關',
      resetView: '重置視角',
    },
    levelLabel: '關卡',
    parLabel: '最優',
    movesLabel: '步數',
    litLabel: '亮燈',
    prevLevel: '上一關',
    nextLevel: '下一關',
    casingTitle: '實物外型',
    casings: {
      handheld: {
        name: '1A 經典掌上電子機',
        desc: 'Tiger 1995 復古造型、磨砂 ABS 機身與柔軟矽膠科技藍按鍵',
      },
      artisan: {
        name: '1B 桌面工藝燈光盒',
        desc: '深胡桃木底座、拉絲鋁合金面板與磨砂水晶透光方塊',
      },
      mechanical: {
        name: '1C 復古機械儀器板',
        desc: '重型噴砂鋼殼、內六角螺絲與導光機械鍵帽',
      },
    },
    progressSummary: '已通關 {cleared} / 100',
    starsSummary: '{stars} / 300 ★',
    tiers: {
      novice: '入門',
      apprentice: '基礎',
      tactician: '進階',
      expert: '專家',
      master: '大師',
    },
    tierRanges: {
      novice: '1–20',
      apprentice: '21–40',
      tactician: '41–60',
      expert: '61–80',
      master: '81–100',
    },
    victory: {
      title: '過關！',
      subtitleBoss: '恭喜完成全部 100 關終極挑戰！',
      moves: '步數',
      par: '最優解',
      newBest: '新紀錄',
      nextLevel: '下一關',
      replay: '重玩本關',
    },
    settings: {
      language: '語言',
      edition: '版本切換',
      editionDesktop: '電腦版',
      editionMobile: '手機版',
      sound: '實體音效',
      soundDesc: '不同外型會有專屬按鍵聲與過關音效',
      crossGuide: '鄰近輔助框',
      crossGuideDesc: '滑鼠停留時顯示十字聯動範圍（電腦版）',
      controlsTitle: '操作方式',
      controlsDesktop: '點擊按鍵切換燈光；按住背景拖曳自由旋轉 3D 機身；滾輪縮放；快捷鍵 H 提示 / Z 撤銷 / R 重置視角 / 1-3 切換外型 / M 選單。',
      controlsMobile: '輕點按鍵切換燈光；單指拖曳自由旋轉 3D 機身；雙指捏合縮放；所有設定與 100 關都收錄於右下角選單。',
      rulesTitle: 'Tiger Lights Out 規則',
      rulesBody: '按下一粒按鍵會同時切換它自己以及上下左右相鄰的燈（邊緣不會穿透）。將全部 25 粒科技藍燈熄滅即可過關！',
      resetProgress: '清除全部進度',
      resetProgressConfirm: '確定清除？',
      cancel: '取消',
    },
    lcd: {
      clear: 'CLEAR!',
      lvl: 'LVL',
      mov: 'MOV',
      par: 'PAR',
    },
    on: '開',
    off: '關',
  },
  'zh-CN': {
    pageTitle: 'Lights Out 3D — 100 关实体电子机',
    menuButton: '菜单',
    menuTitle: '游戏菜单',
    close: '关闭',
    tabs: {
      main: '主菜单',
      levels: '100 关',
      settings: '设置',
    },
    actions: {
      hint: '提示',
      undo: '撤销',
      reset: '重置本关',
      resetView: '重置视角',
    },
    levelLabel: '关卡',
    parLabel: '最优',
    movesLabel: '步数',
    litLabel: '亮灯',
    prevLevel: '上一关',
    nextLevel: '下一关',
    casingTitle: '实物外形',
    casings: {
      handheld: {
        name: '1A 经典掌上电子机',
        desc: 'Tiger 1995 复古造型、磨砂 ABS 机身与柔软硅胶科技蓝按键',
      },
      artisan: {
        name: '1B 桌面工艺灯光盒',
        desc: '深胡桃木底座、拉丝铝合金面板与磨砂水晶透光方块',
      },
      mechanical: {
        name: '1C 复古机械仪器板',
        desc: '重型喷砂钢壳、内六角螺丝与导光机械键帽',
      },
    },
    progressSummary: '已通关 {cleared} / 100',
    starsSummary: '{stars} / 300 ★',
    tiers: {
      novice: '入门',
      apprentice: '基础',
      tactician: '进阶',
      expert: '专家',
      master: '大师',
    },
    tierRanges: {
      novice: '1–20',
      apprentice: '21–40',
      tactician: '41–60',
      expert: '61–80',
      master: '81–100',
    },
    victory: {
      title: '过关！',
      subtitleBoss: '恭喜完成全部 100 关终极挑战！',
      moves: '步数',
      par: '最优解',
      newBest: '新纪录',
      nextLevel: '下一关',
      replay: '重玩本关',
    },
    settings: {
      language: '语言',
      edition: '版本切换',
      editionDesktop: '电脑版',
      editionMobile: '手机版',
      sound: '实体音效',
      soundDesc: '不同外形拥有专属按键声与过关音效',
      crossGuide: '邻近辅助框',
      crossGuideDesc: '鼠标悬停时显示十字联动范围（电脑版）',
      controlsTitle: '操作方式',
      controlsDesktop: '点击按键切换灯光；按住背景拖拽自由旋转 3D 机身；滚轮缩放；快捷键 H 提示 / Z 撤销 / R 重置视角 / 1-3 切换外形 / M 菜单。',
      controlsMobile: '轻点按键切换灯光；单指拖拽自由旋转 3D 机身；双指捏合缩放；所有设置与 100 关均收纳于右下角菜单。',
      rulesTitle: 'Tiger Lights Out 规则',
      rulesBody: '按下一颗按键会同时切换它本身以及上下左右相邻的灯（边缘不会穿透）。将全部 25 颗科技蓝灯熄灭即可过关！',
      resetProgress: '清除全部进度',
      resetProgressConfirm: '确定清除？',
      cancel: '取消',
    },
    lcd: {
      clear: 'CLEAR!',
      lvl: 'LVL',
      mov: 'MOV',
      par: 'PAR',
    },
    on: '开',
    off: '关',
  },
  en: {
    pageTitle: 'Lights Out 3D — 100 Levels',
    menuButton: 'Menu',
    menuTitle: 'Menu',
    close: 'Close',
    tabs: {
      main: 'Main',
      levels: '100 Levels',
      settings: 'Settings',
    },
    actions: {
      hint: 'Hint',
      undo: 'Undo',
      reset: 'Reset',
      resetView: 'Reset View',
    },
    levelLabel: 'Level',
    parLabel: 'Par',
    movesLabel: 'Moves',
    litLabel: 'Lit',
    prevLevel: 'Previous',
    nextLevel: 'Next',
    casingTitle: 'Hardware Casing',
    casings: {
      handheld: {
        name: '1A Classic Handheld',
        desc: 'Tiger 1995-inspired matte ABS shell with soft Tech Blue silicone pads',
      },
      artisan: {
        name: '1B Artisan Desk Box',
        desc: 'Dark walnut plinth, brushed aluminum deck & frosted acrylic prism keys',
      },
      mechanical: {
        name: '1C Industrial Mechanical',
        desc: 'Powder-coated steel chassis, hex cap screws & backlit PBT keycaps',
      },
    },
    progressSummary: 'Cleared {cleared} / 100',
    starsSummary: '{stars} / 300 ★',
    tiers: {
      novice: 'Novice',
      apprentice: 'Apprentice',
      tactician: 'Tactician',
      expert: 'Expert',
      master: 'Master',
    },
    tierRanges: {
      novice: '1–20',
      apprentice: '21–40',
      tactician: '41–60',
      expert: '61–80',
      master: '81–100',
    },
    victory: {
      title: 'Cleared!',
      subtitleBoss: 'All 100 levels conquered — master of Lights Out!',
      moves: 'Moves',
      par: 'Par',
      newBest: 'New Best',
      nextLevel: 'Next Level',
      replay: 'Replay',
    },
    settings: {
      language: 'Language',
      edition: 'Edition',
      editionDesktop: 'Desktop',
      editionMobile: 'Mobile',
      sound: 'Hardware Audio',
      soundDesc: 'Unique tactile switch sound per casing plus victory chime',
      crossGuide: 'Cross Guide',
      crossGuideDesc: 'Highlight affected orthogonal neighbors on hover (Desktop)',
      controlsTitle: 'Controls',
      controlsDesktop: 'Click keys to toggle lights; drag anywhere to orbit/tilt the 3D hardware; scroll to zoom. Keys: H Hint, Z Undo, R Reset View, 1–3 Casing, M Menu.',
      controlsMobile: 'Tap keys to toggle lights; drag with one finger to orbit/tilt the 3D unit; pinch to zoom. Open Menu in the bottom-right for all options.',
      rulesTitle: 'Tiger Lights Out Rules',
      rulesBody: 'Pressing any button toggles itself plus its orthogonal neighbors (up, down, left, right — no wrap-around). Turn off all 25 Tech Blue lights to clear each level!',
      resetProgress: 'Reset All Progress',
      resetProgressConfirm: 'Confirm Reset?',
      cancel: 'Cancel',
    },
    lcd: {
      clear: 'CLEAR!',
      lvl: 'LVL',
      mov: 'MOV',
      par: 'PAR',
    },
    on: 'ON',
    off: 'OFF',
  },
};

export function getStrings(lang: Language): TranslationStrings {
  return TRANSLATIONS[lang];
}

export function formatText(
  template: string,
  params: Record<string, string | number>,
): string {
  let out = template;
  for (const [key, value] of Object.entries(params)) {
    out = out.replaceAll(`{${key}}`, String(value));
  }
  return out;
}

export function getControlsText(lang: Language, edition: PlatformEdition): string {
  const s = TRANSLATIONS[lang].settings;
  return edition === 'mobile' ? s.controlsMobile : s.controlsDesktop;
}
