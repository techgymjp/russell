// 20言語の文言。並びは KEYS の順
const KEYS = ['title', 'start', 'loading', 'how', 'close', 'h1', 'h2', 'h3', 'h4', 'pc', 'accel', 'next', 'broke',
  'clear', 'walls', 'snow', 'top', 'again', 'home', 'share', 'copied', 'text', 'sound', 'lang', 't'];
const T = {
  ja: ['豪雪\u200bラッセル', '出発', '準備中', '遊び方', '閉じる',
    '線路をふさぐ雪の壁を、勢いで割って進もう。', '左下のボタンを押し続けると加速。', '離すと惰行。ブレーキはありません。', '雪が深いほど速度が落ちます。壁で止まると自動で後退し、助走をやり直します。',
    'スペースキーの長押しでも加速できます。', '加速', '次の壁', '突破！', '開通！', '割った壁', '飛ばした雪', '最高速度', 'もう一度', 'タイトルへ', 'シェア', 'コピーしました',
    '「豪雪ラッセル」で雪の壁を{n}枚割って、{t}トンの雪を飛ばした！最高{v}km/h', '音', '言語', 't'],
  en: ['Snow Plow Train', 'Start', 'Loading', 'How to play', 'Close',
    'Smash through the walls of snow blocking the line.', 'Hold the bottom-left button to speed up.', 'Let go to coast. There are no brakes.', 'Deeper snow slows you more. If a wall stops you, the train backs up by itself for another run.',
    'You can also hold the space bar.', 'GO', 'Next wall', 'Smashed!', 'Line open!', 'Walls smashed', 'Snow cleared', 'Top speed', 'Play again', 'Title', 'Share', 'Copied',
    'I smashed {n} snow walls and cleared {t} t of snow in Snow Plow Train! Top speed {v} km/h', 'Sound', 'Language', 't'],
  es: ['Tren Quitanieves', 'Salir', 'Cargando', 'Cómo jugar', 'Cerrar',
    'Atraviesa a toda velocidad los muros de nieve que bloquean la vía.', 'Mantén pulsado el botón de abajo a la izquierda para acelerar.', 'Suéltalo para avanzar por inercia. No hay frenos.', 'Cuanto más profunda es la nieve, más te frena. Si un muro te detiene, el tren retrocede solo para tomar impulso.',
    'También puedes mantener pulsada la barra espaciadora.', 'ACELERAR', 'Próximo muro', '¡Roto!', '¡Vía abierta!', 'Muros rotos', 'Nieve apartada', 'Velocidad máxima', 'Otra vez', 'Inicio', 'Compartir', 'Copiado',
    '¡He roto {n} muros y apartado {t} t de nieve en Tren Quitanieves! Velocidad máxima: {v} km/h', 'Sonido', 'Idioma', 't'],
  pt: ['Trem Limpa-Neve', 'Partir', 'Carregando', 'Como jogar', 'Fechar',
    'Atravesse com tudo os muros de neve que bloqueiam a linha.', 'Segure o botão no canto inferior esquerdo para acelerar.', 'Solte para seguir no embalo. Não há freios.', 'Quanto mais funda a neve, mais você perde velocidade. Se um muro parar o trem, ele recua sozinho para pegar impulso.',
    'Você também pode segurar a barra de espaço.', 'ACELERAR', 'Próximo muro', 'Rompeu!', 'Linha liberada!', 'Muros rompidos', 'Neve removida', 'Velocidade máxima', 'De novo', 'Início', 'Compartilhar', 'Copiado',
    'Rompi {n} muros e removi {t} t de neve em Trem Limpa-Neve! Velocidade máxima: {v} km/h', 'Som', 'Idioma', 't'],
  de: ['Schneepflug-Zug', 'Abfahrt', 'Lädt', 'Spielanleitung', 'Schließen',
    'Durchbrich mit Schwung die Schneewände auf dem Gleis.', 'Halte die Taste unten links gedrückt, um zu beschleunigen.', 'Lass los, um zu rollen. Es gibt keine Bremse.', 'Je tiefer der Schnee, desto mehr Tempo verlierst du. Bleibst du stecken, setzt der Zug von selbst zurück und nimmt neuen Anlauf.',
    'Du kannst auch die Leertaste gedrückt halten.', 'GAS', 'Nächste Wand', 'Durchbruch!', 'Strecke frei!', 'Durchbrochene Wände', 'Geräumter Schnee', 'Höchsttempo', 'Nochmal', 'Startseite', 'Teilen', 'Kopiert',
    'Ich habe in Schneepflug-Zug {n} Schneewände durchbrochen und {t} t Schnee geräumt! Höchsttempo: {v} km/h', 'Ton', 'Sprache', 't'],
  fr: ['Train Chasse-Neige', 'Départ', 'Chargement', 'Comment jouer', 'Fermer',
    'Foncez à travers les murs de neige qui bloquent la voie.', 'Maintenez le bouton en bas à gauche pour accélérer.', 'Relâchez pour rouler sur l’élan. Il n’y a pas de freins.', 'Plus la neige est profonde, plus vous ralentissez. Si un mur vous arrête, le train recule tout seul pour reprendre de l’élan.',
    'Vous pouvez aussi maintenir la barre d’espace.', 'ACCÉLÉRER', 'Prochain mur', 'Percé !', 'Voie ouverte !', 'Murs percés', 'Neige dégagée', 'Vitesse max', 'Rejouer', 'Accueil', 'Partager', 'Copié',
    'J’ai percé {n} murs et dégagé {t} t de neige dans Train Chasse-Neige ! Vitesse max : {v} km/h', 'Son', 'Langue', 't'],
  it: ['Treno Spazzaneve', 'Partenza', 'Caricamento', 'Come si gioca', 'Chiudi',
    'Sfonda di slancio i muri di neve che bloccano i binari.', 'Tieni premuto il pulsante in basso a sinistra per accelerare.', 'Rilascialo per procedere per inerzia. Non ci sono freni.', 'Più la neve è alta, più rallenti. Se un muro ti ferma, il treno arretra da solo per riprendere la rincorsa.',
    'Puoi anche tenere premuta la barra spaziatrice.', 'ACCELERA', 'Prossimo muro', 'Sfondato!', 'Linea libera!', 'Muri sfondati', 'Neve spalata', 'Velocità massima', 'Rigioca', 'Inizio', 'Condividi', 'Copiato',
    'Ho sfondato {n} muri e spalato {t} t di neve in Treno Spazzaneve! Velocità massima: {v} km/h', 'Audio', 'Lingua', 't'],
  ko: ['폭설 제설열차', '출발', '준비 중', '게임 방법', '닫기',
    '선로를 막은 눈벽을 힘차게 부수며 나아가세요.', '왼쪽 아래 버튼을 누르고 있으면 가속합니다.', '손을 떼면 관성으로 달립니다. 브레이크는 없습니다.', '눈이 깊을수록 속도가 더 떨어집니다. 벽에서 멈추면 자동으로 후진해 다시 도움닫기를 합니다.',
    '스페이스 바를 길게 눌러도 가속할 수 있습니다.', '가속', '다음 눈벽', '돌파!', '개통!', '부순 눈벽', '치운 눈', '최고 속도', '다시 하기', '타이틀로', '공유', '복사했습니다',
    '폭설 제설열차에서 눈벽 {n}개를 부수고 눈 {t}톤을 치웠다! 최고 {v}km/h', '소리', '언어', 't'],
  'zh-TW': ['豪雪\u200b除雪列車', '出發', '準備中', '玩法說明', '關閉',
    '憑著衝勁，撞開堵住鐵軌的雪牆。', '按住左下方的按鈕即可加速。', '放開後靠慣性滑行。沒有煞車。', '雪越深，速度掉得越多。被雪牆擋下時，列車會自動後退，重新助跑。',
    '也可以按住空白鍵加速。', '加速', '下一道雪牆', '突破！', '全線開通！', '撞開的雪牆', '清除的雪', '最高速度', '再玩一次', '回標題', '分享', '已複製',
    '我在《豪雪除雪列車》撞開了{n}道雪牆，清除了{t}噸雪！最高時速{v}km/h', '聲音', '語言', 't'],
  id: ['Kereta Pembajak Salju', 'Berangkat', 'Memuat', 'Cara bermain', 'Tutup',
    'Terobos dinding salju yang menutup rel dengan kecepatan penuh.', 'Tahan tombol kiri bawah untuk menambah kecepatan.', 'Lepaskan untuk meluncur. Tidak ada rem.', 'Makin dalam saljunya, makin berkurang kecepatanmu. Jika terhenti di dinding, kereta mundur sendiri untuk mengambil ancang-ancang lagi.',
    'Kamu juga bisa menahan tombol spasi.', 'GAS', 'Dinding berikutnya', 'Tembus!', 'Jalur terbuka!', 'Dinding ditembus', 'Salju disingkirkan', 'Kecepatan tertinggi', 'Main lagi', 'Beranda', 'Bagikan', 'Tersalin',
    'Aku menembus {n} dinding dan menyingkirkan {t} ton salju di Kereta Pembajak Salju! Kecepatan tertinggi {v} km/jam', 'Suara', 'Bahasa', 't'],
  ru: ['Поезд-снегоочиститель', 'В путь', 'Загрузка', 'Как играть', 'Закрыть',
    'Пробивайте с разгона снежные стены, перекрывшие путь.', 'Удерживайте кнопку слева внизу, чтобы разгоняться.', 'Отпустите — поезд покатится по инерции. Тормозов нет.', 'Чем глубже снег, тем сильнее падает скорость. Если стена остановит поезд, он сам отъедет назад для нового разгона.',
    'Можно также удерживать пробел.', 'ГАЗ', 'Следующая стена', 'Пробито!', 'Путь открыт!', 'Пробито стен', 'Убрано снега', 'Макс. скорость', 'Ещё раз', 'В начало', 'Поделиться', 'Скопировано',
    'Пробито снежных стен: {n}, убрано снега: {t} т в игре «Поезд-снегоочиститель»! Макс. скорость: {v} км/ч', 'Звук', 'Язык', 'т'],
  vi: ['Tàu Ủi Tuyết', 'Khởi hành', 'Đang tải', 'Cách chơi', 'Đóng',
    'Lấy đà phá tung những bức tường tuyết chắn đường ray.', 'Giữ nút ở góc dưới bên trái để tăng tốc.', 'Thả ra để tàu trôi theo quán tính. Không có phanh.', 'Tuyết càng dày, tốc độ càng giảm. Nếu bị tường chặn lại, tàu sẽ tự lùi để lấy đà lần nữa.',
    'Bạn cũng có thể giữ phím cách.', 'TĂNG TỐC', 'Tường kế tiếp', 'Phá tung!', 'Thông đường!', 'Tường đã phá', 'Tuyết đã dọn', 'Tốc độ cao nhất', 'Chơi lại', 'Màn hình chính', 'Chia sẻ', 'Đã sao chép',
    'Tôi đã phá {n} bức tường và dọn {t} tấn tuyết trong Tàu Ủi Tuyết! Tốc độ cao nhất {v} km/h', 'Âm thanh', 'Ngôn ngữ', 't'],
  tr: ['Kar Küreme Treni', 'Kalkış', 'Yükleniyor', 'Nasıl oynanır', 'Kapat',
    'Hattı kapatan kar duvarlarını hızla yarıp geç.', 'Hızlanmak için sol alttaki düğmeyi basılı tut.', 'Bırakınca tren kendi hızıyla süzülür. Fren yok.', 'Kar ne kadar derinse o kadar yavaşlarsın. Duvarda durursan tren kendiliğinden geri gidip yeniden hız alır.',
    'Boşluk tuşunu da basılı tutabilirsin.', 'HIZLAN', 'Sıradaki duvar', 'Yarıldı!', 'Hat açıldı!', 'Yarılan duvar', 'Temizlenen kar', 'En yüksek hız', 'Tekrar oyna', 'Ana ekran', 'Paylaş', 'Kopyalandı',
    'Kar Küreme Treni oyununda {n} duvarı yardım, {t} ton kar temizledim! En yüksek hız {v} km/sa', 'Ses', 'Dil', 't'],
  th: ['รถไฟกวาดหิมะ', 'ออกรถ', 'กำลังโหลด', 'วิธีเล่น', 'ปิด',
    'พุ่งทะลวงกำแพงหิมะที่ขวางรางรถไฟ', 'กดปุ่มซ้ายล่างค้างไว้เพื่อเร่งความเร็ว', 'ปล่อยปุ่มแล้วรถจะไหลต่อไปเอง ไม่มีเบรก', 'ยิ่งหิมะลึก ความเร็วยิ่งตก ถ้าติดกำแพง รถไฟจะถอยหลังเองเพื่อเร่งเครื่องใหม่',
    'กดปุ่มเว้นวรรคค้างไว้ก็เร่งได้', 'เร่ง', 'กำแพงถัดไป', 'ทะลุแล้ว!', 'เปิดเส้นทางแล้ว!', 'กำแพงที่ทะลวง', 'หิมะที่กวาด', 'ความเร็วสูงสุด', 'เล่นอีกครั้ง', 'หน้าแรก', 'แชร์', 'คัดลอกแล้ว',
    'ฉันทะลวงกำแพง {n} แห่งและกวาดหิมะ {t} ตันใน "รถไฟกวาดหิมะ"! เร็วสุด {v} กม./ชม.', 'เสียง', 'ภาษา', 'ตัน'],
  ar: ['قطار كاسحة الثلوج', 'انطلاق', 'جارٍ التحميل', 'طريقة اللعب', 'إغلاق',
    'اخترق بسرعتك جدران الثلج التي تسد السكة.', 'اضغط مطولًا على الزر في أسفل اليسار للتسارع.', 'اتركه ليواصل القطار سيره بالاندفاع. لا توجد مكابح.', 'كلما زاد عمق الثلج انخفضت سرعتك أكثر. إذا أوقفك جدار، يتراجع القطار تلقائيًا ليندفع من جديد.',
    'يمكنك أيضًا الضغط مطولًا على مفتاح المسافة.', 'تسارع', 'الجدار التالي', 'اختُرق!', 'فُتح الخط!', 'الجدران المخترقة', 'الثلج المُزاح', 'السرعة القصوى', 'العب مجددًا', 'الرئيسية', 'مشاركة', 'تم النسخ',
    'اخترقت {n} من جدران الثلج وأزحت {t} طن من الثلج في «قطار كاسحة الثلوج»! السرعة القصوى {v} كم/س', 'الصوت', 'اللغة', 'طن'],
  hi: ['बर्फ़ हटाने वाली ट्रेन', 'चलें', 'लोड हो रहा है', 'कैसे खेलें', 'बंद करें',
    'पटरी रोकती बर्फ़ की दीवारों को पूरी रफ़्तार से तोड़ते हुए बढ़ें।', 'रफ़्तार बढ़ाने के लिए नीचे बाईं ओर का बटन दबाए रखें।', 'छोड़ने पर ट्रेन अपने वेग से चलती रहेगी। ब्रेक नहीं है।', 'बर्फ़ जितनी गहरी, रफ़्तार उतनी कम होगी। दीवार में रुकने पर ट्रेन अपने आप पीछे हटकर फिर से दौड़ लगाती है।',
    'स्पेस बार दबाए रखकर भी रफ़्तार बढ़ा सकते हैं।', 'तेज़', 'अगली दीवार', 'टूट गई!', 'रास्ता खुल गया!', 'तोड़ी गई दीवारें', 'हटाई गई बर्फ़', 'सबसे तेज़ रफ़्तार', 'फिर खेलें', 'मुख्य पृष्ठ', 'शेयर करें', 'कॉपी हो गया',
    'मैंने "बर्फ़ हटाने वाली ट्रेन" में {n} दीवारें तोड़कर {t} टन बर्फ़ हटाई! सबसे तेज़ रफ़्तार {v} किमी/घंटा', 'आवाज़', 'भाषा', 'टन'],
  bn: ['তুষার সরানো ট্রেন', 'যাত্রা শুরু', 'লোড হচ্ছে', 'কীভাবে খেলবেন', 'বন্ধ করুন',
    'রেলপথ আটকে রাখা তুষারের দেয়াল সজোরে ভেঙে এগিয়ে যান।', 'গতি বাড়াতে নিচের বাঁ দিকের বোতাম চেপে ধরে রাখুন।', 'ছেড়ে দিলে ট্রেন নিজের গতিতে গড়িয়ে চলে। ব্রেক নেই।', 'তুষার যত গভীর, গতি তত কমে। দেয়ালে আটকে গেলে ট্রেন নিজেই পিছিয়ে আবার দৌড় শুরু করে।',
    'স্পেস বার চেপে ধরেও গতি বাড়াতে পারেন।', 'গতি', 'পরের দেয়াল', 'ভেঙেছে!', 'পথ খুলেছে!', 'ভাঙা দেয়াল', 'সরানো তুষার', 'সর্বোচ্চ গতি', 'আবার খেলুন', 'শুরুর পাতা', 'শেয়ার', 'কপি হয়েছে',
    'আমি "তুষার সরানো ট্রেন"-এ {n}টি দেয়াল ভেঙে {t} টন তুষার সরিয়েছি! সর্বোচ্চ গতি {v} কিমি/ঘণ্টা', 'শব্দ', 'ভাষা', 'টন'],
  ur: ['برف ہٹانے والی ٹرین', 'روانگی', 'لوڈ ہو رہا ہے', 'کھیلنے کا طریقہ', 'بند کریں',
    'پٹری روکنے والی برف کی دیواروں کو پوری رفتار سے توڑتے ہوئے آگے بڑھیں۔', 'رفتار بڑھانے کے لیے نیچے بائیں جانب کا بٹن دبائے رکھیں۔', 'چھوڑنے پر ٹرین اپنے زور پر چلتی رہے گی۔ بریک نہیں ہیں۔', 'برف جتنی گہری ہو، رفتار اتنی کم ہوتی ہے۔ دیوار میں رکنے پر ٹرین خود پیچھے ہٹ کر دوبارہ دوڑ لگاتی ہے۔',
    'اسپیس بار دبائے رکھنے سے بھی رفتار بڑھتی ہے۔', 'تیز', 'اگلی دیوار', 'ٹوٹ گئی!', 'راستہ کھل گیا!', 'توڑی گئی دیواریں', 'ہٹائی گئی برف', 'زیادہ سے زیادہ رفتار', 'دوبارہ کھیلیں', 'سرورق', 'شیئر کریں', 'کاپی ہو گیا',
    'میں نے "برف ہٹانے والی ٹرین" میں {n} دیواریں توڑ کر {t} ٹن برف ہٹائی! زیادہ سے زیادہ رفتار {v} کلومیٹر فی گھنٹہ', 'آواز', 'زبان', 'ٹن'],
  sw: ['Treni ya Kusafisha Theluji', 'Ondoka', 'Inapakia', 'Jinsi ya kucheza', 'Funga',
    'Vunja kwa kasi kuta za theluji zinazoziba reli.', 'Shikilia kitufe cha chini kushoto ili kuongeza kasi.', 'Ukiachilia, treni itaendelea kwa msukumo wake. Hakuna breki.', 'Theluji ikiwa na kina zaidi, kasi hupungua zaidi. Ukikwama ukutani, treni hurudi nyuma yenyewe ili kuanza mbio tena.',
    'Unaweza pia kushikilia kitufe cha nafasi.', 'KASI', 'Ukuta unaofuata', 'Umevunjika!', 'Njia imefunguka!', 'Kuta zilizovunjwa', 'Theluji iliyoondolewa', 'Kasi ya juu', 'Cheza tena', 'Mwanzo', 'Shiriki', 'Imenakiliwa',
    'Nimevunja kuta {n} na kuondoa tani {t} za theluji katika Treni ya Kusafisha Theluji! Kasi ya juu {v} km/saa', 'Sauti', 'Lugha', 't'],
  ta: ['பனி அகற்றும் ரயில்', 'புறப்படு', 'ஏற்றுகிறது', 'விளையாடும் முறை', 'மூடு',
    'தண்டவாளத்தை மறைக்கும் பனிச் சுவர்களை வேகமாக மோதி உடைத்துச் செல்லுங்கள்.', 'வேகம் கூட்ட, கீழே இடதுபுறம் உள்ள பொத்தானை அழுத்திப் பிடியுங்கள்.', 'விட்டால் ரயில் தன் வேகத்திலேயே ஓடும். பிரேக் இல்லை.', 'பனி ஆழமாக இருந்தால் வேகம் அதிகம் குறையும். சுவரில் நின்றுவிட்டால், ரயில் தானாகப் பின்சென்று மீண்டும் வேகமெடுக்கும்.',
    'ஸ்பேஸ் பாரை அழுத்திப் பிடித்தும் வேகம் கூட்டலாம்.', 'வேகம்', 'அடுத்த சுவர்', 'உடைந்தது!', 'பாதை திறந்தது!', 'உடைத்த சுவர்கள்', 'அகற்றிய பனி', 'அதிகபட்ச வேகம்', 'மீண்டும் ஆடு', 'முகப்பு', 'பகிர்', 'நகலெடுக்கப்பட்டது',
    '"பனி அகற்றும் ரயில்" விளையாட்டில் {n} சுவர்களை உடைத்து {t} டன் பனியை அகற்றினேன்! அதிகபட்ச வேகம் {v} கிமீ/மணி', 'ஒலி', 'மொழி', 'டன்'],
};
// 段階2（たたむ操作）の文言。同じ名前のものはこちらを使う
const KEYS2 = ["fold", "crossing", "switch", "perfect", "late", "early", "openEarly", "lateBy", "earlyBy", "score", "left", "pc", "h5", "h6", "text"];
const T2 = {
  ja: ["たたむ", "踏切", "ポイント", "見事！", "遅い！", "早い", "開くのが早い！", "{s}秒 遅れ", "{s}秒 早い", "得点", "残雪", "スペースキーで加速、→キーでたたみます。", "踏切とポイントの手前にある黄色い帯に入ったら、右下のボタンを押し続けて爪と翼をたたむ。緑の柱を過ぎたら離す。", "遅れると引っかかって速度が半分に。早すぎると雪が残ります。黄色い帯の中でたためば「見事」で、得点の倍率が上がります。", "「豪雪ラッセル」で{p}点！雪を{t}トン飛ばして「見事」{n}回"],
  en: ["FOLD", "Crossing", "Switch", "Perfect!", "Too late!", "Early", "Opened too soon!", "{s} s late", "{s} s early", "Score", "Snow left behind", "Space bar to speed up, → key to fold.", "When you reach the yellow strip before a crossing or switch, hold the bottom-right button to fold the blade and wings. Let go after the green posts.", "Too late and you catch, losing half your speed. Too early and snow is left behind. Fold inside the yellow strip for a “Perfect” and a higher score multiplier.", "I scored {p} in Snow Plow Train! {t} t of snow cleared, {n} perfect folds"],
  es: ["PLEGAR", "Paso a nivel", "Cambio de vía", "¡Perfecto!", "¡Tarde!", "Pronto", "¡Abriste antes de tiempo!", "{s} s tarde", "{s} s antes", "Puntos", "Nieve sin retirar", "Barra espaciadora para acelerar, tecla → para plegar.", "Al llegar a la franja amarilla antes de un paso a nivel o cambio de vía, mantén pulsado el botón de abajo a la derecha para plegar la pala y las alas. Suéltalo tras los postes verdes.", "Si llegas tarde, te enganchas y pierdes la mitad de la velocidad. Si te adelantas, queda nieve. Pliega dentro de la franja amarilla para lograr un «Perfecto» y subir el multiplicador.", "¡{p} puntos en Tren Quitanieves! {t} t de nieve apartadas y {n} pliegues perfectos"],
  pt: ["RECOLHER", "Passagem de nível", "Desvio", "Perfeito!", "Tarde!", "Cedo", "Abriu cedo demais!", "{s} s atrasado", "{s} s adiantado", "Pontos", "Neve deixada", "Barra de espaço para acelerar, tecla → para recolher.", "Ao chegar à faixa amarela antes de uma passagem de nível ou desvio, segure o botão no canto inferior direito para recolher a lâmina e as asas. Solte depois dos postes verdes.", "Se atrasar, o trem engancha e perde metade da velocidade. Se adiantar, sobra neve. Recolha dentro da faixa amarela para um “Perfeito” e um multiplicador maior.", "Fiz {p} pontos em Trem Limpa-Neve! {t} t de neve removidas e {n} recolhimentos perfeitos"],
  de: ["KLAPPEN", "Bahnübergang", "Weiche", "Perfekt!", "Zu spät!", "Früh", "Zu früh geöffnet!", "{s} s zu spät", "{s} s zu früh", "Punkte", "Liegen gelassen", "Leertaste zum Beschleunigen, Taste → zum Einklappen.", "Halte am gelben Streifen vor einem Bahnübergang oder einer Weiche die Taste unten rechts gedrückt, um Schar und Flügel einzuklappen. Lass nach den grünen Pfosten los.", "Zu spät: Du bleibst hängen und verlierst das halbe Tempo. Zu früh: Schnee bleibt liegen. Im gelben Streifen eingeklappt gibt es ein „Perfekt“ und einen höheren Multiplikator.", "{p} Punkte in Schneepflug-Zug! {t} t Schnee geräumt, {n}-mal perfekt eingeklappt"],
  fr: ["REPLIER", "Passage à niveau", "Aiguillage", "Parfait !", "Trop tard !", "Tôt", "Ouvert trop tôt !", "{s} s de retard", "{s} s d’avance", "Score", "Neige restante", "Barre d’espace pour accélérer, touche → pour replier.", "Dès la bande jaune avant un passage à niveau ou un aiguillage, maintenez le bouton en bas à droite pour replier la lame et les ailes. Relâchez après les poteaux verts.", "Trop tard, ça accroche et vous perdez la moitié de votre vitesse. Trop tôt, il reste de la neige. Repliez dans la bande jaune pour un « Parfait » et un meilleur multiplicateur.", "{p} points dans Train Chasse-Neige ! {t} t de neige dégagées et {n} repliages parfaits"],
  it: ["CHIUDI", "Passaggio a livello", "Scambio", "Perfetto!", "Tardi!", "Presto", "Aperto troppo presto!", "{s} s di ritardo", "{s} s di anticipo", "Punti", "Neve rimasta", "Barra spaziatrice per accelerare, tasto → per chiudere.", "Quando arrivi alla striscia gialla prima di un passaggio a livello o di uno scambio, tieni premuto il pulsante in basso a destra per chiudere lama e ali. Rilascialo dopo i pali verdi.", "Se tardi, ti agganci e perdi metà della velocità. Se anticipi, resta della neve. Chiudi dentro la striscia gialla per un “Perfetto” e un moltiplicatore più alto.", "{p} punti in Treno Spazzaneve! {t} t di neve spalate e {n} chiusure perfette"],
  ko: ["접기", "건널목", "선로 전환기", "훌륭해요!", "늦었어요!", "빨라요", "너무 빨리 펼쳤어요!", "{s}초 늦음", "{s}초 빠름", "점수", "남은 눈", "스페이스 바로 가속, → 키로 접습니다.", "건널목과 선로 전환기 앞의 노란 띠에 들어서면 오른쪽 아래 버튼을 눌러 제설날과 날개를 접으세요. 초록 기둥을 지나면 손을 떼세요.", "늦으면 걸려서 속도가 절반이 됩니다. 너무 빠르면 눈이 남습니다. 노란 띠 안에서 접으면 ‘훌륭해요’가 되어 점수 배율이 올라갑니다.", "폭설 제설열차에서 {p}점! 눈 {t}톤을 치우고 완벽하게 {n}번 접었다"],
  'zh-TW': ["收起", "平交道", "道岔", "漂亮！", "太慢了！", "太早", "太早張開！", "慢了{s}秒", "早了{s}秒", "得分", "殘雪", "空白鍵加速，→鍵收起。", "進入平交道或道岔前的黃色區段時，按住右下方按鈕收起雪鏟和側翼。通過綠色柱子後放開。", "太慢會卡住，速度減半。太早則會留下殘雪。在黃色區段內收起就是「漂亮」，得分倍率會提高。", "我在《豪雪除雪列車》得了{p}分！清除{t}噸雪，漂亮收起{n}次"],
  id: ["LIPAT", "Perlintasan", "Wesel", "Sempurna!", "Terlambat!", "Terlalu awal", "Terlalu cepat dibuka!", "Terlambat {s} dtk", "{s} dtk terlalu awal", "Skor", "Salju tersisa", "Tombol spasi untuk menambah kecepatan, tombol → untuk melipat.", "Saat memasuki garis kuning sebelum perlintasan atau wesel, tahan tombol kanan bawah untuk melipat bilah dan sayap. Lepaskan setelah tiang hijau.", "Jika terlambat, bilah tersangkut dan kecepatan tinggal setengah. Jika terlalu awal, salju tersisa. Lipat di dalam garis kuning untuk mendapat “Sempurna” dan pengali skor lebih tinggi.", "Skorku {p} di Kereta Pembajak Salju! {t} ton salju disingkirkan, {n} lipatan sempurna"],
  ru: ["СЛОЖИТЬ", "Переезд", "Стрелка", "Отлично!", "Поздно!", "Рано", "Рано раскрыли!", "Опоздание: {s} с", "Раньше на {s} с", "Очки", "Остался снег", "Пробел — разгон, клавиша → — сложить.", "У жёлтой полосы перед переездом или стрелкой удерживайте кнопку справа внизу, чтобы сложить нож и крылья. Отпустите после зелёных столбов.", "Опоздаете — зацепитесь и потеряете половину скорости. Поспешите — останется снег. Сложите в пределах жёлтой полосы — получите «Отлично» и больший множитель.", "{p} очков в игре «Поезд-снегоочиститель»! Убрано снега: {t} т, отличных складываний: {n}"],
  vi: ["GẬP", "Đường ngang", "Ghi tàu", "Tuyệt vời!", "Muộn rồi!", "Sớm", "Mở quá sớm!", "Muộn {s} giây", "Sớm {s} giây", "Điểm", "Tuyết còn lại", "Phím cách để tăng tốc, phím → để gập.", "Khi vào dải màu vàng trước đường ngang hoặc ghi tàu, giữ nút ở góc dưới bên phải để gập lưỡi ủi và cánh. Thả ra sau khi qua cột màu xanh lá.", "Muộn thì bị vướng và mất nửa tốc độ. Sớm quá thì tuyết còn sót lại. Gập trong dải vàng để được “Tuyệt vời” và tăng hệ số điểm.", "Tôi đạt {p} điểm trong Tàu Ủi Tuyết! Dọn {t} tấn tuyết, {n} lần gập hoàn hảo"],
  tr: ["KATLA", "Hemzemin geçit", "Makas", "Mükemmel!", "Geç kaldın!", "Erken", "Erken açtın!", "{s} sn geç", "{s} sn erken", "Puan", "Kalan kar", "Hızlanmak için boşluk, katlamak için → tuşu.", "Hemzemin geçit veya makastan önceki sarı şeride girince sağ alttaki düğmeyi basılı tutup bıçağı ve kanatları katla. Yeşil direkleri geçince bırak.", "Geç kalırsan takılır, hızının yarısını kaybedersin. Erken katlarsan kar kalır. Sarı şeridin içinde katlarsan “Mükemmel” olur ve puan çarpanın artar.", "Kar Küreme Treni oyununda {p} puan! {t} ton kar temizledim, {n} kez mükemmel katladım"],
  th: ["พับ", "ทางข้าม", "ประแจราง", "เยี่ยม!", "ช้าไป!", "เร็วไป", "กางเร็วไป!", "ช้าไป {s} วินาที", "เร็วไป {s} วินาที", "คะแนน", "หิมะที่เหลือ", "ปุ่มเว้นวรรคเพื่อเร่ง ปุ่ม → เพื่อพับ", "เมื่อเข้าแถบสีเหลืองก่อนถึงทางข้ามหรือประแจราง ให้กดปุ่มขวาล่างค้างไว้เพื่อพับใบกวาดและปีก ผ่านเสาสีเขียวแล้วจึงปล่อย", "ถ้าช้าจะเกี่ยวและความเร็วเหลือครึ่งเดียว ถ้าเร็วไปหิมะจะเหลือค้าง พับภายในแถบสีเหลืองจะได้ “เยี่ยม” และตัวคูณคะแนนเพิ่มขึ้น", "ฉันได้ {p} คะแนนใน \"รถไฟกวาดหิมะ\"! กวาดหิมะ {t} ตัน พับได้เยี่ยม {n} ครั้ง"],
  ar: ["اطوِ", "معبر السكة", "محوّل السكة", "رائع!", "متأخر!", "مبكر", "فتحت مبكرًا!", "تأخرت {s} ث", "بكّرت {s} ث", "النقاط", "الثلج المتبقي", "مفتاح المسافة للتسارع، ومفتاح → للطي.", "عند دخول الشريط الأصفر قبل المعبر أو المحوّل، اضغط مطولًا على الزر في أسفل اليمين لطي الشفرة والجناحين. اتركه بعد الأعمدة الخضراء.", "إذا تأخرت يعلق القطار ويفقد نصف سرعته. وإذا بكّرت يبقى الثلج. اطوِ داخل الشريط الأصفر لتحصل على «رائع» ويرتفع مضاعف النقاط.", "حصلت على {p} نقطة في «قطار كاسحة الثلوج»! أزحت {t} طن من الثلج مع {n} طيّات رائعة"],
  hi: ["मोड़ें", "फाटक", "कैंची", "शाबाश!", "देर हो गई!", "जल्दी", "जल्दी खोल दिया!", "{s} से. देर", "{s} से. जल्दी", "अंक", "बची बर्फ़", "रफ़्तार के लिए स्पेस बार, मोड़ने के लिए → कुंजी।", "फाटक या कैंची से पहले पीली पट्टी में आते ही नीचे दाईं ओर का बटन दबाए रखें, ताकि फाल और पंख मुड़ जाएँ। हरे खंभे पार होने पर छोड़ें।", "देर हुई तो ट्रेन अटकेगी और रफ़्तार आधी हो जाएगी। बहुत जल्दी की तो बर्फ़ बच जाएगी। पीली पट्टी के अंदर मोड़ने पर \"शाबाश\" मिलेगा और अंकों का गुणक बढ़ेगा।", "मैंने \"बर्फ़ हटाने वाली ट्रेन\" में {p} अंक बनाए! {t} टन बर्फ़ हटाई, {n} बार सही समय पर मोड़ा"],
  bn: ["ভাঁজ", "লেভেল ক্রসিং", "পয়েন্ট", "দারুণ!", "দেরি হয়েছে!", "আগে", "আগেই খুলেছেন!", "{s} সে. দেরি", "{s} সে. আগে", "স্কোর", "রয়ে যাওয়া তুষার", "গতি বাড়াতে স্পেস বার, ভাঁজ করতে → কী।", "লেভেল ক্রসিং বা পয়েন্টের আগে হলুদ দাগে ঢুকলে নিচের ডান দিকের বোতাম চেপে ধরে ফলা ও ডানা ভাঁজ করুন। সবুজ খুঁটি পেরোলে ছেড়ে দিন।", "দেরি হলে আটকে গিয়ে গতি অর্ধেক হয়ে যায়। বেশি আগে করলে তুষার রয়ে যায়। হলুদ দাগের মধ্যে ভাঁজ করলে \"দারুণ\" হয় এবং স্কোরের গুণক বাড়ে।", "\"তুষার সরানো ট্রেন\"-এ আমার স্কোর {p}! {t} টন তুষার সরিয়েছি, {n} বার নিখুঁত ভাঁজ"],
  ur: ["سمیٹیں", "پھاٹک", "کانٹا", "شاباش!", "دیر ہو گئی!", "جلدی", "جلدی کھول دیا!", "{s} سیکنڈ دیر", "{s} سیکنڈ جلدی", "اسکور", "باقی برف", "رفتار کے لیے اسپیس بار، سمیٹنے کے لیے → کلید۔", "پھاٹک یا کانٹے سے پہلے پیلی پٹی میں آتے ہی نیچے دائیں جانب کا بٹن دبائے رکھیں تاکہ پھل اور پر سمٹ جائیں۔ سبز کھمبوں کے بعد چھوڑ دیں۔", "دیر ہوئی تو ٹرین اٹکے گی اور رفتار آدھی ہو جائے گی۔ بہت جلدی کی تو برف رہ جائے گی۔ پیلی پٹی کے اندر سمیٹنے پر \"شاباش\" ملے گی اور اسکور کا ضرب بڑھے گا۔", "میں نے \"برف ہٹانے والی ٹرین\" میں {p} پوائنٹس بنائے! {t} ٹن برف ہٹائی، {n} بار بالکل صحیح وقت پر سمیٹا"],
  sw: ["KUNJA", "Kivuko cha reli", "Swichi ya reli", "Safi sana!", "Umechelewa!", "Mapema", "Umefungua mapema!", "Umechelewa s {s}", "Mapema kwa s {s}", "Alama", "Theluji iliyobaki", "Kitufe cha nafasi kuongeza kasi, kitufe cha → kukunja.", "Ukifika kwenye mstari wa njano kabla ya kivuko au swichi, shikilia kitufe cha chini kulia ili kukunja blade na mabawa. Achilia baada ya nguzo za kijani.", "Ukichelewa, treni itakwama na kupoteza nusu ya kasi. Ukiwahi mno, theluji itabaki. Kunja ndani ya mstari wa njano upate “Safi sana” na kizidishi kikubwa cha alama.", "Nimepata alama {p} katika Treni ya Kusafisha Theluji! Tani {t} za theluji zimeondolewa, mikunjo {n} safi"],
  ta: ["மடக்கு", "ரயில் கடவை", "தடமாற்றி", "அருமை!", "தாமதம்!", "சீக்கிரம்", "சீக்கிரம் திறந்தது!", "{s} நொடி தாமதம்", "{s} நொடி முன்பே", "மதிப்பெண்", "மீந்த பனி", "வேகம் கூட்ட ஸ்பேஸ் பார், மடக்க → விசை.", "ரயில் கடவை அல்லது தடமாற்றிக்கு முன் மஞ்சள் பட்டைக்குள் வந்ததும், கீழே வலதுபுறம் உள்ள பொத்தானை அழுத்திப் பிடித்து கலப்பையையும் இறக்கைகளையும் மடக்குங்கள். பச்சைத் தூண்களைக் கடந்ததும் விடுங்கள்.", "தாமதமானால் சிக்கி வேகம் பாதியாகும். மிக முன்பே மடக்கினால் பனி மீந்துவிடும். மஞ்சள் பட்டைக்குள் மடக்கினால் \"அருமை\" கிடைத்து மதிப்பெண் பெருக்கி உயரும்.", "\"பனி அகற்றும் ரயில்\" விளையாட்டில் {p} மதிப்பெண்! {t} டன் பனி அகற்றி, {n} முறை சரியாக மடக்கினேன்"],
};
export const LANGS = { ja: '日本語', en: 'English', es: 'Español', pt: 'Português', de: 'Deutsch', fr: 'Français', it: 'Italiano', ko: '한국어',
  'zh-TW': '繁體中文', id: 'Bahasa Indonesia', ru: 'Русский', vi: 'Tiếng Việt', tr: 'Türkçe', th: 'ไทย', ar: 'العربية', hi: 'हिन्दी', bn: 'বাংলা', ur: 'اردو', sw: 'Kiswahili', ta: 'தமிழ்' };

const store = { get: () => { try { return localStorage.getItem('russell.lang'); } catch { return null; } }, set: (v) => { try { localStorage.setItem('russell.lang', v); } catch { /* 保存できなくても遊べる */ } } };
function detect() {
  const want = [new URLSearchParams(location.search).get('lang'), store.get(), ...(navigator.languages || [navigator.language])];
  for (const w of want) {
    if (!w) continue;
    if (T[w]) return w;
    const b = w.toLowerCase().split('-')[0];
    if (b === 'zh') return 'zh-TW';
    if (b === 'in') return 'id';
    if (T[b]) return b;
  }
  return 'en';
}
export let lang = detect();
export function t(key, vars = {}) {
  const i = KEYS2.indexOf(key);
  return (i >= 0 ? T2[lang][i] : T[lang][KEYS.indexOf(key)]).replace(/\{(\w+)\}/g, (_, k) => vars[k]);
}
export function apply() {
  const h = document.documentElement;
  h.lang = lang; h.dir = lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr';
  document.title = t('title').replace('\u200b', '');
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll('[data-a]')) e.setAttribute('aria-label', t(e.dataset.a));
}
export function setLang(l) { lang = l; store.set(l); apply(); }
export const check = () => Object.entries(T).filter(([k, v]) => v.length !== KEYS.length || T2[k]?.length !== KEYS2.length).map(([k]) => k);
