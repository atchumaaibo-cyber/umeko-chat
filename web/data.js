// 街中リアル陣取りゲーム 試作 v1 ― 初期データ（管理画面から書き換えできる）
// 陣の座標は駿府城公園まわりの仮置き。実際の開催前に管理画面の「地図タップで陣を追加」で置き直す。
window.JINTORI_DEFAULT = {
  title: "街中リアル陣取り（仮）",
  center: [34.9775, 138.3838],
  hexSize: 28,            // 塗りマス（六角形）の半径 m
  arriveRadius: 25,       // 到着判定の半径 m（ここにGPS誤差を最大15m上乗せ）
  gpsSlack: 15,
  minutes: 90,            // 制限時間
  paintRings: [0, 1, 2, 3],   // クリア度0〜3 で塗れる広さ（何周ぶん）
  zoneBonus: 2,           // エリア独占で全陣の塗りが +何周
  stealNeed: 2,           // 敵の陣を奪うのに必要なクリア度
  teams: [
    { id: "pink", name: "ピンク", color: "#ff2d95" },
    { id: "lime", name: "ライム", color: "#a6f000" },
    { id: "cyan", name: "シアン", color: "#00b8ff" }
  ],
  zones: [
    { id: "N", name: "北エリア" },
    { id: "C", name: "お堀エリア" },
    { id: "S", name: "南エリア" }
  ],
  spots: [
    { id: "s1", name: "陣1 北門",       lat: 34.98035, lng: 138.38300, zone: "N", mission: "m_nazo1" },
    { id: "s2", name: "陣2 北の角",     lat: 34.98010, lng: 138.38560, zone: "N", mission: "m_tap" },
    { id: "s3", name: "陣3 家康公像",   lat: 34.97946, lng: 138.38279, zone: "N", mission: "m_memory" },
    { id: "s4", name: "陣4 西の堀",     lat: 34.97760, lng: 138.38050, zone: "C", mission: "m_diff" },
    { id: "s5", name: "陣5 公園の真ん中", lat: 34.97790, lng: 138.38330, zone: "C", mission: "m_riddle" },
    { id: "s6", name: "陣6 巽櫓",       lat: 34.97704, lng: 138.38494, zone: "C", mission: "m_estimate" },
    { id: "s7", name: "陣7 甲冑",       lat: 34.97558, lng: 138.38486, zone: "S", mission: "m_luck" },
    { id: "s8", name: "陣8 南西の角",   lat: 34.97520, lng: 138.38180, zone: "S", mission: "m_stop" },
    { id: "s9", name: "陣9 南の通り",   lat: 34.97400, lng: 138.38400, zone: "S", mission: "m_collect" }
  ],
  // 予備のミッション（交換券や陣の割り当て替えで使う）も含めた全ミッション
  missions: [
    { id: "m_nazo1", type: "answer", kind: "謎解き", title: "数字の並び",
      text: "□に入る数字は？\n\n2 → 6 → 12 → 20 → 30 → □",
      answers: ["42"], hints: ["となりとの差を書き出してみよう", "差は 4,6,8,10… と2ずつ増えている"],
      grade: "hint" },
    { id: "m_riddle", type: "answer", kind: "なぞなぞ", title: "ひらめき勝負",
      text: "使うときは投げて、使わないときは引き上げるものなーんだ？",
      answers: ["いかり", "錨", "イカリ", "碇"], hints: ["船の道具"], grade: "time", times: [30, 60, 120] },
    { id: "m_tap", type: "tap", kind: "スマホアクション", title: "10秒連打",
      text: "10秒間、ボタンをできるだけ多くタップ！チームで交代してもOK。", seconds: 10, levels: [40, 60, 80] },
    { id: "m_stop", type: "stop", kind: "スマホアクション", title: "ぴったり5秒",
      text: "時計は3秒で見えなくなる。ちょうど5.00秒でストップ！（1回勝負）", target: 5, levels: [0.5, 0.25, 0.1] },
    { id: "m_diff", type: "diff", kind: "間違い探し", title: "公園の間違い探し",
      text: "上と下の絵には違いが5つ。下の絵の違う所をタップ！（60秒）", seconds: 60, levels: [2, 4, 5] },
    { id: "m_estimate", type: "estimate", kind: "長さ推定", title: "目測チャレンジ",
      text: "目の前の櫓（やぐら）の屋根のいちばん上まで、地面から何メートル？\n（試作用の仮の答え 12m。開催前に実測で直す）",
      answer: 12, unit: "m", levels: [0.3, 0.15, 0.05] },
    { id: "m_luck", type: "luck", kind: "運勝負", title: "サイコロ2個",
      text: "サイコロを2個ふって、合計が 7以上で2段階、10以上で3段階。それ以外は1段階。" },
    { id: "m_collect", type: "collect", kind: "写真収集", title: "街の赤いもの",
      text: "5分以内に、次のものを撮ってこよう。チームで手分けOK。", seconds: 300,
      items: ["赤い看板", "ポスト", "自転車", "猫の絵か置物", "数字の7"], levels: [2, 3, 5] },
    { id: "m_memory", type: "memory", kind: "記憶力", title: "5秒で覚えろ",
      text: "8個の絵が5秒だけ出ます。そのあと16個の中から、出てきたものを全部選んで。", show: 5, count: 8, levels: [5, 7, 8] },
    { id: "m_sound", type: "judge", kind: "音声", title: "街の音を録れ",
      text: "次の音を録音して、みんなに聞かせよう。\n・信号機の音\n・鳥の声\n・お店のBGM",
      rubric: ["1つ録れた", "2つ録れた", "3つ全部録れた"], record: true },
    { id: "m_coop", type: "answer", kind: "協力", title: "二手に分かれて",
      text: "陣5の看板の最初の数字 × 陣6の看板の最後の数字 = ？\n（離れた仲間と連絡を取り合おう。試作用の仮の答え 24）",
      answers: ["24"], hints: [], grade: "time", times: [180, 300, 600] },
    { id: "m_nego", type: "keywords", kind: "交渉", title: "お店で合言葉",
      text: "協力店の人に「陣取り中です」と声をかけて、合言葉をもらおう。\n（試作用の仮の合言葉：みかん／さくら／ふじ）",
      answers: ["みかん", "さくら", "ふじ"], levels: [1, 2, 3] },
    { id: "m_photo", type: "place", kind: "写真から場所探し", title: "この景色はどこ？",
      text: "写真の場所を探して、その場所に立とう。早いほど高得点。\n（試作では写真の代わりに説明文。管理画面で写真と目的地を登録）",
      clue: "大きな石垣の角。お堀の水面がすぐ下に見える。", target: [34.97690, 138.38520], radius: 20, times: [180, 420, 900] }
  ]
};
