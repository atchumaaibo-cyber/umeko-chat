// 場所（緯度・経度は仮。現地で測って直す）と反応する距離（m）
window.PLACES={
  tatsumi:{lat:34.97935,lng:138.38455,r:35,name:'巽櫓（写真の場所）'},
  yajikita:{lat:34.977143,lng:138.384897,r:35,name:'弥次喜多像（座標の場所）'},
  kacchu:{lat:34.97858,lng:138.38512,r:35,name:'城代橋の甲冑'},
  ieyasu:{lat:34.98025,lng:138.38140,r:40,name:'本丸の家康公像'}
};
// 管理者サイトのパスワード（ひらがな）のSHA-256。答えはリポジトリに書かない
window.ADMIN_HASH='ee7143789c60b18955eaf84a878e01f4ca7277826e4755a5bfe7ba43fe739870';
window.HINT_WAIT_MS=3*60*1000;
