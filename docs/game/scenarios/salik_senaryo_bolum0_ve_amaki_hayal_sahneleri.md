# *Sâlik* Prodüksiyon Senaryo ve Sahne Rehberi: Bölüm 0 ve *A'mâk-ı Hayâl* Esinli Büyük Sahneler

> [!NOTE]
> **Doküman Statüsü:** Bu belge, [tasavvuf_oyun_tasarim_sablonu.md](../tasavvuf_oyun_tasarim_sablonu.md) (**GDD v0.5**) anayasasına %100 uyumlu, **gerçekçi ve Luminati (Three.js r186 HD-2D) motorunda doğrudan uygulanabilir** bir prodüksiyon senaryo paketidir.
>
> **İçerik Standardı:** Her sahne; **4 Boyutlu Görev Kartı**, **ASCII Harita / Koordinat Krokisi**, **Aktör–Prop–Canlı `when`/`unless` Tablosu**, **Kamera (`shot`) / `PostFX` / `MakamAudio` Rejisi**, **etiketsiz dallanmalı diyaloglar**, **motora hazır `.story` betiği** ve isteğe bağlı **Derviş Risalesi (Haşiye)** notuyla birlikte teslim edilir.

---

## BÖLÜM I — KİMLİK, TARİHSEL UYARLAMA ANAHTARI VE PUANSIZ MİMARİ

### 1.1 Tasarım Anayasası Özeti (GDD v0.5 Kuralları)
1. **Teolojik Tenzih ve Kavramsal Doğruluk:** *Esmâ-i Hüsnâ* mutlak kemâl ve nûrdur; hiçbir İlahî isme "gölge" veya olumsuz sıfat izafe edilmez. Kusur, kulun kendisine bahşedilen istidâdı nefsine mal edip tek gözlü bir beşerî hükme indirgemesindedir. Bu sapma metinde ve kodda **Nefis Perdesi (*Hicâb-ı Nefs*)** olarak adlandırılır (`hicab_alim`, `hicab_basir`, `hicab_adl` vb.).
2. **Puansız (Riyasız) Tezkiye:** Manevî XP, seviye çubuğu veya `+1` tebrik bildirimi yoktur. Yalnızca **somut dünyevî eşyalar** (ör. `akce`, `kahve_paketi`, `pirinc_ve_yag`) **Bedelli İhsan** feragat aracı olarak envanterde tutulur; içsel dönüşümler ise niteliksel `StoryState` bayraklarıyla (`temayul_*` → `hicab_*` → `imtihan_*` → `idrak_*`) ve dünyadaki sessiz izlerle (*Âsâr*) yansıtılır.
3. **Etiketsiz Doğal Seçimler & Bedelli İhsan:** Diyaloglarda doğru ya da yanlış cevabı ele veren hiçbir mekanik etiket yoktur. Nefis perdesinden doğan tavır zahirde akılcı, haklı ve maliyetsiz görünür; onarıcı tavır ise **gerçek bir dünyevî bedel** (son akçeyi verme, haksız şüpheyi sineye çekme, vakit ve emek harcama) ister.
4. **Çift Yönlü Bağlamsal Sükût & Gizli Ucb Sınavı:** Susmak otomatik kazanma tuşu değildir; öfke ve ifşa anında susmak *edep/hilm*, masum birine suç yıkılırken susmak ise *korkaklık/atalet* (`hicab_halim`) sayılır. Gizli yapılan bir iyiliği sonraki sahnede dile getirip övünmek ise uyarı vermeden `hicab_ucb` perdesini tetikler.
5. **Takrîr (Vaaz) Değil, Temsil ve Keşf:** Aynalı Baba ve diğer rehberler nutuk çekmez; kısa, nükteli, açık uçlu bir soru, sade bir kahve, bir ney nefesi ve somut bir hizmetle oyuncuyu kendi vicdanıyla baş başa bırakır. Canlı diyaloglar **Yunus Emre duruluğunda (*sehl-i mümteni*)** yazılır; klasik ıstılahlar sahne sonundaki **Haşiye** kutularında yer alır.

---

### 1.2 *A'mâk-ı Hayâl* Kaynak Eşleme ve Anakronizmsiz Anadolu Uyarlaması

Filibeli Ahmed Hilmi'nin *A'mâk-ı Hayâl* (1910) eserindeki modern dekor unsurları, metnin felsefî ve mizahî özünü koruyarak **Klasik Anadolu Selçuklu–Osmanlı** iklimine uyarlanmıştır:

| Kaynak Bölüm (PDF Sayfa) | Eserdeki Özgün Unsur | Klasik Anadolu Karşılığı (Bu Senaryo) | Luminati Sahne & Mekanik Karşılığı |
| :--- | :--- | :--- | :--- |
| **Aynalı Baba ile Konuşma** (s. 6–12) | Hükümet konağı, İspirit/Manyetizm cemiyetleri, boyunbağı, tren, rakı | Medrese–Lonca sokağı, kuru kelâm/hurufî/remil halkaları, ağır sırmalı yakalık ve burma destar, Subaşı sabah kafilesi, keskin bade/şerbet | `belde-medrese-carsi` (`48×38`), `subasi-mesiresi` (`44×36`), `eski-mezarlik` (`38×34`) |
| **Mutluluk** (s. 97–100) | Marangoz Hamdun Ağa, üç oğlu ve düzenli emek hayatı | Lonca Çarşısı'nda **Hamdun Usta ve üç oğlu** (alın teri, yevmiye adaleti, *"sekiz kol"*) | `belde-medrese-carsi` doğu yakası; medresenin kuru tartışmasına canlı kontrast & zanaatkâr Sâlik başlangıcı |
| **Yokluk Tepesi** (s. 13–20) | Sazlık ova, Bilge Kılavuz, ziyafet, 3 kâse, Arzu Sarayı, Peri/Cadı, ertesi gün eşya alma | Aynı sembolik mekân, edep çerçevesinde *el-Musavvir* imtihanı (**Suret Perisi** → **Dünya Cadısı / Pîrezen-i Dünya**) | `hayal-yokluk-tepesi` (`44×40`); canlı `when`/`unless` saray çöküşü, sebat eden için *Yokluk Şafağı* |
| **Temaşa Bayramı** (s. 20–31) | Belh, Zerdüşt çadırı, Fark Dağı, Nifak, Muhabbet, Gazap, Nefs-i Emmâre, Aşk | Aynı temsil dili; **zoraki yenilgi yerine İradî Teslimiyet** mekaniği | `hayal-fark-dagi` (`46×38`, `combat: true`); `party join muhabbet`, Denge Küresi, kılıcı kınına koyma |
| **Ulular Meclisi** (s. 64, 67) | Aynalı'nın sazla okuyuşu ve *"Elveda!"* pusulası | Tekke dışı saz taksimi ve sessiz ayrılış pusulası | *Fark Dağı* ile *Manisa* arasındaki köprü geçiş |
| **Manisa Tımarhanesi & Mektuplar** (s. 69–74) | Sâmi'nin mektubu, teleskop, Ayn-ı Ali Mezarlığı, İhtiyar Anne ve Nefise | Sâmi'nin mektubu, **rasat kulesi ve usturlab**, **Manisa Dârüşşifâsı (Bîmarhanesi)** | `manisa-ayniali` (`34×28`) + meşrebe göre değişen *Sekr* mektubu |
| **Makam Düşkünü, İki Hafız, Akıllı Deli** (s. 75–77) | Albay Cırlak Efe'nin tren kiralama hayali, İki Hafız, ziraat mühendisi atfı & Doktor Kuru Sıkı | **Serasker Cırlak Paşa**'nın **kırk katırlık kervan** kiralama hayali, **İki Hafız**, bağ ustalarını küçümseyen bağ sahibi & **Hekim Kuru Sıkı** | `manisa-bimarhanesi` (`40×34`); 3 canlı nefis aynası, *Sekr* → *Sahv* uyanışı |

---

### 1.3 Sahne 0.0 — Fıtrat Eşiği (`SakileBaslangicUI`: Puansız Karakter İnşası)

Oyuncu yeni bir yolculuğa başlarken 18 satırlık soyut bir puan tablosu görmez. İki adım oynar:
1. **İsim Verme:** Yolcusuna (*Sâlik*) bir isim verir. Motor bu ismi `campaign.json` içindeki `player.name` alanına yazar; diyaloglarda konuşmacı `player` olarak geçer. *(Aşağıdaki `.story` betiklerinde `Sâlik` adı temsili olarak yazılmıştır; üretimde `campaign.json` üzerinden oyuncunun verdiği isimle gösterilir.)*
2. **Şâkile Belirişi — Üç Eşik Hatırası:** *(Dileyen oyuncu hızlı geçiş için tek bakışta anlaşılır 4 yalın **Meşrep Aynası**ndan birini de seçebilir: **İlim ve Nazar**, **Mizan ve Sebat**, **Emek ve Nakış**, **Muhabbet ve Sefer**.)*

| Eşik Hatırası | Oyuncuya Sorulan Kısa Sahne Anısı | Seçenek Örneği (Etiketsiz) | Sessizce Atanan Bayraklar & Misâl Sembolü |
| :--- | :--- | :--- | :--- |
| **1. Çarşı Kantarı** *(Ölçü Anı)* | Çocukken çırak olarak tarttığın buğdayda ustanın gözünden kaçan yarım avuçluk bir eksik gördün. | *"Ağırlığı tamamlayıp deftere olduğu gibi yazdım."* | `set temayul_adl` · `set hicab_adl` · Sembol: **Terazi** |
| **2. Yırtık Yazma** *(Kusur & Sır Anı)* | Komşunun oğlu ödünç aldığı kıymetli bir kitabın sayfasını yırttı ve telaşla saklamaya çalıştı. | *"Parmaklarındaki mürekkep lekesinden hemen anladım ama yüzüne vurmadım."* / *"Üstünde ne olduğunu hemen fark edip doğrulatana kadar soru sordum."* | `set temayul_basir` · `set hicab_basir` · Sembol: **Baykuş** |
| **3. Gece Kandili** *(Arayış & Emek Anı)* | Kış gecesi sokağın sonunda tek bir pencere yanıyordu; sen sabaha dek neyle oyalanırdın? | *"Sayfaların arasında neden böyle olduğunu aramakla."* *(Veya: "Tahtayı yontup eğrisini doğrultmakla.")* | `set temayul_alim` · `set hicab_alim` · Sembol: **Divit** *(Zanaat seçilirse: `temayul_rezzak`, `temayul_musavvir` · Sembol: **Pergel / Başak**)* |

#### "Ortak Belde, Farklı İşlik" Başlangıç Kancası (GDD §7.2.1)
Bu belgedeki tam sahne dökümü **İlim · Nazar · Mizan** meşrepli Sâlik (medrese danişmendi) üzerinden örneklendirilmiştir. Ancak yeni harita çoğaltılmaz; tüm meşrepler aynı `belde-medrese-carsi` haritasında farklı bir işlikte uyanır ve öğleden sonra Subaşı ile Eski Mezarlık omurgasında buluşur:

| Meşrep Aynası | `belde-medrese-carsi` Başlangıç Noktası | `manisa-ayniali` Öncesi *Sekr* Krizi / Mektup Çekirdeği (`StoryCondition`) |
| :--- | :--- | :--- |
| **İlim ve Nazar** *(Ana Dikey Kesit)* | Medrese Revakı (`x: 11.5, z: 11.5`) — Kandil ve münazara vakası | `if temayul_alim or temayul_basir`: *"Rasat kulelerinin ve usturlapların seçemediği âlemleri mânâ gözüm görüyor..."* |
| **Mizan ve Sebat** | Çarşı Kantar & Nöbet Köşesi (`x: 28.5, z: 24.0`) — Eksik dirhem ve çırak vakası | `if temayul_adl and not temayul_alim`: *"Kentin bütün terazileri eğri; bu bozuk düzeni tek başıma ben yargılayacağım..."* |
| **Emek ve Nakış** | Hamdun Usta'nın Marangoz İşliği (`x: 36.0, z: 16.5`) — Çatlak rahle ve gösteriş vakası | `if temayul_rezzak or temayul_musavvir`: *"Kusursuz eseri kendi bileğimle yonttum; eğri ağaçların yanında işim yok..."* |
| **Muhabbet ve Sefer** | Kervansaray / Çeşme Meydanı (`x: 22.0, z: 29.0`) — Gurbetçi yolcu ve minnet vakası | `if temayul_vedud`: *"Herkesin gönlü benim sözümle açılıyor; bana benden gayrı kimse gerekmez..."* |

---

### 1.4 Merkezi `story/main.json` Durum, Eşya, Görev ve Aktör Şeması

> [!IMPORTANT]
> Luminati `StoryCondition.js` ayrılmış kelimeleri (`hour`, `day`, `gold`, `chapter`, `level`, `weather`, `visits`, `party`, `and`, `or`, `not`, `true`, `false`, `ending`, `self`, `random`, `player`, `time`, `none`) bayrak veya değişken adı olarak kullanılmaz. Bu nedenle dünyevî para birimi `akce` eşyasıyla modellenmiştir.

```json
{
  "format": "luminati-story",
  "version": 1,
  "vars": {
    "yokluk_sabir_sn": 0,
    "fark_ayna_vurus": 0,
    "bimarhane_ayna_sayaci": 0
  },
  "items": {
    "akce": { "name": "Gümüş Akçe", "text": "Günlük ihtiyaç ve harçlık için birkaç gümüş akçe." },
    "kahve_paketi": { "name": "Kavrulmuş Kahve", "text": "Çarşı attarından alınan taze çekilmiş Yemen kahvesi." },
    "pirinc_ve_yag": { "name": "Pirinç, Yağ ve Çömlek", "text": "Eski mezarlıktaki kulübe için çarşıdan alınan sade erzak ve mutfak kabı.", "key": true },
    "sami_mektubu": { "name": "Sâmi'nin Mektubu", "text": "Mühürü kırılmış, sitemle alay arası kokan kâğıt." },
    "su_masrapasi": { "name": "Bakır Maşrapa", "text": "İçinde duru kaynak suyu bulunan, kalayı hafif silinmiş maşrapa." },
    "helva_azik": { "name": "Pide ve Helva Azığı", "text": "Kendi öğününden ayırdığın sade yol azığı." }
  },
  "quests": {
    "belde-esigi": {
      "title": "Kilitli Kapı ve Şüphe",
      "text": "Gündelik işlerin ortasında kalbindeki darlığı bastırmak giderek zorlaşıyor.",
      "stages": [
        { "id": "belde", "text": "Medrese işlerini tamamla ve kadim dostun Sâmi ile buluş." },
        { "id": "subasi", "text": "Sâmi ile Subaşı bağlarındaki pınar başına git." },
        { "id": "mezarlik", "text": "Yol üzerindeki eski mezarlığın kapısı bugün aralık duruyor." },
        { "id": "dergah", "text": "Kırık aynalı yaşlının işaret ettiği yukarıdaki dergâha yönel." }
      ]
    },
    "yokluk-tepesi": {
      "title": "Yokluk Tepesi",
      "text": "Ney sesinin ardından kendini hiç görmediğin geniş bir ovada buldun.",
      "stages": [
        { "id": "kilavuz", "text": "Gümüş dere kenarındaki kulübede bekleyen kılavuza ulaş." },
        { "id": "kosk", "text": "Ziyafet köşkünde kılavuzunun sözüne riayet et." },
        { "id": "saray", "text": "Parlak sarayın ardındaki dar kuzey eşiğine ulaş." },
        { "id": "telafi", "text": "Uyandığında Aynalı Baba'nın kulübesi bomboş; çarşıdan birkaç kap ve erzak al." }
      ]
    },
    "fark-dagi": {
      "title": "Temaşa Bayramı",
      "text": "Belh meydanındaki büyük çadırdan geçip Fark Dağı'na çağrıldın.",
      "stages": [
        { "id": "cadir", "text": "Çadırdaki soruları içinden geldiği gibi cevapla." },
        { "id": "meydan", "text": "Fark Dağı zirvesinde sıranı bekle." },
        { "id": "teslimiyet", "text": "Önündeki peçeli pehlivana kılıcın işlemiyor." }
      ]
    },
    "bimarhane-aynalari": {
      "title": "Manisa Dârüşşifâsı",
      "text": "Taş avluda, kendi hâline benzeyen yüzlerle bir aradasın.",
      "stages": [
        { "id": "avlu", "text": "Avludaki üç sakinle konuş ve şadırvan başına dön." },
        { "id": "emanet", "text": "Kapı açıldığında Ayn-ı Ali'de ağlayan anneye ve Nefise'ye dön." }
      ]
    }
  },
  "actors": {
    "aynali": { "name": "Aynalı Baba", "preset": "elder", "portraitColor": "#7fb08a" },
    "sami": { "name": "Sâmi", "preset": "scholar", "portraitColor": "#b88a55" },
    "comez_yusuf": { "name": "Çömez Yusuf", "preset": "child", "portraitColor": "#8fa3b0" },
    "basmuderris": { "name": "Müderris", "preset": "elder", "portraitColor": "#9d8560" },
    "katip": { "name": "Kütüphane Kâtibi", "preset": "scholar", "portraitColor": "#6e6570" },
    "hamdun_usta": { "name": "Hamdun Usta", "preset": "farmer", "portraitColor": "#b67e49" },
    "yasli_meczup": { "name": "Yaşlı Meczup", "preset": "elder", "portraitColor": "#8a8072" },
    "bilge_kilavuz": { "name": "Bilge Kılavuz", "preset": "traveler", "portraitColor": "#c9b385" },
    "saki_genc": { "name": "Sâkî", "preset": "bard", "portraitColor": "#c49c6e" },
    "suret_perisi": { "name": "Suret Perisi", "preset": "dancer", "portraitColor": "#d193b2" },
    "dunya_cadisi": { "name": "Kambur Kocakarı", "preset": "elder", "portraitColor": "#6b5f5c" },
    "zerdust": { "name": "Zerdüşt", "preset": "elder", "portraitColor": "#d8be6e" },
    "vezir_salah": { "name": "Salâh", "preset": "elder", "portraitColor": "#a8a498" },
    "muhabbet": { "name": "Muhabbet", "preset": "swordsman", "portraitColor": "#d89c4e" },
    "ask_suvarisi": { "name": "Aşk", "preset": "swordsman", "portraitColor": "#53b888" },
    "ihtiyar_anne": { "name": "İhtiyar Anne", "preset": "villager", "portraitColor": "#9a8880" },
    "serasker_deli": { "name": "Serasker Cırlak", "preset": "guard", "portraitColor": "#94785a" },
    "hakiki_hafiz": { "name": "Hafız", "preset": "cleric", "portraitColor": "#89a399" },
    "taklitci_arabaci": { "name": "Arabacı", "preset": "merchant", "portraitColor": "#a87956" },
    "bag_sahibi": { "name": "Bağ Sahibi", "preset": "villager", "portraitColor": "#8d6d53" }
  },
  "events": []
}
```

#### Kullanılan Niteliksel Bayrak Sözlüğü (Özet)
| Küme | Bayraklar | Anlamı |
| :--- | :--- | :--- |
| **Fıtrî Yatkınlık** | `temayul_alim`, `temayul_basir`, `temayul_adl`, `temayul_rezzak`, `temayul_musavvir`, `temayul_vedud` | Oyuncunun dünyayı okuduğu pencere; oyun boyunca **silinmez**. |
| **Nefis Perdeleri** | `hicab_alim`, `hicab_basir`, `hicab_adl`, `hicab_musavvir`, `hicab_kaviyy`, `hicab_halim`, `hicab_ucb` | Aktif benlik yanılgıları; iç fısıltıları ve sert/kibirli seçenekleri tetikler. |
| **Kırılma ve Hâl** | `imtihan_alim`, `imtihan_basir`, `imtihan_adl`, `kabz_aktif`, `sekr_aktif`, `iradi_teslimiyet` | Perdenin duvara çarpıp çatladığı ya da hâl geçişinin yaşandığı anlar. |
| **Muvazene İdraki** | `idrak_settar`, `idrak_afuvv`, `idrak_halim`, `idrak_gani`, `idrak_sabur`, `idrak_vedud`, `idrak_tevvab`, `idrak_rahim`, `idrak_hakim`, `idrak_vehhab` | Tamamlayıcı faziletin *puan olmadan* yerleşmesi. |
| **Dünyadaki İz (*Âsâr*)** | `asar_mum_ortuldu`, `asar_mum_ifsa`, `asar_hucre_muhurlu`, `asar_cirak_magdur`, `asar_kadeh_reddedildi`, `asar_saray_coktu`, `asar_yokluk_safagi`, `asar_sir_sozu_verildi`, `asar_sir_bozuldu`, `asar_arabaci_ortuldu`, `asar_arabaci_ifsa`, `asar_nefise_emanet` | Haritada `when`/`unless` ile kalıcı değişim üreten eylem izleri. |

---

## BÖLÜM II — BÖLÜM 0 (PROLOG): "ŞÜPHE SARMALI, PERDELER VE AYNALI EŞİK"

```mermaid
flowchart LR
    S0["0.0 Fıtrat Eşiği (3 Hatıra)"] --> S1["0.1 Anadolu Beldesi (Medrese, Hamdun Usta, Kilitli Mezarlık)"]
    S1 --> S2["0.2 Subaşı Mesiresi ('Hiç!' Sarsıntısı & İki Meczup)"]
    S2 --> S3["0.3 Kavuklu Eski Mezarlık (Aynalı Baba & İlk Ney)"]
    S3 --> S4["1. Kapı: Anadolu Dergâhı ('Destur var mıdır Şeyhim?')"]
```

---

### Sahne 0.1 — Anadolu Beldesi: Medrese Avlusu, Lonca Çarşısı ve Kilitli Mezarlık Duvarı
* **Harita:** `belde-medrese-carsi` · **Boyut:** `48×38` · **Mevsim / Saat:** Geç Yaz, `08:30` (`clock: true`, `weather: clear`)
* **4 Boyutlu Görev Kartı:**
  * **Temel Kurgu & Ritim:** *Ayrılış (Alışılmış Düzenin Çatlaması)* | *Şehir Vakası + Gözlem Bulmacası*.
  * **1. Şâkile ve Perde (Arka Plan Mantığı):** Sınanan yatkınlıklar `temayul_basir`, `temayul_adl`, `temayul_alim`; tetiklenen perdeler `hicab_basir` (ifşa), `hicab_adl` (merhametsiz tutanak), `hicab_alim` (şüphe sarmalı), `hicab_halim` (korkak sükût) ve `hicab_ucb` (iyilikle övünme). Uyanabilecek idrakler: `idrak_settar`, `idrak_vehhab`.
  * **2. Misâl ve Hâl Aynası:** Sabah ışığı berraktır; kandil vakasında keskin bir fısıltı (`bark`) yükselir. Kütüphane ve münazara halkasında doygunluk hafif soğuyup `Sabâ` ney zemini süzülür (göz yormayan kısa vurgu).
  * **3. Fiiller Boyutu:** (a) Çömez Yusuf'un iki balmumu kandil vakası + Kâtibin suçu kapıcı çırağına yüklemesi (çift yönlü sükût); (b) Vakıf kutusu sonrası gizli *ucb* yoklaması; (c) Münazara halkasında şüphe sarmalı ve Sâmi ile buluşma; (d) Lonca Çarşısı'nda **Marangoz Hamdun Usta** ziyareti (opsiyonel ama güçlü kontrast!).
  * **4. Şehâdet Boyutu:** Sıfır bildirim! Eğer ifşa edilirse çömezin hücre kapısı mühürlenir (`when: asar_hucre_muhurlu`), avluda soğuk sessizlik doğar; eğer `2 akçe` sessizce kutuya konursa vakıf kutusunun yanındaki mumlar yanar, Yusuf'un hücresinde gece ışığı belirir ve ertesi ziyarette Yusuf yalnızca sessiz bir baş selamı verir.

#### ASCII Harita ve Koordinat Krokisi (`48×38`, Kuzey = `-Z`, çatıların yolu kapatmaması için büyük yapılar yolların kuzeyindedir)
```text
    x=0         12          24          36        47
z=0  +----------------------------------------------+
     | [KÜTÜPHANE]   [MÜDERRİS]    [HÜCRELER]       |  y=3 (taş revak, kuzey cephe)
     |   (8,4)        (18,4)       Yusuf:(27,5)     |
z=8  |  ======== taş kemerli medrese avlusu ======  |  y=2
     |   Vakıf(10,8)  [ŞADIRVAN]   Münazara(26,11)  |
     |                (16,11)      Sâmi:(28,12)     |
z=15 |  ---- medrese kapısı (16,15) ----+-----------+  y=2
     |                                  | [HAMDUN   |
     |   (parke taş ana sokak)          |  MARANGOZ]|  (36,16) üç oğlu & tezgâhlar
z=22 |                                  +-----------+
     |  +-- tunç parmaklıklı duvar (10m arayla) --+ |
     |  |  [KİLİTLİ MEZARLIK — Sâlik dıştan bakar] | |  (kapı x=16, z=24 kilitli!)
     |  |  (sülüs taşlar, kavuklar, baldıranlar)  | |
z=34 |  +-----------------------------------------+ |  güney çıkışı: Subaşı yolu (46,21)
z=37 +----------------------------------------------+
```

#### Aktör, Prop ve Canlı `when` / `unless` Tablosu
| ID | Tür / Preset | Konum `(x, z)` | `when` / `unless` | Sahne İşlevi & Beden Dili Notu |
| :--- | :--- | :--- | :--- | :--- |
| `vakif_kutusu` | `crate` / özel `SelcukluKit` ahşap sandık | `(10.2, 8.2)` | her zaman | İki balmumu kandil bedeli olan `2 akçe` sessizce buraya bırakılır. |
| `kandil_cift` | `light` / prop | `(27.0, 5.2)` | `when: asar_mum_ortuldu` | İhsan seçilirse Yusuf'un soğuk hücresinde sıcak ışık yanar. |
| `hucre_muhurlu` | `door` / mühürlü tahta kapı | `(27.0, 5.0)` | `when: asar_hucre_muhurlu` | İfşa / tutanak hâlinde kalıcı olarak mühürlü kalır. |
| `comez_yusuf` | `npc` (`child`) | `(11.8, 9.6)` | `unless: asar_hucre_muhurlu` | *Mikro-animasyon (küratörlü atlas):* sol yenini göğsüne bastırma, morarmış parmaklar, omuz çökmesi. |
| `katip` | `npc` (`scholar`) | `(13.0, 7.2)` | her zaman | Kütüphane önündeki sert bakışlı kâtip; eksik mumu arar. |
| `basmuderris` | `npc` (`elder`) | `(18.5, 6.2)` | her zaman | Münazara sonunda kutudaki iki akçeyi sorarak gizli *ucb* yoklaması yapar. |
| `sami` | `npc` (`scholar`) | `(28.0, 12.2)` | her zaman | Kadim dost; `travel subasi-mesiresi` tetikleyicisi. |
| `hamdun_usta` | `npc` (`farmer`) | `(36.0, 17.5)` | her zaman | Tezgâh başında durmadan tahta zımparalar; üç oğlu (`kalfa_1`, `kalfa_2`, `cirak_3`) çevrede. |
| `mezarlik_dis_kapi` | `dergah_door` | `(16.0, 24.0)` | her zaman | Bu sahnede **kilitlidir**; her geçişte 1 dakika durulup parmaklıktan bakılır. |

#### Kamera, `PostFX` ve `MakamAudio` Rejisi
* **Giriş:** `shot on 16 11 yaw 0 pitch 24 dist 22 fov 30 1.4` → revak gölgeleri ve şadırvanın parlak sabah suyu.
* **Vaka 1 (Kandil):** Sâlik `comez_yusuf`'a yaklaşınca kamera hafif daralır (`dist 11`, `fov 26`). *PostFX:* nötr, hafif soğuk vurgu. *Ses:* avlu kuşları ve şadırvan suyu hafifçe kısılır; kâtip konuştuğunda taş yankısı belirginleşir.
* **Vaka 2 (Münazara / Şüphe):** `PostFX` doygunluğu 0.92'ye iner, `vignette` 0.35 (uzun oynanışta göz yormaz). Arka planda kısık `ney_saba` (planlanan `MakamAudio` katmanı) tek bir uzun ses bırakır.

#### Motora Hazır `.story` Betiği (Sahne 0.1)
```story
== belde-giris
if temayul_rezzak or temayul_musavvir
  teleport player 36 19 up
  toast Lonca Çarşısı · Hamdun Usta'nın işliği sabah talaşı kokuyor.
else
  quest belde-esigi start Kilitli Kapı ve Şüphe
  quest belde-esigi stage belde
  give akce 2
  fade in 1.0
  : Beldenin sabahı, kütüphanenin taş revakları arasında serin ve sessiz açıldı.

== vaka-kandil
cutscene
face comez_yusuf player
pose comez_yusuf cower
shot on comez_yusuf yaw -12 pitch 16 dist 9.5 fov 26 lift 0.45 0.9
: Çömez Yusuf, kütüphane vakfına ait iki balmumu kandili hızla sol yenine saklıyor.
if temayul_basir
  : Parmak uçları soğuktan morarmış. Geceleri mumsuz hücrede titreyerek ezber yaptığı belli.
if temayul_basir and hicab_basir
  bark player Kimse görmeden sakladığını sanıyor... Gözümden kaçmaz.
if temayul_adl and hicab_adl
  bark player Vakıf malıdır bu. Bir kez göz yumulursa nizam kalmaz.
wait 0.6
walk katip 12.2 8.4
face katip comez_yusuf
Kütüphane Kâtibi: Hey, çömez! Şamdanın dibinden iki mum eksilmiş. Kapıcı çırağına verip attırayım mı yoksa sen mi bilirsin yerini?
choice Kâtibin sorusuna nasıl karşılık verirsin?
  > [if temayul_basir] Cübbesinin sol yenine bakın; iki mum orada duruyor.
    set asar_mum_ifsa
    set asar_hucre_muhurlu
    set imtihan_basir
    set kabz_aktif
    Kütüphane Kâtibi: Gözün keskinmiş efendi. Yusuf! Eşyanı topla, hücren bu akşam mühürleniyor.
    pose comez_yusuf bow
    : Yusuf başını kaldırmadı. Avludaki diğer talebeler sustu.
    walk comez_yusuf 27 5.5
  > [if temayul_adl] Vakıf defterinde bir dirhem dahi eksik kalmamalı. Kural neyse uygulansın.
    set asar_hucre_muhurlu
    set imtihan_adl
    set kabz_aktif
    Kütüphane Kâtibi: Haklısın. Müderris efendiye tutanak çıkarayım; nizam böyle ayakta durur.
    : Akşamüstü Yusuf'un hücre kapısına balmumu mühür vuruldu.
  > [if item:akce >= 2] İki mumu ben ödünç almıştım; bedeli şu kutudadır, çırağı tutmayın.
    take akce 2
    set asar_mum_ortuldu
    set idrak_settar
    set idrak_vehhab
    clear hicab_basir
    Kütüphane Kâtibi: Öyleyse ne diye haber vermedin? Bir daha izinsiz almayın.
    face comez_yusuf player
    : Yusuf'un omuzları hafifçe gevşedi. Tek kelime etmeden selâm verip kütüphaneye döndü.
    : Elindeki son iki gümüş akçe vakıf sandığına düştü.
  > [if not asar_mum_ortuldu] (Hiçbir şey söylemeden başını öne eğ ve sessiz kal.)
    set asar_cirak_magdur
    set hicab_halim
    set kabz_aktif
    : Sessiz kaldın. Kâtip söylenerek kapıcı çırağının yanına yürüdü.
    Kütüphane Kâtibi: Demek kimse görmemiş. O hâlde çırağın yevmiyesinden kesilir.
shot reset 0.9

== basmuderris-ucb-yoklamasi
if not asar_mum_ortuldu
  stop
Müderris: Bugün vakıf kutusunda iki fazla akçe çıktı. Kütüphanedeki eksiği bir hayırsever kapatmış olmalı; ne dersin?
choice Müderrise ne söylersin?
  > Bilmem efendim, kim koyduysa Allah kabul etsin.
    Müderris: Öyle olsun bakalım. Gizli kalan iyilik daha çabuk tutar.
  > Çömez Yusuf üşüyordu; eksik kalmasın diye ben bıraktım, çırağın suçu yok.
    set hicab_ucb
    Müderris: Güzel etmişsin... Lakin söylenince yükü ağırlaşır, bilmiş ol.
    : Avlunun güneşi aynıydı; yine de içinden hafif bir soğukluk geçti.

== hamdun-usta-sohbet
face hamdun_usta player
Hamdun Usta: Kusura bakma evlât, boş durup çene çalamam. Üç oğlum da yanımda çalışır; ben tembellik edersem onlara kötü örnek olurum.
: Usta bir yandan tahtayı zımparalıyor, bir yandan tezgâhtaki üç gence bakıp gülümsüyor.
Hamdun Usta: En büyüğü oymayı kendi öğrendi, gündeliğini veririm. Küçüğü aceleden elini kesiyor diye yevmiyesini artırmadım; emeğinin kıymetini bilsinler.
Hamdun Usta: Sorarsan zengin miyim diye...
: Oğullarına dönüp seslenir: "Kollarınızı kaldırın!"
Hamdun Usta: Bu sekiz kol en büyük zenginlik değil mi?
: Medresedeki hararetli münazaralardan sonra bu dükkanın talaş kokusu ve sakin neşesi tuhaf bir ferahlık verdi.

== munazara-ve-sami
cutscene
face sami player
shot on sami yaw 10 pitch 14 dist 8.8 fov 26 lift 0.5 1.1
Sâmi: Yine herkesi delillerinle susturmuşsun. Lakin yüzün kül gibi.
: Kitap yığınının altında kalbin tuhaf bir karmaşa içinde. Kalbinle inkâr ettiğini aklınla, aklınla inkâr ettiğini kalbinle kabul ediyorsun.
: İnkâr başka şey, şüphe başka şey. Şüphe denen canavar, kurduğun her fikri bir dokunuşta yerle bir ediyor.
Sâmi: Gel, şu kuru kelâm halkalarından, remil ve nücûm tartışmalarından uzaklaşalım. Üç günlüğüne Subaşı bağlarına gidelim; su sesi zihnini açar.
choice Sâmi'nin teklifine ne dersin?
  > Haklısın. Bu kentin gürültüsünden kaçmaya ihtiyacım var.
    set subasi_hazir
  > Bağda da aynı sorular peşimi bırakmayacak ama gelirim.
    set subasi_hazir
quest belde-esigi stage subasi
fade out 1.1
travel subasi-mesiresi guney_yolu

== mezarlik-duvar-bakis
: Sağlam örülmüş duvar, onar metre arayla tunç parmaklıklı pencereler ve sonradan takılmış kilitli tahta kapı.
: İçeride adam boyu otlar, ölü kokusu yayan baldıranlar ve eski hattatların sülüs yazılı kavuklu taşları var.
: Her gün önünden geçip yalnızca bir dakika durabiliyorsun. Bugün de kapı kilitli.
```

> [!TIP]
> **Derviş Risalesi — Haşiye (İsteğe Bağlı):** *Kuru akıl (*akl-ı cüz'î*) tek başına kaldığında hem imana hem inkâra kanıt üretir; buna klasik düşüncede "şüphe çıkmazı" (*hayret-i zılmanî*) denir. Çömez vakasında `es-Settâr` perdesinin kalkışı, ilâhî affın beşerî nizamdan önce gelmesindendir.*

---

### Sahne 0.2 — Subaşı Mesiresi: "Hiç!" Sarsıntısı ve Su Başındaki İki Meczup
* **Harita:** `subasi-mesiresi` · **Boyut:** `44×36` · **Saat:** Önce İkindi `16:00` → Sabah `09:30` (`weather: clear`)
* **4 Boyutlu Görev Kartı:**
  * **Temel Kurgu & Ritim:** *Ayrılış (Derin Kırılma)* | *Sözsüz Gözlem → Diyalog Şoku*.
  * **1. Şâkile ve Perde:** Sınanan `temayul_alim` & `temayul_basir` (*"Her şeyi ışık oyunu ve titreşime indirgeme"*) + `hicab_alim` (*"Ben varım"* gururu).
  * **2. Misâl ve Hâl Aynası:** Akut `2.5` saniyelik **Kabz darbesi**: renkler `saturation → 0.22`, `vignette → 0.88`, kuş sesleri kesilir ve suyun yüzünde `effect memory` ile hazin bir silüet belirir: **"Hiç! Hiç! Hiç!"** *(2.5 saniye sonra ekran gözü yormaması için yumuşak biçimde normale döner.)*
  * **3. Fiiller Boyutu:** Kadeh teklifi ("İlacı unuttuk!") ve su arkı başındaki iki meczupla karşılaşma (*"Hiç ve hep aynıdır"*).
  * **4. Şehâdet Boyutu:** Kadehi reddetmek `idrak_sabur` tohumu eker; yaşlı meczubun *"Bu hayvan bizi zevkimizden alıkoydu"* sözü `hicab_alim` kibrinde ilk büyük çatlağı açar (`set imtihan_alim`). Dönüşte Sâlik'in aklından tek soru çıkmaz: **"Acaba ben var mıyım?"**

#### ASCII Harita Krokisi (`44×36`)
```text
    x=0         12          24          36      43
z=0  +--------------------------------------------+
     |  (gül bahçeleri, asırlık çınarlar)          |  y=3
     |     [PINARLAR] ~~~> (doğal havuz) ~~~>     |  x=16..26, z=7..14
     |                     "Hiç!" noktası (21,15) |
     |    [ARK]                   [İKİ MECZUP]    |  Yaşlı:(31,17), Genç:(33,17)
z=20 |  [DOST MECLİSİ]                            |  Sâmi:(14,21), Sofralar:(12,22)
     |  (meze, kadeh, bağ sazı)                   |
z=30 |       <- guney_yolu (22,34)                |  Eski Mezarlığa dönüş
z=35 +--------------------------------------------+
```

#### Aktör & Prop Tablosu
| ID | Tür / Preset | Konum `(x, z)` | Sahne İşlevi |
| :--- | :--- | :--- | :--- |
| `pinar_havuzu` | Su + `mist` emitter | `(21.0, 11.0)` | Kaynaklardan gelip doğal havuzda birleşen, sonra kollara ayrılan berrak su; "Hiç!" silüeti burada görünür. |
| `sami` | `npc` (`scholar`) | `(14.0, 21.0)` | *"Yine neyin var?"* ve *"İlacı unuttuk!"* repliğini taşır. |
| `yasli_meczup` | `npc` (`elder`, yamalı cübbe) | `(31.0, 17.5)` | Elli yaşlarında, umursamaz bakışlı meczup; selâmı dahi duymaz. |
| `genc_meczup` | `npc` (`traveler`, pejmürde) | `(33.0, 17.8)` | Sessizce yaşlı meczubu dinler; sonunda onunla yürüyüp gider. |

#### Motora Hazır `.story` Betiği (Sahne 0.2)
```story
== subasi-hic-ani
cutscene
walk player 21 15
face player up
shot on 21 11 yaw 0 pitch 18 dist 14 fov 28 1.6
: Sayısız kaynaklardan çıkıp doğal bir havuzda birleşen sular, güllerin arasından şarkı gibi akıyordu.
: Birden içine soğuk bir soru düştü: Sürerlik olmadıktan sonra bütün bu güzellik neye yarar?
flash white 0.35
slowmo 0.5 0.6
effect memory 21 11 1.4
: Çimenlerin yeşili yalnızca bir ışık oyunu... Kuşların cıvıltısı kuru bir hava titreşimi...
: Her şey bir zorunluluğun esiri. Suyun yüzünde hazin bir tebessüm belirdi.
"Bilinmeyen Ses": Hiç! Hiç! Hiç!
slowmo 1.0 0.8
wait 0.9
walk sami 19.5 16.5
face sami player
Sâmi: Yine neyin var?
face player sami
- Hiç.
: Sadece o andaki hâlini söylemek istemiştin. Oysa ağzından çıkan bu kelime bütün kâinatı tarif ediyordu.
Sâmi: Gel hele, eğlencenin ortasında cenaze yüzü çekilmez. İlacı unuttuk!
: Sâmi, külah biçimindeki kadehi doldurup önüne uzattı.
choice Uzatılan kadehe karşı ne yaparsın?
  > Teşekkür ederim Sâmi, bugün başım zaten ağır. Su başına yürüyeceğim.
    set asar_kadeh_reddedildi
    set idrak_sabur
    Sâmi: Sen bilirsin dostum, bülbül sesi kafa dinlendirir.
  > Doldur bakalım; biraz olsun zihnim uyuşsun.
    set kabz_aktif
    fade out 0.5
    fade in 0.7
    : Kadeh beş defa dolup boşaldı. Bir anlık neşenin ardından daha derin bir boşluk çöktü.
shot reset 1.0

== subasi-iki-meczup
cutscene
walk player 29 18
face player yasli_meczup
: Su kenarında pejmürde giyimli iki adam oturuyor: iki serseri, iki dilenci, iki sarhoş, iki derviş...
: Sâmi'nin arkadan verdiği selâm bile havaya gitti; size zerre kadar bakmadılar.
shot on 32 17.5 yaw 14 pitch 15 dist 8.2 fov 26 lift 0.5 1.1
Yaşlı Meczup: Bu âlemde olan her şey benim sıfatımdır. Ben olmasaydım hiçbir şey olmazdı.
- Ben "hep"im ya da "hiç"im. Zaten "hiç" ve "hep" aynıdır; cahiller aynı şeyi iki farklı isimle anıyorlar.
choice Kendi kendine mırıldanırken istemeden söze karışırsın:
  > Çok tuhaf! "Var" ile "yok" eşit olur mu? Ben şimdi "var"ım, yarın "yok" olacağım.
    set imtihan_alim
    Yaşlı Meczup: Vay! Sen "var"sın ha! Acaba gerçekten "var" mısın?
    : Meczup kahkahayı patlattı. Susarak bekledin; o yalnızca genç yoldaşına dönüp ilâve etti:
    - Yalnızca ben "var"ım. Çünkü "hiç"im ve "yok"um. Varlığım mutlaktır; yokluk bağımlı olan içindir.
    : Sorduğun hiçbir soruya cevap vermedi. Sonunda sıkılıp ayağa kalktı:
    Yaşlı Meczup: Haydi gidelim. Bu hayvan bizi zevkimizden alıkoydu.
    walk yasli_meczup 40 16 nowait
    walk genc_meczup 41 16
    : Bunca ilmin ve kitabın ortasında pejmürde bir meczup sana "hayvan" demişti.
  > (Sessizce oturup konuşmalarını dinlemeye devam et.)
    set idrak_halim
    Yaşlı Meczup: (Genç olana) Yalnızca ben "var"ım, çünkü "hiç"im. Yokluk bağımlı olan içindir.
    : Kalkıp gittiler. Arkalarından baktığında zihnindeki eski kesinlikler artık yerinde değildi.
wait 0.8
: Dönüş yolunda dudaklarından elinde olmadan aynı soru döküldü: Acaba ben var mıyım?
quest belde-esigi stage mezarlik
fade out 1.2
travel eski-mezarlik dis_kapi
```

> [!TIP]
> **Derviş Risalesi — Haşiye:** *İnsanın kendi varlığını mutlak sanması, "vücûd-ı mevhûm" (vehmedilen varlık) perdesidir. Meczubun "Acaba var mısın?" şoku, kitaplarda okunmayan ilk yakıcı hayret (*hayret-i mahbûb*) tohumudur.*

---

### Sahne 0.3 & 0.4 — Kavuklu Eski Mezarlık, Aynalı Baba'nın Kulübesi ve Dergâh Eşiği
* **Harita:** `eski-mezarlik` · **Boyut:** `38×34` · **Saat:** İkindi Sonu `17:15` (`weather: clear`, `dust: true`)
* **4 Boyutlu Görev Kartı:**
  * **Temel Kurgu & Ritim:** *Sıradışı Rehberle Karşılaşma* | *Sakin Sohbet + Ney Nefesi*.
  * **1. Şâkile ve Perde:** Sınanan tüm başlangıç yatkınlıkları (`temayul_alim`, `temayul_basir`, `temayul_adl` — *Aynalı Baba vaaz vermez, tek bir nükteli ayna tutar!*).
  * **2. Misâl ve Hâl Aynası:** Sülüs yazılı on beş mezar taşı, asırlık serviler, yarı hasır yarı tahta kulübe; çömlek mangalda kuru ot/çalıyla pişen kahvenin kokusu ve **ilk solo Uşşak/Hüseyni ney** nefesiyle akut `Kabz` yerini ilk kez **`Bast`** ferahlığına bırakır (`PostFX` sıcak altın ton, `saturation → 1.0`).
  * **3. Fiiller Boyutu:** Kırık aynalı kıyafeti yargılama veya soru sorma, el öpme isteği, **meşrebe göre değişen tek cümlelik ayna sorusu**, sade kahve ve ney dinletisi.
  * **4. Şehâdet Boyutu:** Aynalı Baba Sâlik'i yukarıdaki **Anadolu Dergâhı**'na uğurlar (*1. Kapı: Şeriat — `dergah-ici`* demo başlangıcına doğal köprü!).

#### ASCII Harita Krokisi (`38×34`)
```text
    x=0         12          24        37
z=0  +----------------------------------+
     |  (sık asırlık ağaçlar / serviler)|  (çitlembik ağacı: x=19, z=9)
     |       +--- dairevî açıklık ---+  |
     |       |  [KULÜBE] (19,10)     |  |  yarısı hasır, yarısı tahta
     |       |  [MANGAL] Aynalı:     |  |  çömlek mangal (19,12.5)
     |       |  (19,12)  hasır sergi |  |  15 sülüs yazılı kavuklu kabir
     |       +-----------------------+  |  çevrede (13..25, 14..20)
z=22 |   (adam boyu otlar, baldıranlar) |
     |    ==== [AÇIK TAHTA KAPI] ====   |  dis_kapi (19,31) -> ilk kez açık!
z=33 +----------------------------------+
```

#### Aktör & Prop Tablosu (`AYNALI_SPEC`)
| ID | Tür / Detay | Konum `(x, z)` | Görsel ve Davranış Notu |
| :--- | :--- | :--- | :--- |
| `aynali` | `npc` (`elder`, yeşil takkede kırk-elli ayna parçası, yamalı renkli cübbe, ayna & teneke parçaları) | `(19.0, 12.2)` | Kıyafetiyle tam tezat oluşturan ağırbaşlılık, yumuşak ses ve hazin donukluk. |
| `kulube` | Özel `SelcukluKit` / hasır-tahta kulübe | `(19.0, 10.2)` | Bir çitlembik ağacına dayalı; kapısı doğuya bakar. |
| `comlek_mangal` | `hearth` (küçük) + `embers` + `smoke` | `(19.0, 13.0)` | Üzerinde bakır cezve, yanında iki fincan, ibrik ve tütün tabakası. |
| `sulus_kabirler` | `SelcukluKit` kavuklu / külahlı mezar taşları (15 adet) | dairevî `(13..25, 14..20)` | Sülüs hatlı eski taşlar; ilerideki Misâl geçişlerinde `meditate` noktası. |

#### Motora Hazır `.story` Betiği (Sahne 0.3 & 0.4)
```story
== mezarlik-tanisma
cutscene
fade in 1.1
walk player 19 16.5
: Her gün kilitli gördüğün tahta kapı bugün açıktı. İçeride yüzlerce yıllık ağaçlar ve sülüs yazılı taşlar uyuyordu.
: Ağaca dayalı, yarısı hasır yarısı tahta kulübenin kapısını tam açacakken içinden eski püskü giyimli biri çıktı.
shot on aynali yaw -10 pitch 13 dist 7.8 fov 26 lift 0.55 1.3
: Başında kırk elli ayna parçası yapıştırılmış yeşil bir takke, yamalı cübbesinde teneke ve ayna kırıkları vardı.
: Gülmemek zordu; fakat bakışındaki yumuşaklık ve hazin donukluk seni yerine mıhladı.
Aynalı Baba: Hoş geldiniz nurum! Buyurun!
: Bir hasır serip çömlek mangalda kuru ot ve çöplerle kahve pişirmeye koyuldu.
walk player 20.1 13.1
face player aynali
pose player kneel_sit
face aynali player
pose aynali sit_alert
Aynalı Baba: Nasılsınız, iyi misiniz?
- Elhamdülillah.
Aynalı Baba: İsmin ne olsun nurum?
: Kendi adını söyledin. Aynalı Baba hafifçe gülümsedi.
Aynalı Baba: Güzel isim. Lakin insan hep aciz, hep muhtaç; hayatını rica ile sürdürür. Adı ne olursa olsun, hepimiz ricacıyız.
choice Aynalı Baba'ya ne sorarsın?
  > Bu olgun hâlinizle niçin böyle garip bir kıyafet giyersiniz?
    Aynalı Baba: Herkes süse meraklıdır, ben de bundan hoşlanıyorum.
    : Bu cevap yarım akla yatkın geldi; ikna olmadığını yüzünden okudu.
    Aynalı Baba: İnsanın ağır sırmalı yakalık takıp koca burma destar sarmasını akla uygun görürsünüz de külahımdaki kırık aynaları niye görmezsiniz? İkisi de delilikse benimki hem daha parlak.
  > Sizin adınız nedir?
    Aynalı Baba: Bir sürü ismim vardır. Üzerimdeki aynalardan dolayı burada "Aynalı Baba" derler. Sen istersen "Âdem Baba" de.
: Bir an durup elini öpmeye davrandın; içinden gelen saygıyı tutamadın.
pose player bow
Aynalı Baba: El öpmek mi? Niçin?
: Büyük bir şaşkınlıkla elini geri çekti.
if temayul_alim
  Aynalı Baba: Kim bilir kaç merkep yükü kitap okudun nurum... Harfleri yan yana dizmekle hikmet bilinebilir mi?
elif temayul_basir
  Aynalı Baba: Gözün keskin maşallah, her yaprağın titreyişini seçersin... Peki gören gözün kendisini kim görür?
elif temayul_adl
  Aynalı Baba: Elinde küçücük bir terazi, bütün cihanı tartarsın... Ya kendi kefen tartıya konduğunda ne yaparsın?
else
  Aynalı Baba: Şu kırık aynalara niye öyle bakarsın nurum? Bana bakan benden ziyade kendini görür.
wait 0.9
: Yılların yorgunluğu bir anda omuzlarına çöktü; ağzını açmaya gücün yetmedi.
Aynalı Baba: Bu yorucu faraziyeleri bırakalım da birer kahve daha içelim, olmaz mı?
sfx tesbihPlace
wait 0.8
music ney_autumn
: Aynalı Baba kulübeden bir ney çıkardı. Hafif, davudî bir sesle gazel okuyup üflemeye başladı:
: "Bu fenâ mülküne ibretle nazar kıl, ey can... Hani Sultan Süleyman, hani İskender Han?"
: "Ne güle, bülbüle bâkî a gözüm bağ-ı cihan / Kime yâr oldu muradınca felek-i devr-i zaman."
clear kabz_aktif
: Göğsünün üzerinde yıllardır taşıdığın ağır taşın hafifçe yerinden oynadığını hissettin.
Aynalı Baba: Şimdi git, yukarıdaki dergâhın eşiğine var nurum. Kırık aynanın tozunu söz değil, elin teri siler.
quest belde-esigi stage dergah
quest belde-esigi done
pose player niyaz
wait 0.7
fade out 1.4
: ... Ve Sâlik cübbesini çıkarıp hırkasını giyer. 1. Kapı (Şeriat) — Anadolu Dergâhı eşiği açılır.
```

> [!TIP]
> **Derviş Risalesi — Haşiye:** *Aynalı Baba'nın aynaları, *Melâmet* ve *Meczûb-ı Ârif* geleneğinin somut işaretidir: "İnsan insanın aynasıdır" (*el-mü'min mir'âtü'l-mü'min*). Mürşidin el öptürmemesi ve harflerden hikmet çıkmayacağını tek soruda hissettirmesi, *kâl* (söz) ilminden *hâl* ilmine geçişin kapısıdır.*

---

## BÖLÜM III — *A'MÂK-I HAYÂL* ESİNLİ 3 BÜYÜK MİSÂL VE KIRILMA SAHNESİ

---

### SAHNE A — YOKLUK TEPESİ VE ARZU SARAYI
* **Konum:** Perde II — 2. Kapı: Tarikat *(Makam 14: Mücâhede ve İstiğnâ)* · **Kaynak:** *Yokluk Tepesi* (s. 13–20)
* **Harita:** `hayal-yokluk-tepesi` · **Boyut:** `44×40` · **Mevsim / Saat:** Sabit Altın Şafak (`clock: false`, `timeOfDay: 07:30`)
* **4 Boyutlu Görev Kartı:**
  * **Temel Kurgu & Ritim:** *Yolculuk ve Dönüş* + *Trajedi Eşiği (Sapma Riski)*.
  * **1. Şâkile ve Perde:** Sınanan `temayul_musavvir` (güzellik/suret hayranlığı), `temayul_gani` (istiğna), `temayul_sabur` (açlığa ve arzuya sabır). Aktif risk: `hicab_musavvir`. Kurtarıcı denge: `idrak_tevvab`, `idrak_gani`, `idrak_sabur`.
  * **2. Misâl ve Hâl Aynası:** Sâlik'in Misâl sembolü (**Baykuş / Terazi / Divit**) sarayın kapısında huzursuzca kıpırdanır. Sapma hâlinde **canlı dönüşüm** (`when: asar_saray_coktu`): zümrüt çimenler dikene, bülbüller baykuşa, altın kumlar siyah sivri çakıllara, görkemli saray çöplüğe, Suret Perisi ise **kambur Dünya Cadısı**na dönüşür.
  * **3. Fiiller Boyutu:** (a) Gümüş dere kulübesinde **Bilge Kılavuz** ile buluşma; (b) Ziyafet Köşkü'nde 25 saniyelik gerçek zamanlı sofra sabrı + **Üç Billur Kâse** (*Su / Şerbet / Bade*); (c) **Arzu Sarayı**'nda gösterişsiz kuzey kapısına yürümek (*Sebat*) YA DA erguvanî tüllü üst odaya çıkmak (*Sapma*).
  * **4. Şehâdet Boyutu (Sebat vs. Sapma Dengesi — GDD §7.1.4):**
    * *Sebat (`asar_yokluk_safagi`):* Saray duman gibi silinir; **yalnızca sebat eden oyuncunun görebildiği sözsüz *Yokluk Tepesi Şafağı*** (*Keşf* sekansı) açılır (`clear hicab_musavvir`, `set idrak_gani`, `set idrak_sabur`).
    * *Sapma (`asar_saray_coktu`):* Çöküş ve uçurumdan düşüşün ardından mezarlıkta **Kabz** ile uyanış; Aynalı Baba maşrapayla su ve sade kahve verir, **sır saklama sözü (`set asar_sir_sozu_verildi`)** alır. Ertesi sabah oyuncu, **kendi `akce`sinden harcayarak** çarşıdan çömlek, tabak, pirinç, yağ ve kahve alıp kulübeye götürerek gerçek bir telafi hizmeti yapar (`set idrak_tevvab`).

#### ASCII Harita Krokisi (`44×40`, Güneyden Kuzeye Tırmanış)
```text
    x=0          14           28         43
z=0  +-------------------------------------+
     |       ▲▲ YOKLUK TEPESİ ŞAFAĞI ▲▲    |  (22,4) — yalnızca Sebat dalında açılır
     |            [DAR KUZEY EŞİĞİ]        |  (22,9) — gösterişsiz taş kapı
     |     +====== [ARZU SARAYI] ======+   |  (22,14) üst kat: Suret Perisi
     |     |  (altın / çökünce çöplük) |   |  when: asar_saray_coktu -> harabe!
     |     +---------------------------+   |
     |           (altın kumlu yol)         |  (çökünce siyah sivri çakıl)
z=20 |         [ZİYAFET KÖŞKÜ] (22,22)     |  sofra + çıkışta Sâkî (3 kâse)
     |            [GÜMÜŞ DERE] ~~~         |
     |   [KILAVUZ KULÜBESİ] (14,29)        |  Bilge Kılavuz (14,31)
z=34 |        (sazlık ova, vahşi gölgeler) |  başlangıç (22,36)
z=39 +-------------------------------------+
```

#### Aktör, Prop ve Canlı Dönüşüm Tablosu
| ID | Tür | `when` / `unless` | Sebat / Sapma Davranışı |
| :--- | :--- | :--- | :--- |
| `bilge_kilavuz` | `npc` (`traveler`) | `unless: asar_saray_coktu` | Genç, sakin, sade; el öptürmez (*"Ben bir hiçim."*). |
| `ziyafet_sofrasi` | `table` + altın tabaklar | her zaman | 25 sn gerçek zamanlı bekleyiş; oyuncu E'ye basarsa kılavuz sessizce geri döner. |
| `saki_genc` | `npc` (`bard`) | her zaman | Çıkışta altın tepsi üstünde **Su / Şerbet / Bade** üç billur kâse sunar. |
| `saray_guzel` | `SelcukluKit` / `MisalKit` saray + `sparkle` + `petals` | `unless: asar_saray_coktu` | Mücevher çakıllı bahçe, serin rüzgâr, sazende faslı. |
| `saray_harabe` | `MisalKit` çöplük + diken + `crows` + siyah çakıl | `when: asar_saray_coktu` | Yıldırım ve zelzele anında canlı olarak yer değiştirir. |
| `suret_perisi` | `npc` (`dancer`, erguvanî tül) | `unless: asar_saray_coktu` | Üst odada *"Gel!.. Gel!"* çağrısı (edep sınırlarında, soyut suret büyüsü). |
| `dunya_cadisi` | `npc` (`elder`, kambur) | `when: asar_saray_coktu` | Baykuş kahkahası: *"Merak etme, yine eski hâlime döneceğim!"* |
| `misal_sembol` | `critter` / `MisalKit` Baykuş | `when: temayul_basir` | Saray kapısında kanat çırparak huzursuzlaşır (sözsüz uyarı). |

#### Kamera, `PostFX` ve `MakamAudio` Rejisi
* **Ziyafet Köşkü:** Sabit geniş kadraj, sıcak mum ışığı. Hiçbir metin yazmaz; 25 saniye boyunca sadece nefes, uzak dere sesi ve tabakların parıltısı.
* **Çöküş Anı (Sapma):** `shake 0.9` → `flash white 0.25` → `effect explosion` → `effect crows` → `set asar_saray_coktu` (canlı dönüşüm!). `PostFX` 2 sn boyunca koyu gri-kızıl.
* **Şafak Anı (Sebat):** `effect holy 22 4 1.6` + `fade out 0.9 white` → *Yokluk Tepesi Şafağı* (`Rast` ney açılışı, sözsüz 12 saniyelik seyir).

#### Motora Hazır `.story` Betiği (Sahne A)
```story
== yokluk-tepesi-giris
cutscene
quest yokluk-tepesi start Yokluk Tepesi
quest yokluk-tepesi stage kilavuz
fade in 1.2
: Sazlığı andıran uzun otlar arasında yırtıcı gölgeler dolaşıyor; yine de korkmuyorsun.
"Görünmez Arkadaş": Uzak diyardayız. Yokluk Tepesi'ne gidiyoruz.
walk player 14 32
shot on bilge_kilavuz yaw -8 pitch 14 dist 8.0 fov 26 lift 0.5 1.1
Bilge Kılavuz: Ne istiyorsun?
"Görünmez Arkadaş": Yokluk Tepesi'ni görmesi için getirdim. Kılavuzu olun.
Bilge Kılavuz: Oraya insanların yüz binde biri çıkabilir. Kalbinde arzu ve istek kalan yarı yolda durur. Oraya yalnızca canlı cenazeler çıkabilir. Sen kendinde böyle bir güç görüyor musun?
choice Kılavuza ne söylersin?
  > Dayanıksız ve sabırsızım, ama niyetim temiz.
    Bilge Kılavuz: Yazık; insanların çoğu böyledir. Hele bir deneyelim.
  > Kendimi tutabilirim sanıyorum; ne gerekirse yaparım.
    set hicab_kaviyy
    Bilge Kılavuz: "Sanıyorum" demek bile ağır yüktür. Hele bir yürüyelim.
: Kılavuzun adını sorduğunda sakin bir sesle karşılık verdi: "Kılavuz dersin yeter; benim nazarımda övgü de yergi de birdir."
quest yokluk-tepesi stage kosk
shot reset 1.0

== yokluk-kosk-kase
cutscene
: Altın tabakların kokusu açlığını uyandırdı. Kılavuz sessizce yanında oturdu.
Bilge Kılavuz: Bu yemeklerden yersen buradan geri dönmen gerekir.
wait 2.5
: Sanki bir melekmişsin gibi bir saat o sofranın başında aç oturdun. Çıkışta gılman yüzlü bir Sâkî altın tepsiyle önünü kesti.
Sâkî: Tırmanılacak yer uzak. Yemek yemediniz, bari bir yudum için.
choice Tepside üç billur kâse duruyor: su, şerbet ve bade.
  > Bade kâsesine uzan.
    sfx woodDrop
    : Kâseyi dudaklarına götürürken Kılavuz eline vurdu; kâse taşta paramparça oldu.
    Bilge Kılavuz: Yürü.
  > Şerbet kâsesine uzan.
    sfx woodDrop
    : Kılavuz tek kelime etmeden elini tutup şerbetten çekti.
    Bilge Kılavuz: Susuzluk geçer; geri bakma.
  > Su kâsesini dahi almadan başını çevir ve yürü.
    set idrak_sabur
    : Sâkî'nin yüzündeki parlaklık bir an söndü. Kılavuz hafifçe gülümsedi.
: Yola koyulduklarında nereden geldiği belirsiz tatlı bir ses duyuldu:
"Gaipten Ses": Yürü, ey seyyah-ı âvâre yürü, durma yürü! / Koymasın râh-ı visâlden seni ezyâk-ı misâl.
quest yokluk-tepesi stage saray

== yokluk-arzu-sarayi
cutscene
shot on 22 14 yaw 0 pitch 15 dist 15 fov 30 lift 1.2 1.5
: Karşında ancak hayâl âleminde kurulabilecek muhteşem bir saray belirdi; kapısı kendiliğinden açıldı.
Bilge Kılavuz: Burası insanların ayağını kaydıran yerdir. Burada kalan arzu ve hırsa esirdir; ilerisi özgürlük meydanıdır. Ben kapıda bekliyorum.
if temayul_basir
  : Omuz hizandaki baykuş gölgesi sarayın eşiğinde huzursuzca kanat çırptı.
choice Mücevherli bahçenin içindesin. İleride mütevazı bir kuzey kapısı, üst katta ise saz sesleri gelen bir oda var.
  > Saz sesine doğru üst kata çık.
    set asar_saray_coktu
    set hicab_musavvir
    set kabz_aktif
    : Erguvanî tüllü odada Suret Perisi kollarını açtı: "Gel!.. Gel!"
    : O birleşme yalnızca bir an sürdü...
    shake 1.0
    flash white 0.3
    effect explosion 22 14 1.8
    effect crows 22 14 1.5
    : Gök gürültüsü yeri göğü inletti! Altın saray çöplüğe, zümrüt çimenler dikene, bülbüller baykuşa döndü.
    Kambur Kocakarı: Nankör! Az önce ayaklarıma kapandığını unuttun mu? Merak etme, bir müddet sonra yine eski hâlime döneceğim!
    : Karanlık uçuruma yuvarlanırken bir çığlıkla gözlerini açtın.
    fade out 0.6
    travel eski-mezarlik kulube_onu
  > Gösterişsiz kuzey kapısına yürü ve hiç arkana bakma.
    set asar_yokluk_safagi
    clear hicab_musavvir
    set idrak_gani
    set idrak_sabur
    : Ardınca kalan saray bir duman gibi eriyip gitti.
    effect holy 22 4 1.6
    fade out 1.0 white
    fade in 1.2
    : Ne keder kaldı, ne korku. Yalnızca uçsuz bucaksız duru bir şafak...
    wait 2.0
    fade out 1.2
    travel eski-mezarlik kulube_onu

== yokluk-donus-mezarlik
cutscene
fade in 1.0
pose aynali sit_alert
face aynali player
: Aynalı Baba'nın güleç yüzü ve hüzünlü gözleri üzerindeydi. Elindeki bakır maşrapayı uzattı.
give su_masrapasi 1
Aynalı Baba: Evlâdım! Yokluk Tepesi'ne varmak kolay değildir, kolay değil.
if asar_saray_coktu
  : Ertesi sabah çarşıya inip kendi kesenden bir tencere, birkaç tabak, yağ, pirinç ve kahve alıp kulübeye getir.
  quest yokluk-tepesi stage telafi
else
  quest yokluk-tepesi done
Aynalı Baba: Bu beldede bulunduğum müddetçe aramızda geçenleri kimseye söylemeyeceğine söz ver.
choice Söz verir misin?
  > Söz veririm Baba.
    set asar_sir_sozu_verildi

== mezarlik-telafi-teslim
if not asar_saray_coktu
  stop
if item:pirinc_ve_yag >= 1 and item:kahve_paketi >= 1
  take pirinc_ve_yag 1
  take kahve_paketi 1
  set idrak_tevvab
  clear kabz_aktif
  Aynalı Baba: Getirdiklerini reddetmedi; çömlek mangalı yakıp sade bir kahve sürdü.
  quest yokluk-tepesi done
else
  : Çarşıdaki attar ve bakırcıdan küçük bir tencere, pirinç, yağ ve kahve alıp gel.
```

> [!TIP]
> **Derviş Risalesi — Haşiye:** *Arzu Sarayı'nın çöplüğe ve Perinin Pîrezen-i Dünya'ya (kambur kocakarıya) dönüşmesi, *Tasavvuf*ta dünyanın hakiki yüzünü gösteren klasik bir temsildir. Burada düşüşe uğrayan Sâlik'e hemen "tövbe puanı" verilmez; Aynalı Baba'nın kulübesine ertesi sabah kendi harçlığıyla tencere ve erzak taşıma (*hizmet ve rıza*), asıl onarım fiilidir.*

---

### SAHNE B — TEMAŞA BAYRAMI VE FARK DAĞI
* **Konum:** Perde II Finali — 2. Kapı: Tarikat *(Makam 19–20: Muhabbet, Aşk ve Fakr)* · **Kaynak:** *Temaşa Bayramı* (s. 20–31)
* **Harita:** `hayal-fark-dagi` · **Boyut:** `46×38` · **`combat: true`** (Sembolik içsel yüzleşme meydanı; sağda **Nur / Hürmüz**, solda **Zulmet / Ehrimen** safları, tepede canlı ışık/gölge **Denge Küresi**)
* **4 Boyutlu Görev Kartı:**
  * **Temel Kurgu & Ritim:** *Canavarı Alt Etmek (İçsel Cenk)* → ***İradî Teslimiyet*** → *Aşk ile Çözülme*.
  * **1. Şâkile ve Perde:** Sınanan *"Nefsi kendi bileğimle ve aklımla yenerim"* iddiası (`hicab_kaviyy` + `hicab_alim`). Uyandırılacak başat muvazene: **`idrak_vedud` (Saf Muhabbet ve Aşk)**.
  * **2. Misâl ve Hâl Aynası:** Kulübede *"Dem bu demdir, dem bu dem!"* gazeli → Belh meydanında **Zerdüşt** çadırı (alında beliren yeşil nur çizgisi) → **Fark Dağı** tepesinde yarı aydınlık yarı karanlık **Denge Küresi**.
  * **3. Fiiller Boyutu (4 Faz — Sıfır Zoraki Yenilgi!):**
    * *Faz 1:* **Nifak** (ölümsüz sanılan çelik zırhlı pehlivan) vs. **Muhabbet Yiğit** (`party join muhabbet`); ardından sarı develi dev **Gazap Pehlivan** Muhabbet'i yıkar, küreyi karanlık basar.
    * *Faz 2:* Çadırda *"Hikmet Pehlivan sensin"* tebliği. Kaba kuvvet işlemez; oyuncu `GroundMarkers` gürz alanlarından sıyrılır ve rehberin öğrettiği şaşırtma hamlesiyle (*"Aman! Kafandaki de ne?"*) Gazap'ın zırhsız koltuk altından darbesini indirir → **Küre nura keser!**
    * *Faz 3 (İradî Teslimiyet Mekaniği — GDD §7.1.5):* Beyaz fil üstünde peçeli **Nefs-i Emmâre**. Oyuncunun **her saldırısını** Emmâre aynalar ve biraz daha büyür (`var fark_ayna_vurus + 1`), küre hızla kararır! Kontrol oyuncudan **alınmaz**; aksine oyuncu kendi eliyle **"Kılıcı Kınına Koy ve Diz Çök"** eylemini seçtiğinde (`set iradi_teslimiyet`) **Faz 4** kapısı açılır!
    * *Faz 4:* Yeşil ejderha üstünde *"Ben oyum ki satvetimden kâinat lerzândır... Aşkım ben!"* gazeliyle **Aşk Süvarisi** iner; Emmâre filden inip diz çöker. Aşk hem Nur'a hem Zulmet'e selâm vererek küreyi kâmil dengeye oturtur.
  * **4. Şehâdet Boyutu:** Sâlik Nur Tahtı'ndaki zatın elini öperken yüzüne bakar — **o yüz Aynalı Baba'nın yüzüdür!** Mezarlıkta hayretle uyanır: bilek ve akıl kibri kırılır (`clear hicab_kaviyy`, `clear hicab_alim`, `set idrak_vedud`).

#### ASCII Harita Krokisi (`46×38`)
```text
    x=0           15             31         45
z=0  +---------------------------------------+
     |  [ZULMET TAHTI]   (●)    [NUR TAHTI]  |  Üstte gökte asılı Denge Küresi (23,6)
     |  Ehrimen (9,8)  Denge     Hürmüz(37,8)|  (Aynalı Baba yüzü burada belirir!)
     |                 (23,6)                |
     |  [sol saf]   -- MEYDAN --   [sağ saf] |  z=14..26: dövüş / teslimiyet alanı
     |  (karanlık)  (23,20)       (aydınlık) |  Muhabbet, Gazap, Nefs-i Emmâre
     |                                       |
z=31 |  [KERVANSARAY / SİLAH ÇADIRI] (35,32) |  gürz & kılıç hazırlığı
z=37 +---------------------------------------+
```

#### Aktör & Prop Tablosu
| ID | Tür / Görünüm | Konum `(x, z)` | Sahne Rolü |
| :--- | :--- | :--- | :--- |
| `denge_kuresi` | Özel `MisalKit` yüzen küre | `(23.0, 6.0)` | Canlı `when` katmanlarıyla: *yarı-yarı*, *kararmış* ve *nura kesmiş* 3 hâli. |
| `vezir_salah` | `npc` (`elder`) | `(32.0, 15.0)` | *"Gazap'ı ancak Hikmet Pehlivan devirebilir."* |
| `muhabbet` | `npc` (`swordsman`, `party join`) | `(29.0, 19.0)` | Nifak'ı devirip Gazap karşısında düşer. |
| `gazap` | `enemy` (`golem` iskeleti / sarı develi dev) | `(17.0, 20.0)` | `GroundMarkers` gürz halkaları; şaşırtma hamlesine açık zayıf nokta. |
| `nefs_emmare` | `enemy` (beyaz fil üstünde peçeli silüet) | `(23.0, 18.0)` | Kılıç darbelerini aynalar; `iradi_teslimiyet` seçilince diz çöker. |
| `ask_suvarisi` | `npc` (`swordsman`, yeşil ejderha süvarisi) | `(23.0, 28.0)` → `(23.0, 18.0)` | `when: iradi_teslimiyet`. Tek kılıç çekmeden Emmâre'yi dize getirir. |
| `nur_tahti_zat` | `npc` (`elder`, parlak taht) | `(37.0, 8.0)` | Son anda yüzü `aynali` olarak seçilir. |

#### Motora Hazır `.story` Betiği (Sahne B — Temaşa Çadırı & Fark Dağı)
```story
== temasa-bayrami-giris
cutscene
quest fark-dagi start Temaşa Bayramı
quest fark-dagi stage cadir
: Kulübede ney sesi "Dem bu demdir, dem bu dem!" diye yankılanırken kendini Belh meydanında büyük bir çadırın önünde buldun.
Zerdüşt: Nereden geldin?
choice Kalbine doğan söz hangisi?
  > Sebep ve hikmetinden sual olunmayan Allah'tan.
    Zerdüşt: Niçin geldin?
    - Aydınlık ile karanlığı ayırmak için; hangisi üstündür dersen şu anda eşittir.
    Zerdüşt: Allah seni aydınlık kılsın!
    : İki kaşının ortasına yemyeşil bir nur çizgisi indi. Kervansaraydan silahını kuşanıp Fark Dağı'na ulaştın.
  > Kendi aklımın peşinden geldim.
    set hicab_alim
    Zerdüşt: Aklın seni buraya kadar getirdi; ötesini meydanda göreceksin.
quest fark-dagi stage meydan

== fark-dagi-faz1-ve-2
cutscene
: Meydanın doğusu göz kamaştıran bir nur, batısı zifirî bir karanlıktı. Gökte asılı tahtın küresi yarı aydınlık, yarı karanlıktı.
Salâh: Nifak ölümsüzdür derler, ama Muhabbet onu devirdi. Şimdi ise Gazap Pehlivan geliyor!
party join muhabbet as warden guardian
wait 1.2
: Sarı devesi üstünde dev gibi Gazap Pehlivan, tek bir gürz darbesiyle Muhabbet'i yere serdi. Küreyi karanlık basmaya başladı.
Salâh: Bu meydanda kalan son kişi sensin: Hikmet Pehlivan!
: Çadırda kılıç bilendi; sabah olur olmaz Gazap'ın karşısına çıktın.
choice Gazap Pehlivan kükreyerek yaklaşıyor:
  > Kılıcını kaldırıp doğrudan üzerine atıl.
    shake 0.5
    : Kaba kuvvetin o dev gövdeye işlemiyor! Öfkesi seni geri savurdu.
    : Rehberinin kulağına fısıldadığı taktiği hatırladın: "Aman! Kafandaki de ne?"
  > "Aman! Kafandaki de ne?" diye bağırıp elini başına götürdüğü an koltuk altından vur.
    effect shockwave gazap 1.2
    : Gazap yere yuvarlandı! Küreyi baştan başa nur kapladı.
    set gazap_devrildi
    : İçinden ince bir gurur geçti: "Kendi aklım ve bileğimle devirdim!"
    set hicab_kaviyy

== fark-dagi-emmare-teslimiyet
quest fark-dagi stage teslimiyet
: Öğle üzeri beyaz bir filin sırtında peçeli bir pehlivan meydana girdi.
Nefs-i Emmâre: Ben pehlivanlar pehlivanı Nefs-i Emmâre'yim. Beş bin şekle girerim! Gel, kendi rızanla teslim ol; mutfakta soğan soyarsın!
choice Kılıcını kavradın; Emmâre yüzünde sessiz bir tebessümle bekliyor.
  > Tüm gücünle ("Güçlü Azim" hamlesiyle) saldır!
    var fark_ayna_vurus + 1
    shake 0.6
    flash red 0.2
    : Vuruşun Emmâre'yi kesmedi; aksine senin kendi öfkeni ve kuvvetini yutup daha da büyüdü!
    : Bir an peçesini kaldırdı. Göz kamaştırıcı parlaklıktan kılıcın titredi.
    if fark_ayna_vurus >= 2
      : Her hamlen onu besliyor. Kılıçla kesilmeyen bir düşman bu.
  > Kılıcı kınına koy ve meydanın ortasında diz çök.
    set iradi_teslimiyet
    pose player kneel
    : Bileğinin yetmediğini ilk kez saklamadan kabul ettin.
    flash gold 0.9
    effect holy 23 18 1.5
    : Karanlığın en koyu yerinde uzaklardan hem güçlü hem tatlı bir şarkı yükseldi...
    : Yeşil ejderha üstünde {Aşk} meydana indi!
    "Aşk": Ben oyum ki satvetimden kâinat lerzândır / Aşkım ben, satvetimden kâinat lerzândır!
    : Nefs-i Emmâre filden inip Aşk'ın önünde diz çöktü. Aşk dönüp sana gülümsedi:
    "Aşk": Haydi koca aptal Hikmet, kalk, rahatına bak!
    : Ardından hem Hürmüz'e ("Karanlıkların değeri seninle bilindi") hem Ehrimen'e ("Nurun değeri seninle bilindi") selâm verdi.
    : Gökteki küre yeniden yarı aydınlık yarı karanlık dengeye oturdu.
    clear hicab_kaviyy
    clear hicab_alim
    set idrak_vedud
    : Nur Tahtı'ndaki zatın elini öperken yüzüne baktın...
    shot on nur_tahti_zat yaw -15 pitch 10 dist 4.8 fov 24 lift 0.6 0.9
    : O yüz, kırık aynalı yeşil takkesiyle gülümseyen {Aynalı Baba}'nın yüzüydü!
    fade out 1.1 white
    quest fark-dagi done
    travel eski-mezarlik kulube_onu
```

> [!TIP]
> **Derviş Risalesi — Haşiye:** *Mücâhede mertebesinde Sâlik, önce öfkesini (*Gazap*) akıl ve tedbirle (*Hikmet*) alt edebilir; fakat *Nefs-i Emmâre*'nin bin yüzlü hilesi kuru iradeyle değil, acziyet itirafı ve ilâhî muhabbetle (*el-Vedûd*) aşılır. Aşk'ın hem Nur'a hem Zulmet'e selâm vermesi, zıtların ötesindeki tevhid dengesine işarettir.*

---

### SAHNE C — AYN-I ALİ MEZARLIĞI VE MANİSA DÂRÜŞŞİFÂSI (BÎMARHANESİ)
* **Konum:** Perde II → Perde III Geçiş Krizi (*Sekr* Sarhoşluğundan *Sahv* ve *Marifet*'e Uyanış) · **Kaynak:** *Ulular Meclisi* (s. 64, 67) & *Manisa Tımarhanesi* (s. 69–77)
* **4 Boyutlu Görev Kartı:**
  * **Temel Kurgu & Ritim:** *Trajedinin Eşiğinden Dönüş* → *İlahî Komedi & Yeniden Doğuş (Rebirth)*.
  * **1. Şâkile ve Perde:** Sınanan **`hicab_basir`** (*"Ben görüyorum" / şuhud gururu ve ifşa*) ve **`hicab_adl`** (*"Kaderi kendi dar terazisiyle yargılama"*).
  * **2. Misâl ve Hâl Aynası:** Köprüde Aynalı Baba'nın sazla *"Ko desinler bize deli / Usludan yeğdir delimiz"* okuyup *"Elveda! Kim bilir gün gelir belki yine görüşürüz"* pusulasını bırakışı. Ardından **`sekr_aktif`** hâli (kısa süreli kromatik sapma ve hafif boğuk insan sesleri; taş avluda üç canlı aynayla gevşeyip kırılır).
  * **3. Fiiller Boyutu:**
    * **C.1 — Ayn-ı Ali Sultan Mezarlığı:** Sâmi'nin sitemli mektubu (*"Avanaklaşma hastalığı"*) üzerine Sâlik'in sır sözünü bozup yazdığı mektup (meşrebe göre `StoryCondition` ile değişir) + terazili meczup (*"Bu zamanın Karun'u benim"*). Ardından ebegümeci otları arasında **Sâmi** ve çıldıran 15 yaşındaki kızı **Nefise** için ağlayan **İhtiyar Anne** ile karşılaşma → `hicab_adl` patlaması → Manisa Dârüşşifâsı'na kapatılış.
    * **C.2 — Manisa Dârüşşifâsı Taş Avlusu:** Üç canlı nefis aynası: (1) **Serasker Cırlak Paşa** (kırk katırlık kervan ve nişan düşkünü nefer), (2) **İki Hafız** (hakiki hafız ve taklitçi arabacı — `hicab_basir` ifşa vs. `akce`/azık paylaşarak ayıp örtme!), (3) **Bağını Kurutan Bağ Sahibi** (*Hekim Kuru Sıkı* aynası → Sâlik'in ilk kez kendi kibrine gülmesi!).
  * **4. Şehâdet Boyutu:** Havuz başında *"Aynalı! Aynalı! Aynalı!"* sesleriyle kapıdan giren Aynalı Baba ile vaazsız kavuşma. **3. Kapı (Marifet)** açılır; ilk somut zâhir eylem ise Nefise ve İhtiyar Anne'ye dönüp helallik ve hizmetle yarayı sarmaktır (`set asar_nefise_emanet`, `clear hicab_adl`, `set idrak_rahim`, `set idrak_hakim`).

#### Köprü: Aynalı Baba'nın Vedası ve Sâlik'in *Sekr* Mektubu
```text
[Saz Taksimi] "Erenlerin çoktur yolu / Cümlesine dedik belî / Ko desinler bize deli / Usludan yeğdir delimiz."
[Boş Kulübede Pusula] "Elveda! Kim bilir gün gelir belki yine görüşürüz."
```
Sâmi'nin gönderdiği mektup: *"Sarhoşluktan sonra 'avanaklaşma' hastalığına tutulduğunu duydum. Bu geçici hayatta ne buldun ki sonsuzunu arıyorsun? Eski günler hatırına bana cevap ver!"*

Sâlik'in cevabı (`StoryCondition` ile meşrebe göre değişir — **sır sözü bozulur: `set asar_sir_bozuldu`**):
* `[if temayul_alim or temayul_basir]` *"Rasat kulelerinin ve usturlapların seçemediği âlemleri benim mânâ gözüm görüyor. Madde âlemi emrime mahkûm; yine de açım, arıyorum... Hiçi!"*
* `[if temayul_adl and not temayul_alim]` *"Bu kentin bütün terazileri eğri; kimin kimi ezdiğini görüyor, bu bozuk düzenin hesabını tek başıma sormak istiyorum."*
* `[if temayul_rezzak or temayul_musavvir]` *"Herkes kuru odun yontarken ben kusursuz biçimi buldum; eğri işlerle uğraşanların arasında işim kalmadı."*

#### ASCII Harita Krokisi — C.1 (`manisa-ayniali`, `34×28`) & C.2 (`manisa-bimarhanesi`, `40×34`)
```text
--- C.1 Ayn-ı Ali Mezarlığı (34×28) ---        --- C.2 Manisa Dârüşşifâsı Avlusu (40×34) ---
    x=0         16        33                       x=0         19          39
z=0  +---------------------+                    z=0  +-------------------------+
     | (sık serviler,      |                         |  [Kuzey Revak — Odalar] |
     |  ebegümeci otları)  |                         |  [Bağ Sahibi]   [Serasker]
     |  Terazili Deli(9,9) |                         |    (10,8)        (28,9) |
     |        Sâlik(17,13) |                         |       [ŞADIRVAN /       |
     |   Sâmi(14,15) Anne  |                         |        TAŞ HAVUZ]       |
     |            (20,15)  |                         |         (20,17)         |
z=27 +---------------------+                    z=29 | == DEMİR PARMAKLIKLI == |
                                                     | [İki Hafız] (20,27)     |
                                                z=33 | [AVLU KAPISI: "Aynalı!"]|
                                                     +-------------------------+
```

#### Aktör Tablosu (C.2 Manisa Dârüşşifâsı)
| ID | Tür / Preset | Konum `(x, z)` | Nefis Aynası İşlevi |
| :--- | :--- | :--- | :--- |
| `serasker_deli` | `npc` (`guard`) | `(28.0, 9.5)` | Kendini Serasker Cırlak Paşa sanır; *"kırk katırlık kervan"* nişan hayali. |
| `hakiki_hafiz` | `npc` (`cleric`) | `(18.5, 27.0)` | Parmaklık önünde okur, *"Onu dinlemeyin!"* diye çırpınır ama okuduğunu pek anlamaz. |
| `taklitci_arabaci` | `npc` (`merchant`) | `(21.5, 27.0)` | Hafız'ı taklit ederek dışarıdaki hayırseverlerden tütün/şeker toplar. |
| `bag_sahibi` | `npc` (`villager`) | `(10.0, 8.5)` | Kendi macunuyla bağını kurutan *"her şeyi bilen"* adam; *Hekim Kuru Sıkı* hikâyesi. |
| `aynali` | `npc` (`elder`) | `(20.0, 31.5)` | `when: bimarhane_aynalari_bitti`; *"Aynalı! Aynalı!"* sesleriyle avluya girer. |

#### Motora Hazır `.story` Betiği (Sahne C.1 & C.2)
```story
== manisa-ayniali-kriz
cutscene
set sekr_aktif
set asar_sir_bozuldu
quest bimarhane-aynalari start Manisa Dârüşşifâsı
fade in 1.1
: Ebegümeci otları arasındaki bir mezara yaslanmış oturuyorsun. Daha önce bir deli teraziyle oynayıp gülmüştü: "Ahmaklıkla bilgeliği tartıyorum... bu zamanın Karun'u benim!"
: Bir ay sonra Sâmi ile birlikte yaşlı bir kadın aynı anda yanına vardı.
Sâmi: Ne hâle gelmişsin dostum! Senden örnek alan gençler seni tanıyamaz oldu.
İhtiyar Anne: Ah efendi! Kızım Nefise henüz on beşinde... Lütfullah Bey'in oğluna gönül vermişti. Delikanlı attan düşüp ölünce yavrum çıldırdı, Dârüşşifâ'ya kapattılar. Allah aşkına bir çare!
: Ağlayan anneyi ve öfkelenen Sâmi'yi buz gibi bir sessizlikle izledin.
Sâmi: Eğer aklın yerinde olsaydı bu duygusuzluğun için seni alçaklıkla anardım!
shot on player yaw 12 pitch 12 dist 6.5 fov 25 lift 0.55 0.9
shake 0.4
: İçinde aylardır biriken bütün katı terazi taşları bir anda çatladı.
- Benim mi aklım yerinde değil?! Ben, sen, hava, taş, demir aynı şey değil mi? Niçin demir ağlamaz da bu kadın ağlar?!
- On beş yaşında bir kız, yirmi yaşında bir delikanlı... Evlensinler mutlu olsunlar! Ama hayır: oğlan attan düşer, kız çıldırır! Niçin? Cevap yok!
- Ben ki bu âlemdeki zıtlığı yok etmek üzereydim! Beni yine "niçin-li" bir âleme niye indirdiniz?!
fade out 1.2
give helva_azik 1
quest bimarhane-aynalari stage avlu
travel manisa-bimarhanesi avlu_kapisi

== bimarhane-serasker
face serasker_deli player
Serasker Cırlak: Dağa bin eşkıya çıkmıştı; Kara Efe, Ak Efe, Yeşil Efe, Mor Efe... Aklımı çıkarıp bir tabağa koydum, bin parçaya bölüp çavuşların heybesine verdim.
- Hepsini yakaladık! Padişah da beş yüz nişan verdi. Yirmi oda dolduruyor; kırk katırlık bir kervan kiralayıp nereye gitsem sandıkları vurduracağım. Nişanını taşımazsan nişan neye yarar?
: Bir an kendi içinde sakladığın görünmez "manevî rütbe ve nişanları" hatırladın. Kırk katırın altında ezilen gülünç bir gölge gibi göründüler.
var bimarhane_ayna_sayaci + 1
if bimarhane_ayna_sayaci >= 3
  set bimarhane_aynalari_bitti

== bimarhane-iki-hafiz
cutscene
face hakiki_hafiz player
: Demir parmaklığın önüne hayırseverler toplanmış, içeridekilere tütün ve şeker uzatıyorlar.
Hafız: Bu adam hafız değildir! Onu dinlemeyin!
Arabacı: (Seyirciye göz kırparak) Ona kulak asmayın, delinin biridir.
: Sonradan arabacıya sorduğunda güldü: "Dinleyenlerin çoğu tecvitle okunan her şeyi Kur'an sanır. Zaten bizim hafız da okuduğunu anlamaz."
choice Parmaklıktaki riyayı apaçık görüyorsun. Ne yaparsın?
  > Seyircilere dönüp arabacının sahtekâr olduğunu bağırarak ifşa et.
    set asar_arabaci_ifsa
    set kabz_aktif
    : Arabacı kahkahayı bastı, seyirciler sana "zavallı" diye bakıp uzaklaştı.
  > Hiç ses çıkarma; cebindeki kendi helva azığını sessizce hakiki hafıza bırakıp uzaklaş.
    if item:helva_azik >= 1
      take helva_azik 1
    set asar_arabaci_ortuldu
    clear hicab_basir
    set idrak_settar
    set idrak_halim
    : "Hakk'ın her an görüp de rızkını kesmediği kula ben kim oluyorum da bağırıyorum?"
var bimarhane_ayna_sayaci + 1
if bimarhane_ayna_sayaci >= 3
  set bimarhane_aynalari_bitti
shot reset 0.8

== bimarhane-bag-sahibi
face bag_sahibi player
Bağ Sahibi: Bağ ustalarının söyledikleri hep saçmalık! Cıva bitleri kaçırır, rastık taşı yaraları kapatır diye kendi macunumu yaptım; bütün kütüklere sürdüm.
: Bağların hepsinin kuruduğunu duyunca öfkeyle Hekim Kuru Sıkı'yı andı: "O hekim boşuna mı demişti, diş ağrısını kökten bitirmenin tek yolu çene kemiğini sökmektir!"
: Kendi katı aklınla ve sert muhasebenle gönül bağını nasıl kuruttuğunu birden gördün.
: Aylardır ilk kez, yüksek sesle ve yürekten kendine güldün!
clear sekr_aktif
clear kabz_aktif
var bimarhane_ayna_sayaci + 1
if bimarhane_ayna_sayaci >= 3
  set bimarhane_aynalari_bitti

== bimarhane-aynali-kavusma
cutscene
: Havuz başında otururken avlu kapısından yirmi otuz ses birden yükseldi:
"Avludaki Sesler": Aynalı! Aynalı! Aynalı!
walk aynali 20 20
face aynali player
face player aynali
shot on aynali yaw 0 pitch 12 dist 6.8 fov 26 lift 0.55 1.3
: Anadolu'nun yarısını dolaşıp izini bulamadığın Aynalı Baba ağır adımlarla karşına çıktı.
pose player niyaz
: Tek kelime sormadan, tek bir nasihat vermeden sadece gülümseyerek ellerini tuttu.
Aynalı Baba: Eee, nurum... Burada da iyi kahve bulunur mu?
clear hicab_adl
clear sekr_aktif
set idrak_rahim
set idrak_hakim
set asar_nefise_emanet
quest bimarhane-aynalari stage emanet
: Gözlerin yaşla doldu. Aklında artık tek bir somut iş vardı: Dârüşşifâ'daki genç Nefise'nin ve ağlayan annesinin yanına gitmek, sonra da Sâmi'den helallik istemek.
shot reset 1.2
```

> [!TIP]
> **Derviş Risalesi — Haşiye:** *Bu sahne *Sekr* (manevî sarhoşluk ve "ben görüyorum" yanılgısı) ile *Fenâ-i Şuhud*'dan *Sahv* (ayıklık ve temkin) hâline geçiştir. Dârüşşifâ'daki üç deli; kibir (*nişan*), riya (*ifşa edilmeyen ayna*) ve kuru rasyonalizm (*bağını kurutan hekim*) hastalıklarını kahkahayla kırarak Sâlik'i **3. Kapı (Marifet)** eşiğine indirir.*

---

## BÖLÜM IV — LUMİNATİ MOTORU VE GDD v0.5 MODÜL ENTEGRASYON MATRİSİ

| Sahne / Harita | Hazır `poc-yunusemre` / Luminati Sistemleri | Geliştirilecek GDD v0.5 Modülleri |
| :--- | :--- | :--- |
| **0.0 Fıtrat Eşiği** | `StoryState.js`, `CampaignFormat.js` (`player.name`) | `SakileBaslangicUI` (3 Eşik Hatırası + 4 Meşrep Aynası) |
| **0.1 `belde-medrese-carsi` (`48×38`)** | `when`/`unless` canlı objeler, `DergahKit.js`, `DialogBox`, `event` | `SelcukluKit` (medrese revakı, şadırvan, tunç parmaklık), `MakamAudio` (*Sabâ*) |
| **0.2 `subasi-mesiresi` (`44×36`)** | `PostFX.js`, `CinematicLook.js`, `effect memory`, `slowmo`, `flash` | `HicabHalSystem` (akut *Kabz* vurgusu + uzun oyun ergonomisi), `MakamAudio` |
| **0.3 `eski-mezarlik` (`38×34`)** | `DergahAudio.js` (`ney_autumn`, `tesbihPlace`), `FestivalPoses.js` (`meditate`, `kneel_sit`, `niyaz`) | `SelcukluKit` (sülüs yazılı kavuklu kabirler, hasır kulübe), `AYNALI_SPEC` |
| **A. `hayal-yokluk-tepesi` (`44×40`)** | Canlı `when`/`unless` harita dönüşümü, `effect explosion`/`crows`/`holy`, `fade out white` | `MisalKit` (Arzu Sarayı ↔ Harabe, Suret Perisi ↔ Dünya Cadısı atlasları) |
| **B. `hayal-fark-dagi` (`46×38`, `combat: true`)** | `combat/`, `GroundMarkers`, `party join`, `shake`, `flash gold`/`red` | `MisalKit` (Denge Küresi 3 durum, sarı deve, beyaz fil, yeşil ejderha) + **İradî Teslimiyet** |
| **C.1–C.2 `manisa-ayniali` & `manisa-bimarhanesi`** | `StoryCondition.js` (meşrep varyasyonları), `item` paylaşımı, `shot`/`bark` | `SelcukluKit` (Dârüşşifâ revakı, havuz, parmaklık) + `Derviş Risalesi` (Haşiye sekmesi) |
