// The elder's stories at the Story Circle (the Wellspring Glyph's chapter at 1,500 known words; glyphrewards.js, drawn
// by glyphrewards-ui.js): six short lines each, told one at a time in his speech bubble. As with every Muffle line
// (muffles.js), the words the learner knows are written out and the rest show in the Muffles' forgotten script, so the
// more words they know, the more of each story they can read. In every language Tamkeen teaches; all machine-made (by
// Claude, 2026-11-28), the same meanings in each, kept simple for a learner of a few months. Never translated into the
// app's language: the elder speaks the language being learned (tools/i18n/extract.mjs leaves this file out).
//
// The meanings, for whoever checks or adds a language:
//   1 (the lost words): Long ago, our village sang every evening. / We had a word for every song and every star. / One
//     winter, our words began to fade. / First the small words left, then the big ones. / Now we keep only a few, like
//     old coins in a pocket. / But every word you learn wakes one of ours.
//   2 (the first lantern): Once, the sea was dark and the boats were lost. / A young girl from our village carried a
//     lantern to the rocks. / She waited all night in the cold wind. / In the morning, every boat came home. / We built
//     a tower where she stood. / One day, its light will shine again.
//   3 (the road north): Behind the old pillars, there are steps up the hill. / Our grandparents climbed them to see the
//     sea. / From the top, you can see the whole village. / Up there, the wind brings words from far away. / Now the
//     steps are hidden under grass and stones. / Maybe one day a friend will find them again.

export const STORIES = {
  ar: [
    ["منذ زمن بعيد، كانت قريتنا تغني كل مساء.", "كانت لنا كلمة لكل أغنية ولكل نجمة.", "في شتاء ما، بدأت كلماتنا تختفي.",
      "رحلت الكلمات الصغيرة أولًا، ثم الكبيرة.", "الآن نحفظ القليل منها فقط، مثل نقود قديمة في الجيب.", "لكن كل كلمة تتعلمها توقظ كلمة منا."],
    ["في يوم من الأيام، كان البحر مظلمًا وضاعت القوارب.", "حملت بنت صغيرة من قريتنا فانوسًا إلى الصخور.", "انتظرت طوال الليل في الريح الباردة.",
      "في الصباح، رجع كل قارب إلى البيت.", "بنينا برجًا حيث وقفت.", "يومًا ما، سيضيء نوره من جديد."],
    ["خلف الأعمدة القديمة، هناك درجات تصعد التل.", "كان أجدادنا يصعدونها ليروا البحر.", "من الأعلى، ترى القرية كلها.",
      "هناك في الأعلى، تحمل الريح كلمات من بعيد.", "الآن الدرجات مخفية تحت العشب والحجارة.", "ربما يجدها صديق من جديد يومًا ما."],
  ],
  es: [
    ["Hace mucho tiempo, nuestro pueblo cantaba cada noche.", "Teníamos una palabra para cada canción y cada estrella.",
      "Un invierno, nuestras palabras empezaron a desaparecer.", "Primero se fueron las palabras pequeñas, luego las grandes.",
      "Ahora solo guardamos unas pocas, como monedas viejas en un bolsillo.", "Pero cada palabra que aprendes despierta una de las nuestras."],
    ["Una vez, el mar estaba oscuro y los barcos se perdían.", "Una niña de nuestro pueblo llevó una linterna a las rocas.",
      "Esperó toda la noche en el viento frío.", "Por la mañana, todos los barcos volvieron a casa.", "Construimos una torre donde ella estuvo.",
      "Un día, su luz va a brillar otra vez."],
    ["Detrás de las columnas viejas, hay escalones que suben la colina.", "Nuestros abuelos los subían para ver el mar.",
      "Desde arriba, puedes ver todo el pueblo.", "Allí arriba, el viento trae palabras de muy lejos.",
      "Ahora los escalones están escondidos bajo la hierba y las piedras.", "Quizás un día un amigo los va a encontrar otra vez."],
  ],
  fr: [
    ["Il y a longtemps, notre village chantait chaque soir.", "Nous avions un mot pour chaque chanson et chaque étoile.",
      "Un hiver, nos mots ont commencé à disparaître.", "D'abord les petits mots sont partis, puis les grands.",
      "Maintenant, nous en gardons seulement quelques-uns, comme de vieilles pièces dans une poche.", "Mais chaque mot que tu apprends réveille un des nôtres."],
    ["Autrefois, la mer était sombre et les bateaux se perdaient.", "Une jeune fille de notre village a porté une lanterne jusqu'aux rochers.",
      "Elle a attendu toute la nuit dans le vent froid.", "Le matin, tous les bateaux sont rentrés.", "Nous avons construit une tour là où elle était.",
      "Un jour, sa lumière brillera de nouveau."],
    ["Derrière les vieilles colonnes, il y a des marches qui montent la colline.", "Nos grands-parents les montaient pour voir la mer.",
      "D'en haut, on voit tout le village.", "Là-haut, le vent apporte des mots de très loin.",
      "Maintenant, les marches sont cachées sous l'herbe et les pierres.", "Peut-être qu'un jour, un ami les retrouvera."],
  ],
  it: [
    ["Tanto tempo fa, il nostro villaggio cantava ogni sera.", "Avevamo una parola per ogni canzone e ogni stella.",
      "Un inverno, le nostre parole hanno cominciato a sparire.", "Prima sono andate via le parole piccole, poi quelle grandi.",
      "Adesso ne teniamo solo poche, come vecchie monete in tasca.", "Ma ogni parola che impari ne sveglia una delle nostre."],
    ["Una volta, il mare era buio e le barche si perdevano.", "Una ragazza del nostro villaggio ha portato una lanterna sugli scogli.",
      "Ha aspettato tutta la notte nel vento freddo.", "La mattina, tutte le barche sono tornate a casa.", "Abbiamo costruito una torre dove lei stava.",
      "Un giorno, la sua luce brillerà di nuovo."],
    ["Dietro le vecchie colonne, ci sono dei gradini che salgono sulla collina.", "I nostri nonni li salivano per vedere il mare.",
      "Da lassù, si vede tutto il villaggio.", "Lassù, il vento porta parole da lontano.",
      "Adesso i gradini sono nascosti sotto l'erba e le pietre.", "Forse un giorno un amico li troverà di nuovo."],
  ],
  pt: [
    ["Há muito tempo, a nossa vila cantava toda noite.", "Tínhamos uma palavra para cada canção e cada estrela.",
      "Num inverno, as nossas palavras começaram a sumir.", "Primeiro as palavras pequenas foram embora, depois as grandes.",
      "Agora guardamos só algumas, como moedas velhas no bolso.", "Mas cada palavra que você aprende acorda uma das nossas."],
    ["Uma vez, o mar estava escuro e os barcos se perdiam.", "Uma menina da nossa vila levou uma lanterna até as pedras.",
      "Ela esperou a noite toda no vento frio.", "De manhã, todos os barcos voltaram para casa.", "Construímos uma torre onde ela ficou.",
      "Um dia, a luz dela vai brilhar de novo."],
    ["Atrás das colunas velhas, há degraus que sobem o morro.", "Os nossos avós subiam por eles para ver o mar.",
      "Lá de cima, dá para ver a vila inteira.", "Lá em cima, o vento traz palavras de longe.",
      "Agora os degraus estão escondidos debaixo da grama e das pedras.", "Talvez um dia um amigo os encontre de novo."],
  ],
  ca: [
    ["Fa molt de temps, el nostre poble cantava cada vespre.", "Teníem una paraula per a cada cançó i cada estel.",
      "Un hivern, les nostres paraules van començar a desaparèixer.", "Primer van marxar les paraules petites, després les grans.",
      "Ara només en guardem unes quantes, com monedes velles a la butxaca.", "Però cada paraula que aprens en desperta una de les nostres."],
    ["Una vegada, el mar era fosc i les barques es perdien.", "Una noia del nostre poble va portar un fanal fins a les roques.",
      "Va esperar tota la nit en el vent fred.", "Al matí, totes les barques van tornar a casa.", "Vam construir una torre on ella era.",
      "Un dia, la seva llum tornarà a brillar."],
    ["Darrere les columnes velles, hi ha esglaons que pugen el turó.", "Els nostres avis els pujaven per veure el mar.",
      "Des de dalt, es veu tot el poble.", "Allà dalt, el vent porta paraules de molt lluny.",
      "Ara els esglaons estan amagats sota l'herba i les pedres.", "Potser un dia un amic els tornarà a trobar."],
  ],
  de: [
    ["Vor langer Zeit hat unser Dorf jeden Abend gesungen.", "Wir hatten ein Wort für jedes Lied und jeden Stern.",
      "In einem Winter begannen unsere Wörter zu verschwinden.", "Zuerst gingen die kleinen Wörter, dann die großen.",
      "Jetzt haben wir nur noch wenige, wie alte Münzen in der Tasche.", "Aber jedes Wort, das du lernst, weckt eins von unseren."],
    ["Einmal war das Meer dunkel und die Boote fanden nicht nach Hause.", "Ein junges Mädchen aus unserem Dorf trug eine Laterne zu den Felsen.",
      "Sie wartete die ganze Nacht im kalten Wind.", "Am Morgen kamen alle Boote nach Hause.", "Wir bauten einen Turm, wo sie stand.",
      "Eines Tages wird sein Licht wieder leuchten."],
    ["Hinter den alten Säulen führen Stufen den Hügel hinauf.", "Unsere Großeltern stiegen sie hinauf, um das Meer zu sehen.",
      "Von oben sieht man das ganze Dorf.", "Dort oben bringt der Wind Wörter von weit her.",
      "Jetzt sind die Stufen unter Gras und Steinen versteckt.", "Vielleicht findet sie eines Tages ein Freund wieder."],
  ],
  ru: [
    ["Давным-давно наша деревня пела каждый вечер.", "У нас было слово для каждой песни и каждой звезды.",
      "Однажды зимой наши слова начали исчезать.", "Сначала ушли маленькие слова, потом большие.",
      "Теперь у нас осталось только несколько, как старые монеты в кармане.", "Но каждое слово, которое ты учишь, будит одно из наших."],
    ["Однажды море было тёмным, и лодки потерялись.", "Девочка из нашей деревни отнесла фонарь к скалам.",
      "Она ждала всю ночь на холодном ветру.", "Утром все лодки вернулись домой.", "Мы построили башню там, где она стояла.",
      "Однажды её свет снова будет сиять."],
    ["За старыми колоннами есть ступени на холм.", "Наши бабушки и дедушки поднимались по ним, чтобы увидеть море.",
      "Сверху видно всю деревню.", "Там наверху ветер приносит слова издалека.",
      "Теперь ступени спрятаны под травой и камнями.", "Может быть, однажды друг найдёт их снова."],
  ],
  tl: [
    ["Noong unang panahon, kumakanta ang aming nayon tuwing gabi.", "May salita kami para sa bawat awit at bawat bituin.",
      "Isang malamig na panahon, nagsimulang maglaho ang aming mga salita.", "Unang umalis ang maliliit na salita, saka ang malalaki.",
      "Ngayon, iilan na lang ang natitira sa amin, parang lumang barya sa bulsa.", "Pero bawat salitang natututuhan mo ay gumigising sa isa sa amin."],
    ["Noon, madilim ang dagat at naliligaw ang mga bangka.", "Isang batang babae mula sa aming nayon ang nagdala ng lampara sa mga bato.",
      "Naghintay siya buong gabi sa malamig na hangin.", "Kinaumagahan, umuwi ang lahat ng bangka.", "Nagtayo kami ng tore kung saan siya tumayo.",
      "Balang araw, sisindi muli ang ilaw nito."],
    ["Sa likod ng mga lumang haligi, may hagdan paakyat sa burol.", "Inaakyat ito ng aming mga lolo at lola para makita ang dagat.",
      "Mula sa itaas, kita mo ang buong nayon.", "Doon sa itaas, nagdadala ang hangin ng mga salita mula sa malayo.",
      "Ngayon, nakatago ang hagdan sa ilalim ng damo at mga bato.", "Baka balang araw, may kaibigang makakita ulit nito."],
  ],
  ceb: [
    ["Kaniadto, ang among baryo nag-awit matag gabii.", "Aduna mi pulong para sa matag awit ug matag bituon.",
      "Usa ka tingtugnaw, nagsugod ug kawala ang among mga pulong.", "Una mibiya ang gagmay nga mga pulong, dayon ang dagko.",
      "Karon, pipila na lang ang nabilin kanamo, sama sa daang sensilyo sa bulsa.", "Apan matag pulong nga imong makat-unan mopukaw sa usa sa amoa."],
    ["Kaniadto, ngitngit ang dagat ug nawala ang mga sakayan.", "Usa ka batang babaye gikan sa among baryo nagdala ug suga ngadto sa mga bato.",
      "Naghulat siya tibuok gabii sa bugnaw nga hangin.", "Pagkabuntag, mipauli ang tanang sakayan.", "Nagtukod mi ug torre diin siya nagbarog.",
      "Usa ka adlaw, modan-ag na usab ang suga niini."],
    ["Sa likod sa daang mga haligi, adunay hagdan paingon sa bungtod.", "Gisaka kini sa among mga apohan aron makita ang dagat.",
      "Gikan sa ibabaw, makita nimo ang tibuok baryo.", "Didto sa ibabaw, ang hangin magdala ug mga pulong gikan sa layo.",
      "Karon, natago ang hagdan ilalom sa sagbot ug mga bato.", "Basin usa ka adlaw, may higala nga makakaplag niini pag-usab."],
  ],
  fa: [
    ["خیلی وقت پیش، روستای ما هر شب آواز می‌خواند.", "ما برای هر آواز و هر ستاره یک کلمه داشتیم.", "یک زمستان، کلمه‌های ما کم‌کم ناپدید شدند.",
      "اول کلمه‌های کوچک رفتند، بعد کلمه‌های بزرگ.", "حالا فقط چندتا مانده، مثل سکه‌های قدیمی در جیب.", "اما هر کلمه‌ای که یاد می‌گیری، یکی از کلمه‌های ما را بیدار می‌کند."],
    ["روزی، دریا تاریک بود و قایق‌ها گم می‌شدند.", "دختری از روستای ما یک فانوس به صخره‌ها برد.", "او تمام شب در باد سرد منتظر ماند.",
      "صبح، همه‌ی قایق‌ها به خانه برگشتند.", "ما جایی که او ایستاده بود یک برج ساختیم.", "یک روز، نورش دوباره می‌درخشد."],
    ["پشت ستون‌های قدیمی، پله‌هایی به بالای تپه هست.", "پدربزرگ‌ها و مادربزرگ‌های ما از آن‌ها بالا می‌رفتند تا دریا را ببینند.", "از آن بالا، همه‌ی روستا پیداست.",
      "آن بالا، باد کلمه‌هایی از دوردست می‌آورد.", "حالا پله‌ها زیر علف و سنگ پنهان‌اند.", "شاید روزی یک دوست دوباره پیدایشان کند."],
  ],
  hi: [
    ["बहुत पहले, हमारा गाँव हर शाम गाता था।", "हमारे पास हर गाने और हर तारे के लिए एक शब्द था।", "एक सर्दी में, हमारे शब्द गायब होने लगे।",
      "पहले छोटे शब्द चले गए, फिर बड़े।", "अब हमारे पास बस कुछ ही बचे हैं, जेब में पुराने सिक्कों की तरह।", "लेकिन तुम जो भी शब्द सीखते हो, वह हमारा एक शब्द जगा देता है।"],
    ["एक बार, समुंदर अँधेरा था और नावें रास्ता भटक गईं।", "हमारे गाँव की एक लड़की लालटेन लेकर चट्टानों तक गई।", "उसने ठंडी हवा में पूरी रात इंतज़ार किया।",
      "सुबह, सारी नावें घर लौट आईं।", "जहाँ वह खड़ी थी, वहाँ हमने एक मीनार बनाई।", "एक दिन, उसकी रोशनी फिर से चमकेगी।"],
    ["पुराने खंभों के पीछे, पहाड़ी पर चढ़ती सीढ़ियाँ हैं।", "हमारे दादा-दादी समुंदर देखने के लिए उन पर चढ़ते थे।", "ऊपर से, पूरा गाँव दिखता है।",
      "वहाँ ऊपर, हवा दूर से शब्द लाती है।", "अब सीढ़ियाँ घास और पत्थरों के नीचे छिपी हैं।", "शायद एक दिन कोई दोस्त उन्हें फिर से ढूँढ लेगा।"],
  ],
  ko: [
    ["옛날에 우리 마을은 매일 저녁 노래를 불렀어요.", "우리에게는 모든 노래와 모든 별을 위한 말이 있었어요.", "어느 겨울, 우리 말들이 사라지기 시작했어요.",
      "먼저 작은 말들이 떠나고, 그다음에 큰 말들이 떠났어요.", "이제 우리에게는 주머니 속 오래된 동전처럼 몇 개만 남았어요.", "하지만 당신이 배우는 말 하나하나가 우리 말 하나를 깨워요."],
    ["옛날에 바다가 어두워서 배들이 길을 잃었어요.", "우리 마을의 한 소녀가 등불을 들고 바위로 갔어요.", "소녀는 차가운 바람 속에서 밤새 기다렸어요.",
      "아침이 되자 모든 배가 집으로 돌아왔어요.", "우리는 소녀가 서 있던 곳에 탑을 세웠어요.", "언젠가 그 빛이 다시 빛날 거예요."],
    ["오래된 기둥 뒤에 언덕으로 올라가는 계단이 있어요.", "우리 할아버지 할머니들은 바다를 보려고 그 계단을 올랐어요.", "꼭대기에서는 마을 전체가 보여요.",
      "거기 위에서는 바람이 먼 곳의 말을 가져와요.", "지금 그 계단은 풀과 돌 밑에 숨어 있어요.", "아마 언젠가 친구가 다시 찾을 거예요."],
  ],
  ja: [
    ["むかし、私たちの村は毎晩歌っていました。", "すべての歌とすべての星に言葉がありました。", "ある冬、私たちの言葉が消えはじめました。",
      "まず小さな言葉がいなくなり、それから大きな言葉もいなくなりました。", "今はポケットの古いコインのように、少しだけ残っています。",
      "でも、あなたが言葉をひとつ覚えるたびに、私たちの言葉がひとつ目を覚まします。"],
    ["むかし、海は暗くて、船は道に迷いました。", "村の女の子がランタンを持って岩まで行きました。", "女の子は冷たい風の中で一晩中待ちました。",
      "朝になると、すべての船が家に帰ってきました。", "私たちは女の子が立っていた場所に塔を建てました。", "いつか、その光がまた輝くでしょう。"],
    ["古い柱のうしろに、丘をのぼる階段があります。", "おじいさんやおばあさんは海を見るためにその階段をのぼりました。", "上からは村全体が見えます。",
      "そこでは風が遠くから言葉を運んできます。", "今、階段は草と石の下にかくれています。", "いつか友だちがまた見つけるかもしれません。"],
  ],
  zh: [
    ["很久以前，我们的村子每天晚上都唱歌。", "每一首歌、每一颗星星，我们都有一个词。", "有一年冬天，我们的词开始消失了。",
      "先是小词走了，后来大词也走了。", "现在我们只剩下几个，就像口袋里的旧硬币。", "可是你每学会一个词，就会唤醒我们的一个词。"],
    ["从前，大海很黑，船都迷路了。", "我们村里的一个女孩提着灯笼走到岩石上。", "她在冷风里等了一整夜。",
      "早上，所有的船都回家了。", "我们在她站过的地方建了一座塔。", "总有一天，它的光会再次亮起来。"],
    ["在旧柱子后面，有一条上山的台阶。", "我们的爷爷奶奶走上台阶去看大海。", "从上面可以看到整个村子。",
      "在那上面，风会从远方带来词语。", "现在台阶藏在草和石头下面。", "也许有一天，一个朋友会再找到它们。"],
  ],
  th: [
    ["นานมาแล้ว หมู่บ้านของเราร้องเพลงทุกเย็น", "เรามีคำสำหรับทุกเพลงและทุกดวงดาว", "ฤดูหนาวหนึ่ง คำของเราเริ่มหายไป",
      "คำเล็ก ๆ หายไปก่อน แล้วคำใหญ่ก็หายไปด้วย", "ตอนนี้เราเหลือคำอยู่ไม่กี่คำ เหมือนเหรียญเก่าในกระเป๋า", "แต่ทุกคำที่คุณเรียน จะปลุกคำของเราขึ้นมาหนึ่งคำ"],
    ["กาลครั้งหนึ่ง ทะเลมืดมิดและเรือหลงทาง", "เด็กผู้หญิงคนหนึ่งจากหมู่บ้านของเราถือตะเกียงไปที่โขดหิน", "เธอรอทั้งคืนท่ามกลางลมหนาว",
      "ตอนเช้า เรือทุกลำกลับบ้าน", "เราสร้างหอคอยตรงที่เธอยืน", "สักวันหนึ่ง แสงของมันจะส่องสว่างอีกครั้ง"],
    ["หลังเสาเก่า มีบันไดขึ้นไปบนเนินเขา", "ปู่ย่าตายายของเราเคยเดินขึ้นไปดูทะเล", "จากข้างบน คุณจะเห็นทั้งหมู่บ้าน",
      "บนนั้น ลมพาคำมาจากที่ไกล", "ตอนนี้บันไดซ่อนอยู่ใต้หญ้าและก้อนหิน", "บางทีสักวันหนึ่ง เพื่อนคนหนึ่งจะหามันเจออีกครั้ง"],
  ],
  la: [
    ["Olim vicus noster omni vespere canebat.", "Verbum habebamus pro omni carmine et omni stella.", "Hieme quadam verba nostra evanescere coeperunt.",
      "Primum verba parva abierunt, deinde magna.", "Nunc pauca tantum servamus, sicut veteres nummos in sacculo.", "Sed omne verbum quod discis unum ex nostris excitat."],
    ["Olim mare obscurum erat et naves errabant.", "Puella ex vico nostro lucernam ad saxa portavit.", "Totam noctem in vento frigido exspectavit.",
      "Mane omnes naves domum redierunt.", "Turrim aedificavimus ubi illa stetit.", "Aliquando lux eius iterum lucebit."],
    ["Post columnas veteres gradus in collem ascendunt.", "Avi nostri eos ascendebant ut mare viderent.", "E summo totum vicum vides.",
      "Illic ventus verba e longinquo affert.", "Nunc gradus sub herba et saxis latent.", "Fortasse aliquando amicus eos iterum inveniet."],
  ],
  en: [
    ["Long ago, our village sang every evening.", "We had a word for every song and every star.", "One winter, our words began to fade.",
      "First the small words left, then the big ones.", "Now we keep only a few, like old coins in a pocket.", "But every word you learn wakes one of ours."],
    ["Once, the sea was dark and the boats were lost.", "A young girl from our village carried a lantern to the rocks.", "She waited all night in the cold wind.",
      "In the morning, every boat came home.", "We built a tower where she stood.", "One day, its light will shine again."],
    ["Behind the old pillars, there are steps up the hill.", "Our grandparents climbed them to see the sea.", "From the top, you can see the whole village.",
      "Up there, the wind brings words from far away.", "Now the steps are hidden under grass and stones.", "Maybe one day a friend will find them again."],
  ],
};
