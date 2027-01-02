window.APPV='1/2 17:15';
// 場所（緯度・経度は仮。現地で測って直す）と反応する距離（m）
window.PLACES={
  tatsumi:{lat:34.977042,lng:138.384942,r:22,name:'巽櫓（写真の場所）'},
  yajikita:{lat:34.977143,lng:138.384897,r:35,pre:150,name:'弥次喜多像（座標の場所）'},
  kacchu:{lat:34.975580,lng:138.384856,r:20,name:'城代橋の甲冑'},
  ieyasu:{lat:34.979464,lng:138.382787,r:22,name:'本丸の家康公像'}
};
// 管理者サイトのパスワード（数字3桁）のSHA-256。答えはリポジトリに書かない
window.ADMIN_HASH='620c9c332101a5bae955c66ae72268fbcd3972766179522c8deede6a249addb7';
// プレイの記録の送り先（PC01のサーバー。空にすると送らない）
window.LOG_URL='https://arglog.yuma.party/log';
window.HINT_WAIT_MS=3*60*1000;

// できている一九・松太郎の動画（無いものはチャットの文字で出る）
window.VID={ik6:'video/ik6.mp4?2',ik7:'video/ik7.mp4?2',ik8:'video/ik8.mp4?2',a:'video/a.mp4?5',ik3:'video/ik3.mp4?4',b:'video/b.mp4?4',ik4:'video/ik4.mp4?3'};

window.MATSU_IMG='img/matsu.jpg?1';
