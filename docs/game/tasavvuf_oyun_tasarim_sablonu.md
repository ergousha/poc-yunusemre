# Tasavvuf Temalı Oyun: Paydaş Bilgilendirme, Ontolojik Mimari ve Ana Tasarım Şablonu (GDD v0.5)

## BÖLÜM I — PAYDAŞ BİLGİLENDİRME: MANEVÎ VİZYON, EDEP İLKELERİ VE TEKNİK TEMEL

### 1.1 Proje Vizyonu: Neden Bu Oyun?
Günümüz oyun dünyasında tahakkümün, hırsın, yıkıcı şiddetin ve benliği kışkırtan karanlık bir anlatı dilinin sıradanlaştığı bir iklim hüküm sürmektedir. Bu projenin gayesi, **oyun dünyasına rahmânî, sakin ve sahici bir nefes kazandırmak**, kalbe dokunan derinlikli bir insan hikâyesi anlatmaktır.

Bu proje; **Anadolu Selçuklu–Osmanlı dönemi** atmosferinde, Anadolu irfanının **4 Kapı 40 Makam & Nefs Mertebeleri** yolculuğunu ve klasik tasavvufî temsil geleneğinin sürreal iç-yolculuk dilini birleştiren **uzun soluklu, çok dallı bir manevî keşif ve rol yapma oyunudur (HD-2D Narrative FRP/RPG)**.

* **İsimlendirilen Kahraman (*Sâlik*) ve Fıtrat Aynası:** Oyuncu oyuna başlarken yolcusuna (**Sâlik**'e) bir **isim verir**; ancak klasik RPG'lerdeki gibi bir istatistik tablosuna sayısal puan dağıtmaz. Bunun yerine üç kısa **Fıtrat Eşiği (Hatıra Seçimi)** üzerinden —veya dilerse hazır bir **Meşrep Aynası** seçerek— karakterinin fıtrî yatkınlıklarını (*Şâkile / Meşrep*) belirler. Rehber figür olan **Aynalı Baba** ise sâlike tepeden ders veren bir otorite değil; ona kendi gönlünü ve nefis perdelerini sessizce gösteren bir *ayna* metaforudur.
* **Tersine FRP ve "Puansız Tezkiye" Felsefesi ("Manevî XP Yok, Perdelerin Kalkışı Var"):** Alışılagelmiş FRP'lerde karakter özellikleri (*Strength, Intelligence*) saf birer tahakküm aracıdır ve yapılan her eylem oyuncuya sayısal puan (`+1 XP`) kazandırır. Tasavvufî bir oyunda iyiliği ve tevazuyu sayısal puanla ödüllendirmek, ihlası bozup **"manevî puan biriktirme" (riya ve nefis muhasebeciliği)** çelişkisi doğurur. Bu yüzden oyunda **hiçbir sayısal Esmâ puanı, seviye çubuğu veya `+1` ödül bildirimi yoktur**. Sâlik'in baskın yatkınlıkları hem **fıtrî bir kabiliyet (İstidâd)** hem de benlik karıştığında **en çetin nefis perdelerinin (*Hicâb*)** doğduğu imtihan alanıdır. İlerleme, puan toplamak değil; gönül aynasındaki pası ve perdeleri kaldırarak insan-ı kâmil ufkuna doğru durulaşmaktır.

![Klasik FRP/RPG oyunlarında yaygın olan karakter isimlendirme (Character Name), sayısal özellik puanı dağıtımı (Strength, Intelligence, Dexterity, Wisdom, Charisma), seviye ve XP çubuğu arayüzüne temsili örnek](assets/klasik-frp-ornek.jpg)
*Örnek Temsil: Alışılagelmiş klasik FRP/RPG oyunlarında karakter inşası, kahramana isim vermenin (`CHARACTER NAME`) yanı sıra sayısal özellik puanlarının (`STR`, `INT`, `DEX`, `WIS`, `CHA`) dağıtılmasına, ilerleme ise seviye (`LEVEL`) ve deneyim puanı (`+XP`) biriktirmeye dayanır. Projemizde kahramana yine isim verilir; ancak sayısal puan ve XP kalıbının yerine puansız **Fıtrat Eşiği** ve **Gönül Aynası** yaklaşımı geçer.*

---

### 1.2 Tasavvufî, Teolojik ve Üslup İlkeleri (Yazar ve Geliştirici Anayasası)

Projenin hem teolojik edebe tam riayet etmesi hem de oyuncuyu sıkmadan her kesimden insana hitap edebilmesi için tüm ekip aşağıdaki **üç temel ilkeye** bağlı kalır:

#### A. Teolojik Tenzih ve Edep İlkesi ("Esmâ'nın Gölgesi Olmaz, Nefsin Perdesi Olur")
1. **Mutlak Tenzih:** İslam metafiziğinde *Esmâ-i Hüsnâ* (En Güzel İsimler) mutlak kemâl, nûr ve hayırdır; İlahî isimlerin kendisinde asla "gölge", "karanlık yön", "kusur" veya "enflasyon" bulunmaz. Kusur ve karanlık güneşin ışığında değil, **aynanın darlığında, pasında ve ışığı kendinden sanmasındadır**.
2. **Kavramsal Doğruluk (*Tecelli* vs. *Nefis Perdesi / Hicâb*):** Kul, kendisine bahşedilen bir kabiliyeti (örneğin keskin feraseti veya hakkaniyet duygusunu) *"benim gücüm"* diye nefsine mal ettiğinde ya da Hakk'ın diğer tecellilerinden (*af, merhamet, ayıp örtücülük*) kopuk, tek gözlü bir beşerî hükme indirgediğinde ortaya çıkan sapmaya **"Esmâ'nın gölgesi" denmez; "Nefis Perdesi (*Hicâb-ı Nefs*)" veya "Benlik Yanılgısı"** denir. Kod değişkenlerinden kullanıcı arayüzüne kadar hiçbir yerde bir İlahî isme olumsuz sıfat izafe edilmez (`adl_golgesi` yerine `hicab_adl` veya `perde_kati_muhasebe` kullanılır).
3. **Aşkınlık, Kader ve Şeriat–Hakikat Bütünlüğü:**
   * *Zât-ı İlahî* ve gaybî hakikatler hiçbir surette oyun mekaniğine veya simülasyona konu edilmez; oyun yalnızca **kulun kendi nefs aynasındaki perdelerle mücadelesini** işler.
   * Anadolu irfanında *Hakikat* hiçbir zaman *Şeriat*'ı, ahlakı ve kul hakkını geçersiz kılmaz. Manevî sarhoşluk (*Sekr*) bahanesiyle edebi veya insanî sorumluluğu terk eden kişinin düştüğü hâl "ermişlik" değil, nefsin aldanışıdır (*istidrac*) ve oyunda bizzat bu yanılgının kırılışı sahnelenir.

#### B. Anlatı Üslubu: "Takrîr (Vaaz) Değil, Temsil ve Keşf"
1. **Vaaz ve Parmak Sallama Yasağı:** Edebî bir metinde doğal duran uzun nasihatler, 30 saatlik interaktif bir oyunda oyuncuda direnç ("bana ders veriliyor" hissi) üretir. Oyunda Aynalı Baba dâhil hiçbir karakter oyuncuya vaaz vermez, nefs tahlili nutukları çekmez veya sahnenin "kıssadan hissesini" özetlemez. Mürşidin dili; **tek cümlelik açık uçlu bir soru, yarım tebessüm, bir ney nefesi, ikram edilen sade bir kahve veya gündelik somut bir hizmet** (*"Şu eğri odunları istifle de gel"*) üzerinden oyuncuyu kendi vicdanıyla baş başa bırakmaktır.
2. **Hâl Dili ve Âsâr Aynası (Söyleme, Yaşat):** Nefis perdesiyle verilen bir kararın yanlışlığı oyuncuya bir NPC tarafından dikte edilmez. Oyuncu; mühürlenen bir talebe hücresinin önünden geçerken duyduğu soğuk sessizlikle, kırılan bir gönlün kendisinden uzaklaşmasıyla veya ekranı saran yorucu kuruntu fısıltılarıyla (*Kabz*) kendi fiilinin sonucuna bizzat şahit olarak hakikati **kendisi keşfeder**.
3. **Etiketsiz, Doğal Seçimler:** Diyalog penceresinde oyuncuya asla `[İhsan Seçimi]`, `[Nefis Perdesi]` veya `[Ya Settâr]` gibi doğru/yanlış cevabı ele veren mekanik etiketler gösterilmez. Tüm seçenekler kendi içinde makul gerekçeleri olan yalın insanî cümleler ve tavırlar hâlinde sunulur.
4. **İnsani Sıcaklık ve İnce Tebessüm:** Dergâh sakinleri kusursuz robotlar değil, kendi zaaflarıyla boğuşan sıcak Anadolu insanlarıdır. Mevlânâ, Yunus ve *A'mâk-ı Hayâl* geleneğindeki ince mizah ve insanın kendi kibrine gülebilme zarafeti anlatının temel panzehiridir.

#### C. İki Katmanlı İrfan Dili: "Yunus Emre Duruluğu" (*Sehl-i Mümteni*)
Tasavvuf ıstılahlarına yabancı bir oyuncuyu terim yüküyle yormamak, konuya âşinâ olan okuyucuyu ise yüzeyselliğe düşürmemek için **iki katmanlı dil mimarisi** uygulanır:
* **1. Katman — Canlı Oynanış ve Diyaloglar (Duru Anadolu Türkçesi):** Oyuncunun doğrudan temas ettiği tüm diyaloglar ve arayüz metinleri, Yunus Emre'nin *sehl-i mümteni* (derin mânâyı en sade ve duru Türkçeyle söyleme) üslubunu esas alır. Ağır ıstılahlar yerine yaşayan karşılıkları kullanılır (*gönül darlığı, ferahlık, iç fısıltısı, perde, ayna, sükût, iz*).
* **2. Katman — İsteğe Bağlı *Derviş Risalesi / Haşiye* (Derinlik Katmanı):** Metafizik ve edebî arka planı merak eden oyuncular, *Tefekkür Defteri* içinde diledikleri zaman açabildikleri zarif **Haşiye (Kenar Notu)** yapraklarında yaşanan hâlin klasik tasavvuf düşüncesindeki asıl karşılıklarını (*Merâtib-i Vücûd, Şâkile, Kabz–Bast, Sekr–Sahv, Fenâ-i Şuhud*) okuyabilirler.

---

### 1.3 Edebî ve Tasavvufî Esin Silsilesi: *Hay bin Yakzân*'dan *A'mâk-ı Hayâl*'e
İslam düşünce ve tasavvuf edebiyatı tarihinde, insanın hakikate doğru yaptığı içsel yolculuğu **temsil (alegori) ve sembolik hikâye** diliyle anlatan köklü bir silsile vardır:

<table>
  <tr>
    <td width="20%" align="center" valign="top">
      <img src="assets/kapak-hay-bin-yakzan.jpg" alt="Hay bin Yakzân — İbn Sînâ & İbn Tufeyl" width="100%"><br>
      <sub><strong><em>Hay bin Yakzân</em></strong><br>M. 1023 / H. 414<br>y. M. 1170–1182 / H. 565–578</sub>
    </td>
    <td width="20%" align="center" valign="top">
      <img src="assets/kapak-akli-surh.jpg" alt="Akl-ı Surh ve Gurbetü'l-Garbiyye — Şihâbüddîn Sühreverdî" width="100%"><br>
      <sub><strong><em>Akl-ı Surh &amp; Gurbetü'l-Garbiyye</em></strong><br>y. M. 1180–1191 / H. 576–587</sub>
    </td>
    <td width="20%" align="center" valign="top">
      <img src="assets/kapak-mantikut-tayr.jpg" alt="Mantıku't-Tayr — Ferîdüddîn Attâr" width="100%"><br>
      <sub><strong><em>Mantıku't-Tayr</em></strong><br>M. 1187 / H. 583</sub>
    </td>
    <td width="20%" align="center" valign="top">
      <img src="assets/kapak-husn-u-ask.jpg" alt="Hüsn ü Aşk — Şeyh Galip" width="100%"><br>
      <sub><strong><em>Hüsn ü Aşk</em></strong><br>M. 1782–1783 / H. 1197</sub>
    </td>
    <td width="20%" align="center" valign="top">
      <img src="assets/kapak-amaki-hayal.jpg" alt="A'mâk-ı Hayâl — Filibeli Ahmed Hilmi" width="100%"><br>
      <sub><strong><em>A'mâk-ı Hayâl</em></strong><br>M. 1910 / H. 1328</sub>
    </td>
  </tr>
</table>

1. **İbn Sînâ (M. 1023 / H. 414) ve İbn Tufeyl (y. M. 1170–1182 / H. 565–578) — *Hay bin Yakzân*:** İnsanın fıtratı ve kâinatı tefekkür ederek akıldan sezgiye, maddeden mânâya yükselişini anlatan kurucu halka.
2. **Şihâbüddîn Sühreverdî — *Akl-ı Surh* ve *Gurbetü'l-Garbiyye* (y. M. 1180–1191 / H. 576–587):** Ruhun dünyadaki gurbetinden asıl yurduna dönüşünü dağlar, kuyular ve rehber semboller üzerinden mekânsallaştıran İşrâkî temsil dili.
3. **Ferîdüddîn Attâr — *Mantıku't-Tayr* (M. 1187 / H. 583):** Yolcuların yedi çetin vadiyi aşarak aradıkları hakikatin izini kendi öz aynalarında bulması.
4. **Şeyh Galip — *Hüsn ü Aşk* (M. 1782–1783 / H. 1197):** Aşk'ın Kalp Diyarı'na varmak için ateş denizleri, sahte saraylar ve harabelerden geçmesini anlatan dramatik imtihan örgüsü.
5. **Filibeli Ahmed Hilmi — *A'mâk-ı Hayâl* (M. 1910 / H. 1328, Rûmî 1326):** Soyut içsel hâlleri **yürünülebilir, görsel ve sürreal mekânlara** (*Yokluk Tepesi, Arzu Sarayı, Fark Dağı, Körler Şehri, Cabilka–Cabilsa*) dönüştürerek **bâtını (Misâl boyutunu) bir oyun motorunun zâhirî diline (Fiil ve Şehâdet boyutuna)** aktarmak için eşsiz bir köprü sunar. Projemiz eseri birebir kopyalamaz; bu temsil mimarisini **Sâlik**'in özgün yolculuğu için temel alır.

---

### 1.4 Kanıtlanmış Teknik Altyapı: Luminati Motoru ve `poc-yunusemre` Analizi
`poc-yunusemre` deposunda çalışan **Luminati (Three.js r186) 2.5D HD-2D Piksel-Sanat Oyun Motoru**, sayısal puan gerektirmeyen bu niteliksel mimari için doğrudan hazır bir zemin sunmaktadır:

| Teknik Katman | Mevcut Altyapı (`poc-yunusemre`) | Puansız 4 Boyutlu Tasarımdaki Karşılığı |
| :--- | :--- | :--- |
| **StoryState & Koşul Motoru** | `StoryState.js` & `StoryCondition.js`: Durum bayrakları (`flags`) ve mantıksal ifadeler (`if temayul_adl and hicab_adl`, `unless asar_mum_ortuldu`). | **Şâkile & Perde Durumları:** Hiçbir sayısal XP sayacına ihtiyaç duymadan fıtrî yatkınlıkları (`temayul_*`), aktif nefis perdelerini (`hicab_*`) ve idrak eşiklerini (`idrak_*`) çalıştırır. |
| **Görsel Motor & PostFX** | Three.js r186 `16 PPU` HD-2D diorama, `PostFX.js` + `CinematicLook.js` (DOF, Bloom, Streaks, ACES Grade, Vignette, CA, `ScreenFlash`, `slowmo`). | **Misâl & Hâl Boyutu:** Sayısal barlar yerine *Daralma (Kabz)*, *Ferahlık (Bast)*, *Sarhoşluk (Sekr)* ve *Ayıklık (Sahv)* hâllerini ışık ve renkle hissettirir. |
| **Canlı Dünya Dönüşümü** | `LevelStates.js`, `chapters` varyant haritalar ve tüm objelerde canlı `when`/`unless` görünürlüğü. | **Şehâdet Boyutu (Puansız Geri Bildirim):** Oyuncuya `+1` yazısı göstermek yerine, yaptığı fiilin dünyadaki somut izini (*Âsâr*) doğrudan sahnede kalıcı kılar. |
| **Anadolu Prop, Karakter & Ses** | `DergahKit.js`, `dergah.js` dokuları, tasavvufî pozlar (`niyaz`, `meditate`, `kneel_sit`), mikrotonal **Anadolu Ney** ve ses motoru (`DergahAudio.js`). | **Selçuklu–Osmanlı İklimi:** Duru ve yüksek sanatsal bütünlüğe sahip görsel-işitsel atmosfer. |
| **Yüzleşme, Yoldaş & Editör** | `combat/` (çok fazlı karşılaşma, `GroundMarkers`), `party/` (yoldaşlar), `editor.html` ve otomatik doğrulama (`level:check`, `story:test`). | **Misâl Temsilleri & Üretim Güvenliği:** *Fark Dağı* gibi sembolik içsel yüzleşmeler ve büyük ölçekli dallanma doğrulaması. |

#### POC'tan Tam Oyuna Geçiş İçin Geliştirilecek 6 Teknik Modül
1. **Fıtrat Eşiği & Meşrep Başlangıç Akışı (`SakileBaslangicUI`):** Sayısal puan dağıtma ekranı yerine; Sâlik'e isim verme (`player.name`) ve üç kısa **Eşik Hatırası** (veya isteğe bağlı 4 yalın **Meşrep Aynası**) üzerinden karakterin başlangıç yatkınlıklarını ve Misâl sembollerini belirleyen akış.
2. **Nefis Perdesi ve Dinamik Hâl Motoru (`HicabHalSystem`):** Aktif nefis perdelerinden (`hicab_*`) doğan iç fısıltıları ve gönül hâllerini (*Daralma, Ferahlık, Cezbe, Yanılsama, Duruluk*) hiçbir sayısal gösterge olmadan `PostFX` + `AudioDirector` katmanlarına bağlayan sistem.
3. **Puansız Gönül Aynası & Tefekkür Defteri (Haşiye Katmanlı):** İstatistik ve seviye çubuğu barındırmayan diegetik arayüz. Sâlik'in rüyalarında beliren sembollerin berraklığını, şahit olduğu hikâyelerin izlerini ve meraklısı için açılabilir **Derviş Risalesi (Haşiye)** notlarını taşır.
4. **Çift Yönlü Sükût & Etiketsiz İç Ses Katmanı (`DialogBox` uzantısı):** Diyaloglarda hiçbir mekanik etiket göstermeden iç fısıltıları (benlik vesvesesi veya feraset sezgisi) sahneye yediren; zamanlayıcı boyunca *susmayı (Sükût)* ise yerine göre edep, yerine göre korkaklık/atalet sayabilen bağlamsal diyalog sistemi.
5. **Dönem & Misâl Görsel Kitleri (`SelcukluKit` & `MisalKit`):** Medrese, çarşı, kavuklu mezarlık, bîmarhane; Misâl âlemi için anlık dönüşen sürreal mekânlar ve karakterlerin feraset mekaniğine hizmet eden ince beden dili animasyonları *(salt prosedürel üretimin ölçek sınırını aşmak üzere prosedürel 3B kitleri harici piksel-art sprite ve animasyon atlaslarıyla birleştiren hibrit varlık hattıyla — bkz. [Bölüm 7.5](#75-teknik-altyapı-ve-üretim-production-zorlukları))*.
6. **Makamsal Ses Genişlemesi (`MakamAudio`):** Sabâ (*Daralma / Kabz*), Rast (*Ferahlık / Bast*), Hicaz (*Misâl*), Uşşak/Hüseyni (*Yolculuk ve Duruluk*) ney makamları ve uzamsal (`pan`) iç ses katmanları.

---

## BÖLÜM II — DÖRT BOYUTLU ONTOLOJİK OYUN MİMARİSİ (*MERÂTİB-İ VÜCÛD*)

Klasik tasavvuf düşüncesinde varlık ve insan fiilleri, oyun mekaniğine asla indirgenemeyecek aşkın kaynaktan insanın şehâdet âlemindeki somut izlerine doğru katmanlı bir bütünlük içinde anlaşılır. Oyunun anlatı ve oynanış döngüsü bu **4 Boyut** üzerine inşa edilmiştir.

### Boyutların Puansız Oyun Tasarımındaki İşleyişi

1. **1. Boyut — ŞÂKİLE VE İSTİDÂD BOYUTU (*İnsandaki Esmâ Yatkınlığı*):**
   * Her insan tüm güzel vasıfların tohumunu potansiyel olarak taşır; fakat her yolcunun fıtratında öne çıkan baskın bir yatkınlık (**Meşrep / Şâkile**) vardır.
   * Oyunun başında seçilen veya eşik hatıralarıyla beliren bu baskın yatkınlık bir "süper güç" değildir; Sâlik'in **dünyayı hangi pencereden okuduğunu, hangi doğal hünerlere sahip olduğunu VE nefsi araya girdiğinde hangi perdelerle (*Hicâb*) sınanacağını** belirler.
2. **2. Boyut — MİSÂL (HAYÂL) BOYUTU (*Sembolik Aynalar ve Rüyalar*):**
   * İçsel hâllerin ve nefis perdelerinin sembollere, rüyalara ve yürünülebilir mekânlara büründüğü berzah boyutudur (ör. ilim yatkınlığı → *Divit/Kitap*; keskin gözlem → *Baykuş*; mizan hassasiyeti → *Terazi*).
   * **Sayısal Bar Yerine Sembolik Ayna:** Oyuncu kendi durumunu bir istatistik ekranından okumaz; Misâl rüyalarında gördüğü terazinin paslı ve eğri mi yoksa suyla dengede mi olduğuna, kendisine eşlik eden sembolün huzursuz mu yoksa dingin mi olduğuna bakarak kendi iç hâlini sezer.
3. **3. Boyut — EF'ÂL (FİİLLER) BOYUTU (*"Herkes Kendi Şâkilesine Göre İş Yapar" — İsrâ, 84*):**
   * Senaryodaki dış vakalar (çarşıdaki bir ölçü hilesi, gizli bir kusura şahit olma, bir yetimin hakkı) ortaktır; ancak Sâlik'in olayı kavrayışı ve önünde açılan insanî tepkiler kendi meşrebinden süzülür:
     * Şefkat meşrepli Sâlik yarayı sarmaya yönelirken, aşırı korumacılıkla başkasının sorumluluğunu üstlenme (*kurtarıcı benliği*) perdesiyle sınanır.
     * Mizan meşrepli Sâlik hakkı korumaya yönelirken, merhametsiz kuralcılık ve çetele tutma perdesiyle sınanır.
     * Feraset meşrepli Sâlik gizli gerçeği tek bakışta görürken, kusur avcılığı ve ifşa etme perdesiyle sınanır.
4. **4. Boyut — ŞEHÂDET BOYUTU (*Maddede Kalan İzler ve Perdelerin Kalkışı*):**
   * Fiillerin dünyada ve Sâlik'in gönlünde bıraktığı gerçek sonuçlardır. Oyuncu nefsinin kolaycı/haklı görünen dayatmasını aşıp **bedel ödeyerek** tamamlayıcı fazileti yaşadığında ekranda hiçbir puan artmaz; fakat:
     * Şehirde ve insanların hayatında kalıcı bir **iz (*Âsâr*)** doğar,
     * İlgili **Nefis Perdesi (`hicab`)** aralanır ve iç seslerdeki huzursuz vesvese durulur,
     * Sâlik **4 Kapı 40 Makam** yolculuğunda bir hakikate sözle değil, hayatıyla *şehâdet* etmiş olur.

---

## BÖLÜM III — PUANSIZ KARAKTER İNŞASI VE TEZKİYE MEKANİĞİ (RİYASIZ OYNANIŞ MOTORU)

İlk tasarım iterasyonlarında değerlendirilen sayısal Esmâ puanlama modeli (`1..5` arası puan dağıtımı ve `+1` ödül artışları); **iyiliği puan toplama aracına çevirmesi (*riya simülasyonu*)**, **karakterin içsel çatışmasını erken perdelerde matematiksel olarak sönümleyip tüm karakterleri birbirine benzetmesi (*erken düzleşme ve homojenleşme*)** ve **oyunun daha ilk dakikasında oyuncuya 18 terimli ağır bir soyut tablo yüklemesi (*soğuk başlangıç yükü*)** nedeniyle terk edilmiştir *(bu tasarım paradokslarının ayrıntılı analizi için bkz. [Bölüm VII](#bölüm-vii--tasarim-zorluklari-tersi̇ne-frp-paradokslari-ve-mi̇mari̇-çözümler))*. Bunun yerine `StoryState.js` üzerinde çalışan **Niteliksel Durum ve Sessiz Âsâr Mimarisi** kurulmuştur.

### 3.1 Başlangıç: Puan Tablosu Yerine "Üç Eşik Hatırası"
1. **İsim Verme:** Oyuncu karakterine dilediği ismi verir (ör. *Selim, Yusuf, Sinan...*).
2. **Şâkile Belirişi (Sıfır Sayı, Doğal Hikâye):**
   * Oyuncunun önüne 18 satırlık bir puan dağıtım cetveli çıkarılmaz. Bunun yerine Bölüm 0'ın açılışında, Sâlik'in geçmişinden **üç kısa eşik ânı** (çocukluk/gençlik hatırası: *bir haksızlık ânı, bir sır/kusur ânı ve bir arayış/emek ânı*) oynanır veya anlatısal olarak seçilir.
   * *(Hızlı başlamak isteyen oyuncular için tek bakışta anlaşılır 4 yalın **Meşrep Aynası** da sunulur: **İlim ve Nazar [Talebe/Müderris]**, **Mizan ve Sebat [Ehl-i Örf/Muhafız]**, **Emek ve Nakış [Zanaatkâr]**, **Muhabbet ve Sefer [Seyyah]**.)*
   * Bu seçimler arka planda Sâlik'in **2–3 Baskın Temâyülünü (`temayul_*`)** ve o yatkınlıklarla birlikte gelen **Başlangıç Nefis Perdelerini (`hicab_*`)** sessizce etkinleştirir.

### 3.2 Niteliksel Dönüşüm Döngüsü ve "Riya / Ucb" Koruması

Motor, her bir fıtrat eksenini sayısal puanlarla (`1..5`) değil, birbirine dönüşen **üç niteliksel hâl** ile takip eder ve oyuncunun "ödül için iyilik yapma" refleksini dört mekanik kural ile engeller:

| Niteliksel Durum (`StoryState`) | Tasavvufî ve Psikolojik Karşılığı | Oynanışa Etkisi |
| :--- | :--- | :--- |
| **1. `temayul_X` + `hicab_X`** *(Ham İstidâd ve Nefis Perdesi)* | Kabiliyet güçlüdür fakat benlik karıştığı için tek gözlüdür; tamamlayıcı fazilet henüz perdelidir. | Özel keşif/sezgi kapılarını açar; **ancak** sert, kibirli veya yargılayıcı tepkileri en makul, en zahirî kazançlı seçenek olarak öne çıkarır. |
| **2. `imtihan_X` / `kabz_X`** *(Duvara Çarpış ve Yüzleşme)* | Sâlik kendi haklılığının veya hünerinin bir kalbi yıktığına şahit olmuş, gönül darlığına (*Kabz*) düşmüştür. | Savunma kalkanı çatlar; telafi ameli, özür veya sessiz feragat (*tövbe*) kapıları görünür hâle gelir. |
| **3. `idrak_Y` (Perdenin Kalkışı)** *(Muvazene ve Duruluk)* | Baskın kabiliyet kaybolmaz; tamamlayıcı tecelliyle (*İlaç yönüyle*) dengelenerek berraklaşır. | Karakter kendi özgün meşrebini korur (homojenleşmez), fakat iç vesveseler susar ve hikmetli/onarıcı eylem dalları kalıcı olarak açılır. |

> [!IMPORTANT]
> **Riya Simülasyonunu Önleyen 4 Altın Kural:**
> 1. **Sıfır Tebrik ve Sıfır Puan Bildirimi:** Oyuncu bir ayıbı örttüğünde veya hakkından vazgeçtiğinde ekranda asla `+1 Fazilet`, `Gönül Aynası Yükseldi!` gibi nefsi okşayan bir yazı, ses veya efekt çıkmaz. İyilik, tıpkı gerçek hayattaki gibi sessiz kalır.
> 2. **Bedelli İhsan (Nefis Seçeneğinin Cazibesi):** Nefis perdesiyle hareket etmek zahirde kısa vadeli konfor, itibar, haklı çıkma hazzı veya maddî koruma sağlar. Buna karşılık onarıcı/ihsan adımı atmak oyuncudan **gerçek bir feragat** (cebindeki son akçeyi vermek, yanlış anlaşılmayı sineye çekmek, alkışı başkasına bırakmak, vakit kaybetmek) ister.
> 3. **Gizli Ucb ve Minnet Sınavı:** Oyuncu gizlice yaptığı bir iyiliği ilerleyen bir sahnede dile getirip övünürse veya muhatabının yüzüne vurursa (*minnet ve ucb*), hiçbir uyarı yazısı çıkmadan o amelin bıraktığı manevî berraklık yeniden perdelenir (`set hicab_ucb`).
> 4. **Çift Yönlü Sükût:** Diyalogda konuşmayıp susmak (*Sükût*) otomatik bir "kazanma tuşu" değildir. Dedikodu ve öfke meclisinde susmak edep iken; bir mazluma iftira atılırken konforunu bozmamak için susmak **korkaklık ve atalet perdesidir**.

---

### 3.3 Örnek Mekanik Uygulama: *Adl* ve *Basîr* Yatkınlıkları Puansız Nasıl Çalışır?

#### Örnek 1: Mizan Hassasiyeti (**el-Adl** Temâyülü) Baskın Bir Sâlik
* **Fıtrî İstidâd (Nûr Yönü):** Çarşıda, vakıfta veya sözleşmede gizli haksızlıkları ve ölçü kaçıklıklarını anında fark eder; mazlumun hakkını savunacak keskin muhakeme seçeneklerine sahiptir.
* **Nefis Perdesi (`hicab_adl` — Af ve İhsan Boyutu Perdeliyken Doğan Benlik Tuzakları):**
  1. *Kuru Hesapçılık:* Hatası olan bir insana merhamet etmeyi "nizamın bozulması" sayar; en ağır cezayı en doğru seçenek gibi görür.
  2. *Gönül Çetelesi:* Yaptığı hizmetlerin karşılığını içten içe sayar (*"Ben üç yük odun taşıdım, o bir yük taşıdı"*).
  3. *Takdiri Kendi Dar Terazisiyle Tartma:* Sebebini bilmediği bir acıyla karşılaştığında gönlü hızla daralır (*Kabz*) ve isyana savrulur.
* **Puansız Tezkiye Vakası:** Tamamen **haklı olduğu** bir alacak veya tartışmada, karşı tarafı herkesin önünde mahkûm etme gücü ve belgeleri elindeyken; hiçbir itibar kazanmayacağını bilerek alacağından sessizce vazgeçip senedi ateşe attığında (`set asar_hesap_yakildi`) ekranda puan belirmeksizin `hicab_adl` perdesi kalkar ve `idrak_afuvv` (merhametle dengelenmiş mizan) uyanır.

#### Örnek 2: Keskin Nazar ve Feraset (**el-Basîr** Temâyülü) Baskın Bir Sâlik
* **Fıtrî İstidâd (Nûr Yönü):** Muhatabının ses tonundaki ve beden dilindeki gizli kırıklığı veya yalanı sezme, rüya sembollerini derin okuma, kendi iç hareketlerini erken fark etme.
* **Nefis Perdesi (`hicab_basir` — Ayıp Örtücülük ve Hilm Perdeliyken Doğan Benlik Tuzakları):**
  1. *Kusur Avcılığı (Tecessüs):* Başkalarının mahrem sırlarını ve kapalı mektuplarını kurcalama dürtüsü.
  2. *Kuruntu Çemberi:* Her bakışın altında gizli bir kasıt arayan yorucu iç fısıltılar ekranı sarar.
  3. *Zekâ Gösterisi Olarak İfşa:* Gördüğü kusuru ıslah için değil, *"Gözümden kaçmaz"* üstünlüğünü kanıtlamak için topluluk içinde yüzüne vurup kalp kırma.
  4. *Gören Benlik Yanılsaması (*Sekr*):* Sezgilerini kendi üstünlüğüne yorup insanlara yukarıdan bakma.
* **Puansız Tezkiye Vakası:** Üşüdüğü için vakıf kandilini cübbesine saklayan yoksul bir talebeyi suçüstü gördüğünde; onu ifşa edip müderrisin takdirini toplamak yerine kendi kesesinden iki kandil parasını vakıf kutusuna sessizce bırakıp oradan uzaklaştığında (`set asar_mum_ortuldu`) —ve ertesi gün müderris eksikliği sorduğunda bile kendisini öne çıkarmadığında— `hicab_basir` perdesi aralanır, `idrak_settar` (ayıp örten hikmetli nazar) yerleşir.

---

### 3.4 18 Esmâ Ekseni: Fıtrî İstidâd, Nefis Perdesi (*Hicâb*) ve Muvazene Tablosu

> [!TIP]
> **Terminoloji ve Senaryo Ölçek Notu ("Ortak Belde Omurgası, Meşrebe Özgü Mercek"):** Aşağıdaki tabloda yer alan klasik isimler **tasarım ekibinin ontolojik pusulasıdır**; oyuncuya ham liste olarak dayatılmaz. Senaristler her görevde 18 ayrı dal veya her meşrep için ayrı bir oyun haritası yazmak zorunda değildir: Bir vaka doğası gereği **3–4 ilgili ekseni** sınar ve oyuncunun şâkilesine göre etiketsiz, gerçekçi **3 ila 5 insanî tavır** açar. Başlangıçtaki ve kırılma noktalarındaki ana sahneler (ör. Bölüm 0 şehir/çarşı/mezarlık akışı veya *Manisa Bîmarhanesi*) tüm meşreplerin doğal olarak kesiştiği **ortak mekân omurgaları** üzerinde kurgulanır; ancak ilim meşrepli bir Sâlik güne medrese avlusundaki münazarada başlarken, emek/zanaat meşrepli bir Sâlik aynı beldenin demirciler çarşısındaki işliğinde başlar ve her biri ortak krize kendi nefis perdesinin diliyle düşer *(ayrıntılı ölçek çözümü için bkz. [Bölüm 7.2](#72-anlatı-ve-dallanma-ölçeği-zorlukları-combinatorial-scope))*.

| # | Tecelli Ekseni | İnsandaki Fıtrî İstidâd (Nûr ve Hüner Yönü) | Nefis Perdesi (*Hicâb* — Benlik Karıştığında Doğan Sapma) | Muvazene / Tezkiye Yönü (Tamamlayıcı Fazilet) | Misâl Aynası Sembolü |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | **el-Adl** | Hakkaniyet, ölçü hassasiyeti, zulme direniş | Merhametsiz kuralcılık, çetele tutma, takdiri kendi dar terazisiyle yargılama | Af, karşılıksız ihsan ve hikmetli bakış (*Afuvv, Vehhâb, Hakîm*) | **Terazi** |
| **2** | **el-Afuvv** | Bağışlayıcılık, kin tutmama, gönül genişliği | İlkesiz taviz, zalime boyun eğme, hakkı koruyamama | Ölçü ve metanet (*Adl, Kaviyy*) | **Yağmur / Durgun Su** |
| **3** | **el-Basîr** | Keskin feraset, ibret nazarı, nefis muhasebesi | Kusur avcılığı (tecessüs), aşırı analiz kuruntusu, ifşa, *"ben görüyorum"* gururu | Ayıp örtücülük ve yumuşaklık (*Settâr, Halîm*) | **Baykuş / Ayna Göz** |
| **4** | **es-Settâr** | Sırdaşlık, edep, mahremiyeti ve onuru koruma | Gerçeği halı altına süpürme, kendi suçunu gizleyip yüzleşmekten kaçma | Dürüst yüzleşme ve hakkaniyet (*Basîr, Adl*) | **Gece Örtüsü / Perde** |
| **5** | **el-Alîm** | Kavrayış derinliği, metin ve delil çözme hüneri | İlim gururu (malumatfuruşluk), kuru şüphe sarmalı, halkı küçümseme | Acziyeti itiraf ve samimi muhabbet (*Tevvâb, Vedûd*) | **Divit / Kitap** |
| **6** | **el-Hakîm** | Sebeplerin ardındaki hikmeti okuma, teenni | Soğuk felsefecilik, acıya uzaktan bakıp hareketsiz kalma | Sıcak şefkat ve cömert eylem (*Rahîm, Vehhâb*) | **Usturlab / Hekim** |
| **7** | **er-Rahîm** | Derin şefkat, kırık gönülleri onarma | Acıma gururu (*"kurtarıcı"* benliği), aşırı korumacılıkla başkasının sorumluluğunu bozma | Hikmetli sınır ve sabır (*Hakîm, Sabûr*) | **Kuş Kanadı** |
| **8** | **el-Halîm** | Öfkeyi yutma, sükûnet, muhataba mühlet tanıma | Korkaklığı yumuşaklık sanma, bastırılmış kırgınlık biriktirme | Cesaret ve hakkı ikame (*Kaviyy, Adl*) | **Zeytin Ağacı** |
| **9** | **el-Kaviyy** | Çileye dayanım, cesaret, zorlukta sebat | Tahakküm, sertlik, *"nefsi kendi bileğimle yenerim"* iddiası | İnce zarafet ve gönül bağı (*Latîf, Vedûd*) | **Aslan / Kalkan** |
| **10** | **el-Latîf** | İnce edep, kırmadan nüfuz etme, nezaket | Aşırı alınganlık, dünyanın kabalığına küsüp kabuğuna çekilme | Metanet ve tahammül (*Kaviyy, Sabûr*) | **Seher Yeli** |
| **11** | **el-Vedûd** | Saf muhabbet, gönülleri kaynaştırma, vefa | Fânî suretlere bağımlılık, insanların onayına ve övgüsüne esir olma | Gönül tokluğu ve istiğna (*Ganî*) | **Pervane** |
| **12** | **el-Ganî** | Gönül tokluğu (istiğna), dünyevî hırsa kapılmama | *"Kimseye muhtaç değilim"* büyüklenmesi, yardımı reddedip yalnızlaşma | Muhabbet, tevazu ve paylaşma (*Vedûd, Tevvâb*) | **Dağ Zirvesi** |
| **13** | **el-Vehhâb** | Hesapsız cömertlik, karşılıksız ikram | Gizli minnet yükleme (*"veren el"* üstünlüğü), ölçüsüz savurganlık | Sağ elin verdiğini sol elden gizleme ve hikmet (*Settâr, Hakîm*) | **Pınar** |
| **14** | **er-Rezzâk** | Helal emek, alın teri, üretkenlik | Yarın kaygısıyla biriktirme hırsı, kazancı yalnızca kendi hünerinden bilme | Cömert paylaşım ve tevekkül (*Vehhâb, Ganî*) | **Buğday Başağı / Arı** |
| **15** | **el-Musavvir** | Sanat, estetik, eşyadaki ince ahengi sezme | Dış süse ve parlak suretlere aldanma (*Arzu Sarayı* yanılsaması) | Özü görme ve gönül tokluğu (*Basîr, Ganî*) | **Pergel / Nakış** |
| **16** | **es-Sabûr** | Darlıkta sebat, acele etmeden vakti bekleme | Tembelliğe, atalete ve haksızlığa boyun eğmeye "sabır" kılıfı uydurma | Yerinde hamle ve adalet (*Kaviyy, Adl*) | **Kuyu** |
| **17** | **es-Semî'** | Can kulağıyla dinleme, söylenmeyeni işitme | Dedikoduya ve vesveseye kulak asma, *"elâlem ne der"* tasası | Ayıp örtme ve iç bağımsızlık (*Settâr, Ganî*) | **Ney / Kamış** |
| **18** | **et-Tevvâb** | Hatayı bahane aramadan kabul, arınma ve özür | Suçluluk batağına saplanıp ümitsizliğe (*ye's*) düşme | Rahmet ve affa sığınma (*Rahîm, Afuvv*) | **Kül İçinde Tohum** |

---

## BÖLÜM IV — HİKÂYE KURGUSU TEORİSİ: TASAVVUFÎ MONOMİT VE 7 TEMEL KURGU

Anlatı teorisindeki **Kahramanın Yolculuğu (Monomit)** ve **7 Temel Hikâye Kurgusu**, tasavvuftaki **Seyr ü Sülûk** ile birleştirildiğinde senaryo ekibi için tekrara düşmeyen zengin bir bölüm matrisi oluşturur.

### 4.1 Tasavvufî Monomit (Üç Büyük Hareket)
1. **Ayrılış (*Alışılmış Düzenin Çatlaması* — Bölüm 0):** Sâlik, kendi meşrebinin (ister medresedeki kuru ilim tartışmalarının, ister çarşıdaki katı hak-hukuk kavgasının, ister zanaattaki suret tutkusunun) kalbindeki boşluğu dolduramadığını fark eder; kendi nefis perdesiyle ilk kez duvara çarpar ve Aynalı Baba'nın kulübesinden dergâhın eşiğine yönelir.
2. **Seyr ü Sülûk (*Perdelerle Yüzleşme ve Muvazene* — 4 Kapı 40 Makam):** Zâhirde insanî ilişkiler, emek ve kul hakkı sınavları; Misâl'de içsel yanılsamalarla sözsüz ve sembolik yüzleşmeler.
3. **Dönüş (*Halk İçinde Hak İle* — Final):** Kazanılan duruluğu bir dağ başına saklamak değil; başlangıçtaki şehre dönüp kimseye vaaz vermeden, gösterişsiz ve sessiz bir şifa kaynağı olarak hayatın içine karışmak.

### 4.2 Yedi Temel Hikâye Kurgusunun Görev ve Makam Şablonu

| # | Evrensel Temel Kurgu | Tasavvufî Karşılığı | Oyundaki Bölüm / Sahne Uygulaması |
| :-: | :--- | :--- | :--- |
| **1** | **Canavarı Alt Etmek** *(Overcoming the Monster)* | Dışarıdaki düşmanı değil, içerideki *Nifak, Gazap ve Benlik İddiası*nı tanıyıp aşmak. | **Fark Dağı (Temaşa Bayramı)** ve **Kaf ve Anka** (Kaba kuvvetin yetmediği yerde hikmet ve muhabbetle çözülme; *oyuncunun çabası boşa çıkarılmaz, aksine kalkanı indirip teslimiyet hamlesini bizzat seçmesi sağlanır*). |
| **2** | **Hiçlikten Gönül Zenginliğine** *(Rags to Riches)* | Sahte dünya itibarından tevazuya inen Sâlik'in, gerçek içsel hürriyete kavuşması. | Dergâhta ve çarşıda en sade hizmetlerden başlayıp gönül olgunluğuna uzanan ana gelişim yayı. |
| **3** | **Arayış** *(The Quest)* | Uzaklarda aranan sırrın (*Simurg / Cabilsa*), yol boyu arınan yolcunun kendi gönül aynasında belirmesi. | **Kaf ve Anka Levhaları** ve **Cabilka → Cabilsa** yolculuğu. |
| **4** | **Yolculuk ve Dönüş** *(Voyage and Return)* | Bir ney nefesi veya tefekkürle **Misâl Âlemi**'ne geçip, bakışı değişmiş olarak **Zâhir**'e uyanmak. | Tüm **Misâl / Hayâl Âlemi** sekanslarının temel ritmi. |
| **5** | **İlahi Komedi** *(İkilikten Tebessüme)* | Sahte kavgaların, benlik davalarının ve kibirli ciddiyetin düşüp insanın kendi hâline tebessüm edebilmesi. | **Körler Şehri (Tantan–Tonton)**, **Karınca Vadisi** ve **Bîmarhane Aynaları**. |
| **6** | **Trajedi Eşiği** *(Perdeye Teslimiyet)* | Sâlik'in kendi nefis perdesinde (acımasız muhasebe, kusur ifşası, benlik sarhoşluğu) ısrar edip kalp kırması. | **Arzu Sarayı Çöküşü**, **Benlik Sarhoşluğu (*Sekr*) Krizi** ve telafiyi reddetme hâlinde açılan buruk sonlar. |
| **7** | **Yeniden Doğuş** *(Rebirth)* | Daralmış veya kibirle katılaşmış kalbin, samimi bir pişmanlık ve şefkat dokunuşuyla yeniden yumuşaması. | **Manisa Bîmarhanesi**'nde benlik iddiasının kırılıp sade insanî merhamete dönüş. |

---

## BÖLÜM V — UZUN SOLUKLU HİKÂYE MİMARİSİ: 4 KAPI, 40 MAKAM VE RİTİM ÇEŞİTLİLİĞİ

Oyun **25–40 saatlik** zengin bir Anadolu anlatısı olarak dört mevsim ve dört büyük kapı boyunca akar. **40 Makamın mekanik bir kontrol listesine (formül yorgunluğuna) dönüşmemesi için** makamlar tek tip diyalog görevleri olarak değil; *gündelik zanaat/dergâh ritmi, sessiz gözlem ve feraset bulmacaları, sözsüz Misâl yürüyüşleri ve çok katmanlı şehir vakaları* arasında değişen doğal bir ritimle örülür:

| Perde | Kapı & Makamlar | Nefs Mertebesi | Mevsim & Coğrafya | İçsel Arınma Odağı | Başlıca Zâhir / Misâl Sahneleri |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Prolog** | **Bölüm 0** *(Eşik)* | Gaflet / Emmâre | Geç Yaz — Şehir, Mesire, Eski Mezarlık | Üç eşik hatırasıyla şâkilenin belirişi ve **ilk nefis perdesiyle** yüzleşme. | *Belde Vakası (Medrese/Çarşı)*, *Subaşı Meczupları*, *Aynalı Baba'nın Kulübesi* |
| **Perde I** | **1. Kapı: Şeriat** *(Makam 1–10)* | Emmâre → Levvâme | Sonbahar — Dergâh, Orman, Köy, Çarşı | Özü sözü bir kılma, kul hakkı, helal emek ve ayıp örtme edebi. | *Eğri Odun*, *Dürüst Zanaatkâr ve Gösteriş Sınavı*, *Çarşı Ölçü Vakaları* |
| **Perde II** | **2. Kapı: Tarikat** *(Makam 11–20)* | Levvâme → Mülhime | Kış — Karlı Dergâh, Halvethane, Bîmarhane, Misâl | Nefis perdesiyle açık yüzleşme; kuru irade iddiasının kırılıp **Muhabbet ve Tevazu** ile yumuşama. | ***Yokluk Tepesi & Arzu Sarayı***, ***Temaşa Bayramı (Fark Dağı)***, ***Manisa Bîmarhanesi*** |
| **Perde III** | **3. Kapı: Marifet** *(Makam 21–30)* | Mülhime → Mutmainne → Râziye | İlkbahar — Kervansaray, Harabeler, Misâl | İlim ve "keşf/sezgi" benliğini hilm, sükût ve hayretle durulaştırma. | *Körler Şehri*, *Karınca Vadisi*, *Azamet Sahası*, *Kaf ve Anka*, *Sonsuz Bilmece* |
| **Perde IV** | **4. Kapı: Hakikat** *(Makam 31–40)* | Marziyye → Kâmile | Seher / Yaz — Cabilka–Cabilsa, Hayret Vadisi, Şehir | Gösterişsiz muvazene; şehre dönüp sıradan hayatın içinde sessizce yara sarma. | *Cabilka → Cabilsa*, *Leyla'sız Mecnun*, *Aynalı Baba'nın Vedası*, *Çarşıda Sessiz İyilik* |

---

## BÖLÜM VI — HÂLLER, SAPMA–TELAFİ DÖNGÜSÜ VE PUANSIZ GÖREV ŞABLONU

### 6.1 Dinamik Hâl Sistemi (`HicabHalSystem`), Görsel Ergonomi ve Telafi Döngüsü
* **Gaflet, Daralma (*Kabz*), Ferahlık (*Bast*), Cezbe (*Vecd*), Benlik Sarhoşluğu (*Sekr*) ve Duruluk (*Sahv / Basiret*)** hâlleri, ekranda hiçbir yazı veya yüzde çubuğu olmadan Luminati motorunun `PostFX` (ışık sıcaklığı, doygunluk, vinyet, odak derinliği) ve `MakamAudio` (Sabâ, Rast, Hicaz, Uşşak ney makamları) katmanlarını canlı olarak yönetir. Uzun soluklu (25–40 saatlik) oynanışta **görsel ve işitsel yorgunluk oluşmaması için** ağır grileşme/boğuklaşma efektleri yalnızca kırılma ânında kısa süreli dramatik vurgu olarak uygulanır; keşif sırasında *Kabz* hâli oyuncuyu yormayan ince makamsal geçişler ve sembolik rüya ipuçlarıyla taşınır.
* **Game Over Yerine Gerçek Sonuç, Sebatın Değeri ve Telafi Bedeli:** Sâlik nefis perdesine yenik düştüğünde oyun "Kaybettiniz" ekranıyla kesilmez; buna karşılık **hata yapmayı doğru davranmaktan (*sebat*) daha cazip veya daha ödüllendirici kılan bir yapıya da izin verilmez**. Kırılan kalbin veya bozulan işin dünyadaki ağır izi (*Âsâr*) kalıcı olarak sahneye yansır, gönül daralır (*Kabz*) ve o perde ancak kırılan insana gidip **somut bir telafi ve özür bedeli** ödendiğinde aralanabilir. Nefis perdesine direnip *sebat* gösteren oyuncu ise yıkım yaşanmadan yalnızca duru bakışa açık olan özel **keşf/basiret sahnelerine**, sarsılmamış dostluk bağlarına ve berrak Misâl geçitlerine erişir *(bkz. [Bölüm 7.1](#71-oynanış-ve-mekanik-tasarım-zorlukları-tersine-frp-paradoksları))*.

### 6.2 İleri Aşama Üretim İçin Standart "Puansız 4 Boyutlu Makam / Görev Kartı"

Bundan sonra yazılacak her bölüm ve görev, sayısal puan veya mekanik etiket barındırmayan aşağıdaki şablonla doğrudan oyun motoruna (`StoryState.js`) hazır biçimde üretilecektir:

```markdown
### [Perde / Kapı] — Makam #[No]: [Makam ve Sahne Adı]
- **Temel Hikâye Kurgusu & Ritim Türü:** [7 Kurgudan Biri] | [Şehir Vakası / Sessiz Gözlem / Gündelik Hizmet / Sözsüz Misâl]
- **1. ŞÂKİLE VE PERDE BOYUTU (Arka Plan Mantığı — Oyuncuya Gösterilmez):**
  - *Sınanan Fıtrî Yatkınlıklar:* [Örn. temayul_adl, temayul_basir]
  - *Tetiklenen Nefis Perdeleri:* [Örn. hicab_adl (Kuru Hesapçılık), hicab_basir (Kusur İfşası)]
  - *Uyanacak Muvazene İdraki:* [Örn. idrak_afuvv, idrak_settar]
- **2. MİSÂL VE HÂL BOYUTU (Sembol, İklim ve İç Ses):**
  - *Görsel/İşitsel Ayna:* [Rüya sembolündeki değişim veya ney makamı / ışık geçişi]
  - *İç Fısıltı (`bark` — Duru Türkçe, Vaazsız):* ...
- **3. FİİLLER BOYUTU (Vaka ve Etiketsiz İnsanî Seçimler):**
  - *Olay (Zâhir veya Misâl Vakası):* ...
  - *Oyuncuya Sunulan Yalın Diyalog & Tavırlar (Mekanik Etiket Yok!):*
    - `> [if temayul_X and hicab_X]` "[Nefse haklı, akılcı ve zahirde kazançlı görünen doğal cümle/eylem]"
    - `> [Somut Bedel / Feragat Gerektiren Doğal Tavır]` "[Örn. Kendi kesesinden eksiği sessizce tamamlayıp oradan ayrılmak]"
    - `> [Sükût — Zamanlayıcı Sonuna Kadar Bekle]` *(Bağlama göre edep VEYA haksızlık karşısında korkaklık sonucu üretir)*
- **4. ŞEHÂDET BOYUTU (Puansız Âsâr, Ucb Sınavı ve İdrak):**
  - *Dünyadaki Kalıcı İz (`when`/`unless`):* [Sahnede değişen somut nesne, mekan veya NPC davranışı — Sıfır +1 bildirimi!]
  - *Sonraki Sahnede Gizli Ucb / Minnet Yoklaması:* [Oyuncu yaptığı iyiliği sonradan öne çıkarırsa: `set hicab_ucb`]
  - *Durum Dönüşümü:* (`set asar_...`, `clear hicab_X`, `set idrak_Y`, `HalSystem -> Bast`)
  - *Derviş Risalesi (İsteğe Bağlı Haşiye Notu):* [Meraklısı için makamın klasik tasavvuf edebiyatındaki kısa ve zarif karşılığı]
```

---

## BÖLÜM VII — TASARIM ZORLUKLARI, "TERSİNE FRP" PARADOKSLARI VE MİMARİ ÇÖZÜMLER

Tasavvufî bir iç yolculuğu (benliği kırma, riyadan arınma ve hiçlik bilinci) klasik rol yapma oyunu (güç biriktirme, istatistik büyütme ve ödül maksimizasyonu) mecrasına taşırken ortaya çıkan **beş temel tasarım zorluğu** ve bu GDD mimarisinin (v0.5) her bir soruna getirdiği **yapısal çözümler** aşağıda kayıt altına alınmıştır. Bu bölüm, önceki bölümlerde atıf yapılan tasarım kararlarının gerekçe referansıdır.

### 7.1 Oynanış ve Mekanik Tasarım Zorlukları ("Tersine FRP" Paradoksları)

1. **"İlaç Seçeneğin Barizliği" ve *Meta-Gaming* Riski**
   * **Tasarım Sorunu:** Diyaloglarda nefis perdesinden doğan seçenekler açıkça kibirli/sert dururken, olgun ve merhametli seçenek (`[İlaç Seçimi]`) etiketiyle, hiçbir ön koşul veya dünyevî bedel olmadan sunulursa; oyuncu karakterin içsel krizini hiç yaşamadan refleks olarak "iyi şıkkı" seçip geçer (*meta-gaming*).
   * **Mimari Çözüm:** Tüm mekanik etiketler kaldırılmıştır (**Etiketsiz Doğal Seçimler**) ve **Bedelli İhsan / Perde Kilidi** kuralı getirilmiştir. Nefis seçeneği zahirde düzeni koruyan, haklı çıkaran veya oyuncuyu zarardan kurtaran en akılcı seçenek gibi görünür. Onarıcı adım ise ya oyuncudan **somut bir feragat** (kendi kısıtlı akçesini gizlice vermek, itibar kaybını ve yanlış anlaşılmayı sineye çekmek, zaman kaybetmek) talep eder ya da Sâlik o eksendeki `hicab_*` perdesiyle yüzleşip duvara çarpmadan (`imtihan_*`) diyalogda doğrudan belirmeyip oyuncunun sahnede aktif gözlem/eylem yapmasını gerektirir.

2. **"Manevî XP Kasma" (*Riya Simülasyonu*) Çelişkisi**
   * **Tasarım Sorunu:** Oyunun gayesi benlik iddiasını kırmakken, yapılan her tevazu veya iyilik davranışını `es-Settâr + 1` ya da `gonul_aynasi + 1` gibi sayısal artışlarla ödüllendirmek felsefî bir çelişki doğurur. Arayüz sanatsal olsa dahi oyuncu "denge çubuğunu doldurmak için iyilik yapma" (manevî muhasebecilik ve riya) refleksine sürüklenir.
   * **Mimari Çözüm:** Oyundaki tüm sayısal fazilet sayaçları ve `+1` bildirimleri kaldırılmıştır (**Puansız Tezkiye**). İyilik anında hiçbir ödül sesi veya arayüz parlaması çıkmaz; sonuç yalnızca dünyada sessiz bir iz olarak kalır. Üstelik **Gizli Ucb ve Minnet Sınavı** sayesinde, oyuncu gizlice yaptığı bir iyiliği sonraki sahnelerde övünmek veya minnet yüklemek için dile getirirse, hiçbir uyarı çıkmadan `hicab_ucb` tetiklenir ve kazanılan içsel duruluk yeniden perdelenir.

3. **Matematiksel Erken Düzleşme ve Karakterin Homojenleşmesi**
   * **Tasarım Sorunu:** Nefis çatışmasını `Baskın Puan - Tamamlayıcı Puan >= 2` gibi aritmetik bir farka bağlayan sayısal modellerde, başlangıçta düşük olan tamamlayıcı vasıf ilk birkaç görevde `+1 / +2` aldığında fark hızla kapanır. Bunun sonucunda hem karakterin ana iç çatışması daha 1. Perde bitmeden matematiksel olarak sönümlenir hem de orta oyundan itibaren tüm istatistikler eşitlendiği için farklı Sâlik profilleri birbirinin kopyasına dönüşür (*homojenleşme*).
   * **Mimari Çözüm:** Aritmetik fark formülü yerine **Üç Aşamalı Niteliksel Durum Mimarisi** (`temayul_X + hicab_X` → `imtihan_X / kabz_X` → `idrak_Y`) kurulmuştur. Sâlik'in fıtrî meşrebi (`temayul_X`) oyun boyunca asla silinmez; mizan meşrepli bir Sâlik finalde de dünyayı mizan penceresinden okur, ancak 1. Kapı'da kaba kuralcılık perdesini aşarken 2. ve 3. Kapı'da aynı meşrebin çok daha ince perdeleriyle (*gizli çetele, kaderi kendi terazisiyle tartma*) sınanır. Böylece hem çatışma 40 makama yayılır hem de karakterin şahsiyeti korunur.

4. **"Game Over Yok" Döngüsünde Gerilim (*Stakes*), Hatanın Fazla Ödüllendirici Olması ve *Kabz* Yorgunluğu**
   * **Tasarım Sorunu:** Nefis perdesine yenilmenin oyunu bitirmemesi, üstelik sapma hâlinde ekstra dramatik sahnelerin (ör. *Arzu Sarayı*'nın çöplüğe dönüşmesi) ve tövbe kazanımlarının açılması, "yanlış yapmanın sebat etmekten daha ilginç ve kârlı olması" riskini doğurur. Tersine, *Kabz* (daralma) cezasının 30 saat boyunca ekranı gri ve sesi boğuk tutması ise oyuncuda ciddi duyusal yorgunluk yaratır.
   * **Mimari Çözüm:**
     * *Sebat vs. Sapma Dengesi:* Sapma hiçbir zaman "bedava içerik + kolay puan" kapısı değildir; kırılan bir gönlün mesafesi ve dünyadaki yıkıcı iz (*Âsâr*) kalıcıdır, perdeyi kaldırmak ağır bir **telafi bedeli** ister. Nefse direnip *sebat* eden oyuncu ise sapma yaşayanın göremediği berrak **Keşf ve Basiret sekanslarına** (ör. *Yokluk Tepesi* şafağı, sarsılmamış yoldaş sırları) doğrudan erişir.
     * *Görsel/İşitsel Ergonomi:* `PostFX` grileşmesi ve boğuk ses yalnızca kırılma ânında kısa süreli (akut) bir sarsıntı olarak vurur; normal keşif akışında *Kabz* hâli gözü yormayan ince Sabâ ney dokunuşları, iç fısıltılar ve rüya sembollerindeki huzursuzlukla hissettirilir.

5. **Aksiyon/Yüzleşme Mekaniği vs. "Bilekle Yenememe" Felsefesi (*Scripted Defeat* Riski)**
   * **Tasarım Sorunu:** *Fark Dağı* gibi sembolik yüzleşmelerde oyuncuya önce aksiyon mekaniğiyle *Gazap*'ı yendirip, hemen ardından *Nefs-i Emmâre* karşısında kontrolü elinden alarak senaryo gereği zoraki yenilgiye uğratmak (*scripted loss*) ve dışarıdan gelen bir karakterle kurtarmak oyuncuda çaresizlik ve tatminsizlik üretir.
   * **Mimari Çözüm:** Zoraki ara sahne yenilgisi yerine **İradî Teslimiyet Mekaniği** uygulanır. Oyuncu *Nefs-i Emmâre*'ye kendi kılıcıyla (`el-Kaviyy` iddiasıyla) saldırdıkça düşmanın kendi hamlelerini aynalayıp büyüdüğünü bizzat oynanış içinde fark eder; çözüm kontrolün oyuncudan alınması değil, oyuncunun kendi iradesiyle **kılıcı kınına koyma / kalkanı indirme** eylemini seçerek *Muhabbet* tecellisine kapı açmasıdır.

6. **"Sükût" (Susma) Mekaniğinin İstismarı veya Pasifleşmesi**
   * **Tasarım Sorunu:** Diyalog zamanlayıcısı akarken hiçbir tuşa basmayıp susmak her sınavda gizli "bilge derviş" seçeneği olursa, oyuncu mekaniği hızla çözer ve tüm diyalogları pasifçe bekleyerek geçmeye başlar.
   * **Mimari Çözüm:** **Çift Yönlü Bağlamsal Sükût** kuralı işletilir. Dedikodu, öfke ve nefis müdafaası anlarında susmak edep ve hilm iken; bir mazluma iftira atılırken veya kul hakkı çiğnenirken konforunu bozmamak için susmak **korkaklık ve atalet perdesi** (`hicab_halim` / `hicab_sabur`) olarak işlenir ve sahnede ağır bir vebal izi bırakır.

---

### 7.2 Anlatı ve Dallanma Ölçeği Zorlukları (*Combinatorial Scope*)

1. **Emergent Başlangıç Vaadi vs. Sabit Senaryo Omurgası (*Ludonarrative Dissonance* vs. Üretim Maliyeti)**
   * **Tasarım Sorunu:** Sabit sınıf bulunmayan oyunda tüm karakterler aynı "medrese talebesi" senaryosuna (ilim münazarası, şüphe krizi, *"teleskopların göremediğini görüyorum"* mektubu) sokulursa; ilim yerine emek, kuvvet ve sanat yatkınlığıyla (*Rezzâk · Kaviyy · Musavvir*) şekillenmiş bir **demirci/zanaatkâr Sâlik** için ağır bir anlatı kopukluğu doğar. Buna karşılık her meşrep kümesi için tamamen ayrı haritalar ve ayrı ana bölümler inşa etmek ise üretim kapsamını yönetilemez biçimde patlatır.
   * **Mimari Çözüm — "Ortak Mekân Omurgası, Meşrebe Özgü Rol ve Kriz Rezonansı":**
     * **Bölüm 0'da Ortak Belde, Farklı İşlik:** Yeni harita çoğaltmak yerine tek bir yaşayan **Anadolu Beldesi** (Medrese, Lonca Çarşısı, Subaşı ve Mezarlık bölgeleri birbirine bağlı) kullanılır. İlim meşrepli Sâlik güne medrese revakında başlarken, zanaat meşrepli Sâlik lonca çarşısındaki işliğinde, mizan/örf meşrepli Sâlik çarşı kantar ve nöbet noktasında başlar; hepsi aynı temel ahlakî vakalarla kendi mesleğinin penceresinden karşılaşır ve öğleden sonra Subaşı Mesiresi ile Aynalı Baba'nın kulübesinde ortak omurgaya bağlanır.
     * **Ortak Kırılma Mekânı, Değişken Benlik Mektubu/Krizi:** *Manisa Bîmarhanesi* gibi ana düğüm noktalarında harita ve içerideki "üç nefis aynası" ortaktır; ancak Sâlik'i o krize sürükleyen *Sekr* / benlik patlaması `StoryCondition` ile meşrebine göre değişir (ilim meşrebinde *"keşf gözüm her sırrı çözdü"* gururu, zanaat/kuvvet meşrebinde *"kusursuz eseri kendi kudretimle yarattım"* saplantısı, mizan meşrebinde *"bu bozuk düzeni tek başıma ben yargılarım"* öfkesi).

2. **40 Makam × 25–40 Saatlik Akışta "Şablon Yorgunluğu"**
   * **Tasarım Sorunu:** 40 makamın tamamı tek tip `Olay → İç Fısıltı → 3 Diyalog Şıkkı → Sahne Objesi Değişimi` şablonuyla kurgulanırsa, 8–10 makam sonra oyuncu formülü ezberler ve yolculuk mekanik bir kontrol listesine dönüşür.
   * **Mimari Çözüm — 4'lü Ritim Matrisi ve Kümeleme:** Görev kartı yalnızca arka plan veri standardıdır; oyuncuya yansıyan deneyim dört farklı oynanış ritmi arasında dönüşümlü akar:
     1. *Gündelik Dergâh ve Zanaat Ritmi:* Diyalog seçimi gerektirmeyen, el emeği, ritim ve teenni odaklı sakin hizmet sekansları (*Eğri Odun*, mutfak, bahçe, eşya onarımı).
     2. *Feraset ve Gözlem Bulmacaları:* İşaretçi olmadan NPC'lerin ince beden dilini, mekândaki sessiz ipuçlarını ve söylenmeyen kırgınlıkları okuma vakaları.
     3. *Sözsüz Misâl Seyirleri:* Hiçbir metin penceresi açılmadan yalnızca ışık, müzik makamı ve mekânsal sembollerle deneyimlenen içsel yürüyüşler.
     4. *Uzun Vadeli Şehir ve İnsan Ağları:* Seçimin sonucunun aynı dakikada değil, bir mevsim veya bir kapı sonra beklenmedik bir insan hikâyesinde filizlendiği çok katmanlı vakalar.

---

### 7.3 Tasavvufî, Teolojik ve Üslup Hassasiyetleri

1. **Didaktizm ("Vaaz Oyunu" Olma) Tehlikesi**
   * **Tasarım Sorunu:** Klasik edebî metinlerde mürşidin sayfalarca hikmet dersi vermesi doğal okunurken, 30 saatlik interaktif bir oyunda NPC'lerin sürekli oyuncunun nefsini teşhis edip nasihat çekmesi oyuncuda psikolojik direnç ("oyun bana parmak sallıyor") üretir.
   * **Mimari Çözüm:** **Takrîr Değil, Temsil ve Keşf** ilkesiyle mürşid ve derviş diyalogları son derece iktisatlı tutulur (tek bir açık uçlu soru, sade bir kahve, somut bir hizmet). Oyuncu hatasını bir NPC'nin nutkundan değil, sahnede bıraktığı soğuk sessizlikten ve kırılan insan ilişkilerinden **kendisi keşfeder**.

2. **Terminoloji Bariyeri ve Hedef Kitle Dengesi**
   * **Tasarım Sorunu:** *Şâkile, A'yân-ı Sâbite, Kabz, Bast, Sekr, Sahv, Fenâ-i Şuhud, İstidrac* gibi ağır ıstılahlar tasavvufa yabancı oyuncuyu yabancılaştırırken; kavramları tamamen silmek konuya âşinâ okuyucu nezdinde eserin metafizik derinliğini yüzeyselleştirir.
   * **Mimari Çözüm:** **İki Katmanlı İrfan Dili** ile canlı diyaloglarda Yunus Emre'nin duru, yaşayan Anadolu Türkçesi (*gönül darlığı, perde, ayna, iç fısıltısı*) kullanılır; klasik ıstılah ve kaynak derinliği ise *Tefekkür Defteri* içindeki isteğe bağlı **Derviş Risalesi (Haşiye)** yapraklarında korunur.

---

### 7.4 UX ve Karakter İnşa (*Onboarding*) Zorluğu

* **"Soğuk Başlangıç" (*Cold-Start*) Bilişsel Yükü ve Klasik RPG Beklenti Çatışması**
  * **Tasarım Sorunu:** Oyunun sıfırıncı dakikasında oyuncunun önüne 18 Esmâ'dan oluşan soyut bir tablo koyup puan dağıtmasını istemek yüksek bir bilişsel bariyerdir. Ayrıca klasik RPG alışkanlığıyla gelen oyuncu yüksek puan verdiği bir vasfın karakterini katı veya kibirli konuşturmasına (*"Ben karakterimi Adil yaptım, neden merhametsiz bir kuralcı gibi konuşuyor?"*) hazırlıksız yakalanır.
  * **Mimari Çözüm:** Soyut puan tablosu tamamen kaldırılmış; karakterin yatkınlıkları Bölüm 0'ın başında oynanan **Üç Eşik Hatırası** (veya tek bakışta anlaşılır 4 yalın **Meşrep Aynası**) üzerinden hikâyenin içinde doğal olarak keşfettirilmiştir. Böylece oyuncu kendi meşrebinin hem parlak hünerini hem de benlik karıştığında doğan nefis perdesini menüde değil, bizzat yaşadığı hatıra ve olay içinde sezgisel olarak kavrar.

---

### 7.5 Teknik Altyapı ve Üretim (*Production*) Zorlukları

* **"Sıfır Harici Binary Asset" (Salt Prosedürel Kit) Yaklaşımının Ölçek Sınırı**
  * **Tasarım Sorunu:** Luminati motorunun tüm doku, geometri, karakter ve sesleri çalışma anında JS koduyla (sıfır harici resim/ses dosyasıyla) üretmesi `poc-yunusemre` prototipi için büyük bir hız ve hafiflik avantajı sağlamıştır. Ancak 25–40 saatlik tam oyunda; Selçuklu çarşılarını, medreseleri, bîmarhaneyi, Misâl âleminin sürreal dönüşümlerini (*altın sarayın anlık harabeye, perinin cadıya dönüşmesi, beyaz fil üzerindeki peçeli pehlivan, yeşil ejderha*) ve özellikle **feraset (`el-Basîr`) mekaniğinin belkemiği olan ince NPC yüz/beden dili mikro-animasyonlarını** görsel tekrara düşmeden ve JS kod bakımını patlatmadan salt prosedürel kodla üretmek ciddi bir sanat ve mühendislik darboğazı oluşturur.
  * **Mimari Çözüm — Hibrit Varlık Üretim Hattı (*Hybrid Procedural + Curated Asset Pipeline*):**
    * **Prosedürel Kalacak Katmanlar:** Luminati'nin 24 saatlik dinamik ışıklandırması, gölge/DOF/PostFX sinematik boru hattı, hava durumu/parçacık sistemleri, modüler mimari yapı taşları (`DergahKit`, `SelcukluKit` duvar/kemer/zemin varyasyonları) ve mikrotonal prosedürel ney/ambiyans sentezi korunur.
    * **Harici Sanat/Ses Varlığıyla Desteklenecek Katmanlar:** İfade gücü yüksek karakter ve NPC beden dili animasyonları (feraset ipuçları için omuz çöküşü, bakış kaçırma, titreme), Misâl âleminin benzersiz sembolik varlıkları ve anlık sürreal sahne dönüşümleri için motorun doku/sprite yükleyicisi **küratörlü harici piksel-art sprite atlaslarını (PNG/WebP)** ve gerektiğinde **canlı akustik ney/saz motif kayıtlarını (OGG/WebM)** prosedürel sahneyle aynı ışık ve gölge katmanında (`16 PPU` standardını bozmadan) birleştirecek şekilde genişletilir.
