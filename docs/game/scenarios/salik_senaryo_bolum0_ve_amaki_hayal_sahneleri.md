# *Sâlik* Prodüksiyon Senaryo ve Sahne Rehberi: Bölüm 0 ve *A'mâk-ı Hayâl* Esinli Büyük Sahneler

> [!NOTE]
> **Doküman Statüsü:** Bu belge, [tasavvuf_oyun_tasarim_sablonu.md](../tasavvuf_oyun_tasarim_sablonu.md) (**GDD v0.5**) anayasasına tam uyumlu, aynı zamanda Filibeli Ahmed Hilmi'nin ***A'mâk-ı Hayâl*** eserindeki dramatik omurgayı, sembolleri ve psikolojik neden-sonuç zincirini **eksiltmeden ve yapay kestirmelere indirgemeden** Luminati (Three.js r186 HD-2D) motoruna taşıyan **tam prodüksiyon senaryo rehberidir**.
>
> **Kritik Düzeltme (Özgün Hikâye Sadakati):** Önceki sürümdeki teknik özetleme nedeniyle *Yokluk Tepesi*'ndeki **Buddha Gotama Sakyamuni** kimliği silinmiş, **Arzu Sarayı** içindeki dört kademeli çözülüş yapay bir *"sol kuzey kapısı / sağ üst kat"* seçimine indirgenmiş, **"sadece bir an"** vurgusu, cadıların kovalamacası ve **tahttaki Buddha'nın seçkinler meclisinde yargılama sahnesi** kesilmişti. Aynı şekilde *Temaşa Bayramı*'nda da ilk ayık dönüş ve çarşı hediyeleri köprüsü, Belh'te eşinin uyandırması, Zerdüşt'ün tam imtihanı, 5 basamaklı psikolojik/ahlâkî satranç hiyerarşisi ve **Nefs-i Emmâre'nin peçeyi açıp Raci'nin kılıcını düşürerek onu *"mutfakta soğan soymak üzere"* esir alması** ile **Aşk Süvarisi / Vahdet el sıkışması** budanmıştı. Bu sürümde her iki hikâye de hem **kronolojik ve psikolojik bütünlüğüyle** hem de **tüm derin analiz katmanlarıyla** yeniden kurulmuştur.

---

## BÖLÜM I — TASARIM ANAYASASI, KAYNAK EŞLEMESİ VE PUANSIZ MİMARİ

### 1.1 Tasarım Anayasası Özeti (GDD v0.5 Kuralları)
1. **Teolojik Tenzih ve Kavramsal Doğruluk:** *Esmâ-i Hüsnâ* mutlak kemâl ve nûrdur; hiçbir İlahî isme "gölge" veya olumsuz sıfat izafe edilmez. Kusur, kulun kendisine bahşedilen istidâdı nefsine mal edip tek gözlü beşerî bir hükme indirgemesindedir. Bu sapma **Nefis Perdesi (*Hicâb-ı Nefs*)** olarak adlandırılır (`hicab_alim`, `hicab_basir`, `hicab_adl`, `hicab_musavvir`, `hicab_kaviyy`, `hicab_halim`, `hicab_ucb`).
2. **Puansız (Riyasız) Tezkiye:** Manevî XP, seviye çubuğu veya `+1` ödül bildirimi yoktur. Yalnızca **somut dünyevî eşyalar** (`akce`, `kahve_paketi`, `pirinc_ve_yag`, `helva_azik`) **Bedelli İhsan** feragat aracı olarak envanterde tutulur; içsel dönüşümler niteliksel `StoryState` bayraklarıyla (`temayul_*` → `hicab_*` → `imtihan_*` → `idrak_*`) ve dünyadaki sessiz izlerle (`asar_*`) izlenir.
3. **Etiketsiz Doğal Seçimler & Bedelli İhsan:** Diyaloglarda doğru ya da yanlış cevabı ele veren hiçbir mekanik etiket yoktur. Nefis perdesinden doğan seçenek zahirde akılcı, haklı veya konforlu görünür; onarıcı tavır ise **gerçek bir dünyevî bedel** ister.
4. **Çift Yönlü Bağlamsal Sükût & Gizli Ucb Sınavı:** Susmak otomatik kazanma tuşu değildir; öfke ve ifşa anında susmak *edep/hilm*, masum birine suç yıkılırken susmak ise *korkaklık/atalet* (`hicab_halim`) sayılır. Gizli yapılan bir iyiliği sonraki sahnede dile getirip övünmek uyarı vermeden `hicab_ucb` perdesini tetikler.
5. **Takrîr (Vaaz) Değil, Temsil ve Keşf:** Aynalı Baba ve rehberler nutuk çekmez; açık uçlu sorular, sade bir kahve, ney nefesi ve yaşanan tecrübenin kendisi oyuncuyu kendi vicdanıyla baş başa bırakır. Canlı diyaloglar **Yunus Emre duruluğunda (*sehl-i mümteni*)** yazılır; metafizik ve edebî derinlik **Haşiye** kutularında korunur.

---

### 1.2 *A'mâk-ı Hayâl* Kaynak Eşleme ve Tarihsel Uyarlama Çizelgesi
Uyanık **Anadolu beldesindeki** 1910 dekor unsurları (tren, boyunbağı, teleskop, İspirit cemiyeti) klasik Selçuklu–Osmanlı dünyasına uyarlanır. Buna karşılık **Misâl (hayâl) âlemindeki** evrensel ve tarih-üstü alegori isimleri (*Hindistan, Buddha Gotama Sakyamuni, Belh, Zerdüşt, Hürmüz, Ehrimen*) ve klasik tasavvuf/mesnevî geleneğindeki *şarap / bade kâsesi* sembolü özgün eserdeki şekliyle korunur:

| Kaynak Bölüm (PDF Sayfa) | Eserdeki Özgün Unsur | Bu Senaryodaki Karşılığı | Harita / Mekanik |
| :--- | :--- | :--- | :--- |
| **Aynalı Baba ile Konuşma** (s. 6–12) | Hükümet konağı, İspirit/Manyetizm cemiyetleri, boyunbağı, tren, rakı | Medrese–Lonca sokağı, kuru kelâm/hurufî/remil halkaları, ağır sırmalı yakalık ve burma destar, Subaşı sabah kafilesi, keskin bade | `belde-medrese-carsi` (`48×38`), `subasi-mesiresi` (`44×36`), `eski-mezarlik` (`38×34`) |
| **Mutluluk** (s. 97–100) | Marangoz Hamdun Ağa, üç oğlu ve düzenli emek | Lonca Çarşısı'nda **Hamdun Usta ve üç oğlu** (yevmiye adaleti, *"sekiz kol"*) | `belde-medrese-carsi` doğu yakası; kuru tartışmaya canlı kontrast & zanaatkâr Sâlik başlangıcı |
| **Yokluk Tepesi** (s. 13–20) | İlk kahve ve gazel → Hindistan ovası → **Buddha Gotama Sakyamuni** → Köşk → 3 billur kâse → **Arzu Sarayı (4 salonlu çözülüş)** → *"Sadece bir an"* → Peri→Cadı kovalamacası → **Tahttaki Buddha'nın meclisi & uçurum** → Mezarlıkta uyanış, sır sözü ve ertesi sabah eşya/erzak götürme | **Aynı eksiksiz 9 aşamalı dramatik akış!** Aynalı Baba ile ilk tanışma gecesi yaşanır ve Sâlik'in entelektüel kibrini kırar. | `hayal-yokluk-tepesi` (`46×42`) + `hayal-arzu-sarayi-ici` (`44×38`) + `hayal-hukum-meydani` (`36×32`) |
| **Temaşa Bayramı** (s. 20–31) | İlk ayık dönüş ve çarşı hediyeleri → *"Dem bu demdir"* gazeli → Belh evi (eşi) ve Zerdüşt çadırı → Kervansaray silah talimi → Fark Dağı, Hürmüz–Ehrimen münazarası → Nifak vs. Muhabbet → Gazap → Hikmet → peçeli Nefs-i Emmâre (*"mutfakta soğan soyar"*) → Aşk → kardeşçe el sıkışma, Aynalı Baba'nın yüzü | **9 aşamalı eksiksiz özgün akış:** ilk ayık dönüş & *"Dem bu demdir"* gazeli → Belh evi & Zerdüşt çadırı → Kervansaray & Fark Dağı → 5 basamaklı satranç hiyerarşisi (`Muhabbet > Nifak`, `Gazap > Muhabbet`, `Hikmet > Gazap`, `Nefs-i Emmâre > Hikmet` [peçenin açılması, kılıcın düşmesi ve *"mutfakta soğan soyma"* esareti], `Aşk > Nefs-i Emmâre`) → Vahdet el sıkışması & Hürmüz'ün yüzünde Aynalı Baba | `eski-mezarlik` (`38×34`) + `hayal-belh-meydani` (`36×30`) + `hayal-fark-dagi` (`46×38`, `combat: true`) |
| **Ulular Meclisi** (s. 64, 67) | Aynalı'nın sazla *"Zahid bize ta'n eyleme"* okuyuşu ve *"Elveda!"* pusulası | Tam saz taksimi, üç kıtalık deyiş ve sessiz ayrılış pusulası | *Fark Dağı* ile *Manisa* arasındaki köprü geçiş |
| **Manisa Tımarhanesi** (s. 69–77) | Sâmi'nin mektubu, teleskop, terazili deli, Ayn-ı Ali'de Nefise ve Sâmi'nin kolunu bükme krizi, Albay Cırlak Efe'nin treni, İki Hafız, ziraat mühendisi atfı & Doktor Kuru Sıkı | Sâmi'nin mektubu, **rasat kulesi ve usturlab**, terazili deli, tam Ayn-ı Ali krizi, **Serasker Cırlak Paşa**'nın **kırk katırlık kervanı**, **İki Hafız**, bağ sahibi & **Hekim Kuru Sıkı** | `manisa-ayniali` (`34×28`) + `manisa-bimarhanesi` (`40×34`) |

---

### 1.3 Kronolojik ve Dramatik Omurga (Neden *Yokluk Tepesi* İlk Tanışma Gününe Taşındı, *Temaşa Bayramı* Nereye Bağlanır?)

> [!IMPORTANT]
> Özgün hikâyede **Yokluk Tepesi**, şüphe ejderhasıyla kıvranan ve kitabi bilginin kendisini kurtaracağını sanan genç Sâlik'in **Aynalı Baba ile ilk buluştuğu gün** yaşadığı sarsıcı **ilk uyanış darbesidir**. **Temaşa Bayramı** ise *A'mâk-ı Hayâl*'in kendi zaman çizelgesinde bu sarsıntıyla **eve ilk kez sarhoş olmadan dönülen gecenin hemen ertesi sabahı** — çarşıdan küçük tencere, tabak, yağ, pirinç ve kahve alıp Aynalı Baba'nın kulübesinde birlikte yemek yedikten ve *"Dem bu demdir, dem bu dem!"* gazelini dinledikten sonra — yaşanır.
>
> * **Bölüm 0 (`0.0 – 0.3`):** Belde → Subaşı → Eski Mezarlık (Aynalı Baba ile tanışma, ilk kahve, el öpme isteği, *"Harfleri yan yana dizmekle hikmet bilinebilir mi?"*, ikinci kahve ve ney).
> * **SAHNE A (*Yokluk Tepesi ve Arzu Sarayı* — Bölüm 0 Finali / Dergâh Eşiği):** Aynalı Baba'nın o ilk neyi ve gazeli (*"Sat hezar ömrü sürûr ile geçir sen bir an"*) doğrudan **Yokluk Tepesi** rüyasını açar! Sâlik'in ilk ciddi sınavında yenilip Buddha'nın meclisinden dünyaya kovulması, **entelektüel kibrini yıkar**. Uyandığında Aynalı Baba'nın ayaklarına kapanır, sır saklama sözü verir ve o gece ilk kez eve ayık döner.
> * **SAHNE B (*Temaşa Bayramı ve Fark Dağı* — Kuru Akılcılıktan Kalbî Marifete Sıçrayış):** Özgün eserde *Yokluk Tepesi*'nin hemen ertesi sabahı (hediyelerin kulübeye getirildiği gün) *"Dem bu demdir, dem bu dem!"* gazeliyle açılır. **4-Kapı oyun döngüsünde** ise bu tecrübe, *1. Kapı: Şeriat (Anadolu Dergâhı hizmetleri)* ve *2. Kapı: Tarikat* mücahedesinin doruğu olarak **kuru akılcılıktan (`Hikmet`) kalbî marifete (`Aşk`)** sıçrayışı temsil eder.
> * *(GDD v0.5 Bölüm V ile uyum: *Yokluk Tepesi* 1. tecrübesi Prolog'un kırılma darbesi olarak yaşanır; oyuncu 2. Kapı Tarikat mücahedesinde isterse aynı imtihanın *"canlı cenaze"* derinliğiyle yeniden yüzleşebilir.)*

```mermaid
flowchart LR
    S0["0.0 Fıtrat Eşiği"] --> S1["0.1 Anadolu Beldesi (Medrese & Hamdun Usta)"]
    S1 --> S2["0.2 Subaşı Mesiresi ('Hiç!' & İki Meczup)"]
    S2 --> S3["0.3 Eski Mezarlık (Aynalı Baba, 2 Kahve & İlk Ney)"]
    S3 --> SA["SAHNE A: Yokluk Tepesi & Arzu Sarayı (İlk Kırılma: Entelektüel Kibrin Yıkılışı)"]
    SA --> D1["1. Kapı / Ertesi Sabah (Dergâh Hizmeti & Çarşı Hediyeleri)"]
    D1 --> SB["SAHNE B: Temaşa Bayramı & Fark Dağı (Kuru Akılcılıktan Aşk'a Sıçrayış)"]
    SB --> SC["SAHNE C: Ulular Vedası, Ayn-ı Ali & Manisa Dârüşşifâsı (Sekr → Sahv)"]
```

---

### 1.4 Sahne 0.0 — Fıtrat Eşiği (`SakileBaslangicUI`: Puansız Karakter İnşası)

Oyuncu yeni bir yolculuğa başlarken 18 satırlık soyut bir puan tablosu görmez:
1. **İsim Verme:** Yolcusuna (*Sâlik*) bir isim verir. Motor bu ismi `campaign.json` içindeki `player.name` alanına yazar; diyaloglarda konuşmacı `player` olarak geçer.
2. **Üç Eşik Hatırası:** *(Hızlı başlangıç için 4 yalın **Meşrep Aynası**: **İlim ve Nazar**, **Mizan ve Sebat**, **Emek ve Nakış**, **Muhabbet ve Sefer**.)*

| Eşik Hatırası | Kısa Anı | Etiketsiz Örnek Seçim | Sessizce Atanan Bayraklar & Misâl Sembolü |
| :--- | :--- | :--- | :--- |
| **1. Çarşı Kantarı** *(Ölçü Anı)* | Buğday tartarken ustanın gözünden kaçan yarım avuçluk eksik gördün. | *"Ağırlığı tamamlayıp deftere olduğu gibi yazdım."* | `set temayul_adl` · `set hicab_adl` · Sembol: **Terazi** |
| **2. Yırtık Yazma** *(Kusur & Sır Anı)* | Komşu oğlu ödünç aldığı kıymetli kitabın sayfasını yırtıp sakladı. | *"Mürekkep lekesinden hemen anladım ama yüzüne vurmadım."* / *"Doğrulatana kadar soru sordum."* | `set temayul_basir` · `set hicab_basir` · Sembol: **Baykuş** |
| **3. Gece Kandili** *(Arayış & Emek Anı)* | Kış gecesi sokağın sonundaki tek pencere yanıyordu; neyle oyalanırdın? | *"Sayfalar arasında neden böyle olduğunu aramakla."* *(Zanaat: "Tahtayı yontup eğrisini doğrultmakla.")* | `set temayul_alim` · `set hicab_alim` · Sembol: **Divit** *(Zanaat: `temayul_rezzak`, `temayul_musavvir` · **Pergel / Başak**)* |

#### "Ortak Belde, Farklı İşlik" Başlangıç Kancası (GDD §7.2.1)
| Meşrep Aynası | `belde-medrese-carsi` Başlangıç Noktası | `manisa-ayniali` Öncesi *Sekr* Mektubu (`StoryCondition`) |
| :--- | :--- | :--- |
| **İlim ve Nazar** *(Ana Dikey Kesit)* | Medrese Revakı (`x: 11.5, z: 11.5`) | `if temayul_alim or temayul_basir`: *"Rasat kulelerinin ve usturlapların seçemediği âlemleri mânâ gözüm görüyor..."* |
| **Mizan ve Sebat** | Çarşı Kantar & Nöbet (`x: 28.5, z: 24.0`) | `if temayul_adl and not temayul_alim`: *"Kentin bütün terazileri eğri; bu bozuk düzenin hesabını tek başıma ben soracağım..."* |
| **Emek ve Nakış** | Hamdun Usta'nın İşliği (`x: 36.0, z: 16.5`) | `if temayul_rezzak or temayul_musavvir`: *"Kusursuz eseri kendi bileğimle yonttum; eğri işlerin arasında işim kalmadı..."* |
| **Muhabbet ve Sefer** | Kervansaray / Çeşme (`x: 22.0, z: 29.0`) | `if temayul_vedud`: *"Herkesin gönlü benim sözümle açılıyor; bana benden gayrı kimse gerekmez..."* |

---

### 1.5 Merkezi `story/main.json` Durum, Eşya, Görev ve Aktör Şeması

> [!IMPORTANT]
> Luminati `StoryCondition.js` ayrılmış kelimeleri (`hour`, `day`, `gold`, `chapter`, `level`, `weather`, `visits`, `party`, `and`, `or`, `not`, `true`, `false`, `ending`, `self`, `random`, `player`, `time`, `none`) bayrak veya değişken adı olarak kullanılmaz; dünyevî para birimi `akce` eşyasıdır.

```json
{
  "format": "luminati-story",
  "version": 1,
  "vars": {
    "saray_taviz": 0,
    "fark_ayna_vurus": 0,
    "bimarhane_ayna_sayaci": 0
  },
  "items": {
    "akce": { "name": "Gümüş Akçe", "text": "Günlük ihtiyaç ve harçlık için birkaç gümüş akçe." },
    "kahve_paketi": { "name": "Kavrulmuş Kahve", "text": "Çarşı attarından alınan taze çekilmiş kahve." },
    "pirinc_ve_yag": { "name": "Pirinç, Yağ ve Çömlek", "text": "Mezarlıktaki kulübe için alınan küçük tencere, tabak, sahan, kaşık, yağ ve pirinç.", "key": true },
    "su_masrapasi": { "name": "Bakır Maşrapa", "text": "Aynalı Baba'nın uyanınca uzattığı duru kaynak suyu." },
    "sami_mektubu": { "name": "Sâmi'nin Mektubu", "text": "Mührü kırılmış, sitemle acıma arası kokan kâğıt." },
    "helva_azik": { "name": "Pide ve Helva Azığı", "text": "Kendi öğününden ayırdığın sade yol azığı." }
  },
  "quests": {
    "belde-esigi": {
      "title": "Kilitli Kapı ve Şüphe",
      "text": "Bilgi yığınının altında kalbindeki karmaşayı susturmak giderek zorlaşıyor.",
      "stages": [
        { "id": "belde", "text": "Medrese işlerini tamamla ve kadim dostun Sâmi ile buluş." },
        { "id": "subasi", "text": "Sâmi ile Subaşı bağlarındaki pınar başına git." },
        { "id": "mezarlik", "text": "Her gün kilitli gördüğün eski mezarlığın kapısı bugün açık." }
      ]
    },
    "yokluk-tepesi": {
      "title": "Yokluk Tepesi ve Arzu Sarayı",
      "text": "Aynalı Baba'nın neyi ve gazeliyle kendini Hindistan'da geniş bir ovada buldun.",
      "stages": [
        { "id": "buddha", "text": "Gümüş derenin kenarındaki kulübede bekleyen kılavuza ulaş." },
        { "id": "kosk", "text": "Ziyafet köşkünde Buddha'nın sözüne uy ve sofradan uzak dur." },
        { "id": "saray", "text": "Buddha kapıda beklerken Arzu Sarayı'nın içinden geç." },
        { "id": "telafi", "text": "Ertesi sabah çarşıdan küçük tencere, tabak, yağ, pirinç ve kahve alıp kulübeye götür." }
      ]
    },
    "fark-dagi": {
      "title": "Temaşa Bayramı",
      "text": "İlk ayık gecenin ertesi sabahında Aynalı Baba'nın 'Dem bu demdir' gazeliyle Belh meydanına ve Fark Dağı'na çağrıldın.",
      "stages": [
        { "id": "hediye_ve_dem", "text": "Çarşı hediyeleriyle kulübeye dön, birlikte yemek yiyip 'Dem bu demdir' gazelini dinle." },
        { "id": "cadir", "text": "Belh meydanındaki büyük çadırda Zerdüşt'ün huzurunda hak sözünü söyle." },
        { "id": "kervansaray", "text": "Doğu kervansarayında silah kuşan ve kanatlı atlarla Fark Dağı zirvesine yüksel." },
        { "id": "munazara", "text": "Hürmüz ile Ehrimen'in münazarasını ve meydandaki pehlivan düellolarını takip et." },
        { "id": "hikmet_duello", "text": "Gazap Pehlivan'ı alt etmek için Hikmet Pehlivan olarak meydana çık." },
        { "id": "esaret_ve_ask", "text": "Beyaz filli Nefs-i Emmâre karşısında düşen kılıcın ve aklının aczini gör." }
      ]
    },
    "bimarhane-aynalari": {
      "title": "Manisa Dârüşşifâsı",
      "text": "Taş avluda, kendi hâline benzeyen yüzlerle bir aradasın.",
      "stages": [
        { "id": "avlu", "text": "Avludaki üç sakinle konuş ve şadırvan başına dön." },
        { "id": "emanet", "text": "Kapı açıldığında Ayn-ı Ali'deki anneye ve Nefise'ye dön." }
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
    "buddha": { "name": "Buddha Gotama", "preset": "traveler", "portraitColor": "#d9b974" },
    "saki_genc": { "name": "Sâkî", "preset": "bard", "portraitColor": "#c49c6e" },
    "cariye_tesrifat": { "name": "Hizmetçi Kız", "preset": "dancer", "portraitColor": "#d2a4b6" },
    "guzellik_perisi": { "name": "Güzellik Perisi", "preset": "dancer", "portraitColor": "#d992bb" },
    "dunya_cadisi": { "name": "Cadı", "preset": "elder", "portraitColor": "#635558" },
    "belh_esi": { "name": "Belhli Eş", "preset": "villager", "portraitColor": "#c99b7b" },
    "rehber_suvari": { "name": "Rehber", "preset": "traveler", "portraitColor": "#8fb399" },
    "zerdust": { "name": "Zerdüşt", "preset": "elder", "portraitColor": "#d8be6e" },
    "hurmuz": { "name": "Hürmüz", "preset": "elder", "portraitColor": "#f0da8c" },
    "ehrimen": { "name": "Ehrimen", "preset": "guard", "portraitColor": "#64444a" },
    "nur_perisi": { "name": "Nur Perisi", "preset": "dancer", "portraitColor": "#f5ecd0" },
    "vezir_salah": { "name": "Salâh", "preset": "elder", "portraitColor": "#a8a498" },
    "nifak_pehlivan": { "name": "Nifak", "preset": "guard", "portraitColor": "#59606d" },
    "muhabbet": { "name": "Muhabbet", "preset": "swordsman", "portraitColor": "#d89c4e" },
    "gazap_pehlivan": { "name": "Gazap Pehlivan", "preset": "guard", "portraitColor": "#b86b35" },
    "nefs_emmare": { "name": "Nefs-i Emmâre", "preset": "dancer", "portraitColor": "#c87ba8" },
    "ask_suvarisi": { "name": "Aşk", "preset": "swordsman", "portraitColor": "#53b888" },
    "terazili_deli": { "name": "Terazili Deli", "preset": "elder", "portraitColor": "#968572" },
    "ihtiyar_anne": { "name": "İhtiyar Anne", "preset": "villager", "portraitColor": "#9a8880" },
    "serasker_deli": { "name": "Serasker Cırlak", "preset": "guard", "portraitColor": "#94785a" },
    "hakiki_hafiz": { "name": "Hafız", "preset": "cleric", "portraitColor": "#89a399" },
    "taklitci_arabaci": { "name": "Arabacı", "preset": "merchant", "portraitColor": "#a87956" },
    "bag_sahibi": { "name": "Bağ Sahibi", "preset": "villager", "portraitColor": "#8d6d53" }
  },
  "events": []
}
```

#### Kullanılan Niteliksel Bayrak Sözlüğü
| Küme | Bayraklar | Anlamı |
| :--- | :--- | :--- |
| **Fıtrî Yatkınlık** | `temayul_alim`, `temayul_basir`, `temayul_adl`, `temayul_rezzak`, `temayul_musavvir`, `temayul_vedud` | Oyuncunun dünyayı okuduğu pencere; silinmez. |
| **Nefis Perdeleri** | `hicab_alim`, `hicab_basir`, `hicab_adl`, `hicab_musavvir`, `hicab_kaviyy`, `hicab_halim`, `hicab_ucb` | Aktif benlik yanılgıları; iç fısıltıları ve sert/kibirli seçenekleri tetikler. |
| **Kırılma ve Hâl** | `imtihan_alim`, `imtihan_basir`, `imtihan_adl`, `imtihan_hikmet_aczi`, `kabz_aktif`, `sekr_aktif`, `iradi_teslimiyet` | Perdenin duvara çarpıp çatladığı ya da hâl geçişinin yaşandığı anlar. |
| **Muvazene İdraki** | `idrak_settar`, `idrak_afuvv`, `idrak_halim`, `idrak_gani`, `idrak_sabur`, `idrak_vedud`, `idrak_tevvab`, `idrak_rahim`, `idrak_hakim`, `idrak_vehhab` | Tamamlayıcı faziletin *puansız* yerleşmesi. |
| **Dünyadaki İz (*Âsâr*)** | `asar_mum_ortuldu`, `asar_mum_ifsa`, `asar_hucre_muhurlu`, `asar_cirak_magdur`, `asar_kadeh_reddedildi`, `asar_saray_coktu`, `asar_birlik_kapisi`, `asar_sir_sozu_verildi`, `asar_sir_bozuldu`, `asar_alin_yesil_nur`, `asar_kure_karardi`, `asar_kure_nurlanan`, `asar_kure_nokta_kaldi`, `asar_kure_denge`, `asar_hurmuz_ehrimen_musafaha`, `asar_arabaci_ortuldu`, `asar_arabaci_ifsa`, `asar_nefise_emanet` | Haritada `when`/`unless` ile kalıcı değişim üreten eylem izleri. |

---

## BÖLÜM II — BÖLÜM 0 (PROLOG): "ŞÜPHE EJDERHASI, SUBAŞI VE AYNALI BABA"

### Sahne 0.1 — Anadolu Beldesi: Medrese Avlusu, Lonca Çarşısı ve Kilitli Mezarlık Duvarı
* **Harita:** `belde-medrese-carsi` · **Boyut:** `48×38` · **Saat:** `08:30` (`clock: true`, `weather: clear`)
* **4 Boyutlu Görev Kartı:**
  * **1. Şâkile & Perde:** `temayul_basir`, `temayul_adl`, `temayul_alim`; riskler `hicab_basir` (ifşa), `hicab_adl` (merhametsiz tutanak), `hicab_alim` (şüphe ejderhası), `hicab_halim` (korkak sükût), `hicab_ucb` (iyilikle övünme).
  * **2. Misâl & Hâl:** Sabah ışığı berrak; münazara halkasında doygunluk hafif soğuyup `Sabâ` ney zemini süzülür.
  * **3. Fiiller:** Çömez Yusuf'un iki balmumu kandil vakası + Kâtibin çırağı suçlaması + Müderris'in *ucb* yoklaması + **Hamdun Usta ve üç oğlu** + Sâmi'nin Subaşı daveti.
  * **4. Şehâdet:** Sıfır bildirim! İfşa edilirse Yusuf'un hücre kapısı mühürlenir (`when: asar_hucre_muhurlu`); `2 akçe` sessizce kutuya konursa hücrede gece kandili yanar (`when: asar_mum_ortuldu`).

#### ASCII Harita Krokisi (`48×38`)
```text
    x=0         12          24          36        47
z=0  +----------------------------------------------+
     | [KÜTÜPHANE]   [MÜDERRİS]    [HÜCRELER]       |  y=3 (taş revak)
     |   (8,4)        (18,4)       Yusuf:(27,5)     |
z=8  |  ======== taş kemerli medrese avlusu ======  |  y=2
     |   Vakıf(10,8)  [ŞADIRVAN]   Münazara(26,11)  |
     |                (16,11)      Sâmi:(28,12)     |
z=15 |  ---- medrese kapısı (16,15) ----+-----------+  y=2
     |                                  | [HAMDUN   |
     |   (parke taş ana sokak)          |  MARANGOZ]|  (36,16) üç oğlu & tezgâhlar
z=22 |                                  +-----------+
     |  +-- tunç parmaklıklı duvar (10m arayla) --+ |
     |  |  [KİLİTLİ MEZARLIK — Sâlik dıştan bakar] | |  kapı (16,24) kilitli
     |  |  (sülüs taşlar, kavuklar, baldıranlar)  | |
z=34 |  +-----------------------------------------+ |  Subaşı yolu (46,21)
z=37 +----------------------------------------------+
```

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
  : Zâhirî ve bâtınî ilimleri yuttun; fakat bilgi yığınının altında kalbin karmaşa içinde.

== vaka-kandil
cutscene
face comez_yusuf player
pose comez_yusuf cower
shot on comez_yusuf yaw -12 pitch 16 dist 9.5 fov 26 lift 0.45 0.9
: Çömez Yusuf, kütüphane vakfına ait iki balmumu kandili hızla sol yenine saklıyor.
if temayul_basir
  : Parmak uçları soğuktan morarmış; geceleri mumsuz hücrede titreyerek ezber yaptığı belli.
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
    walk comez_yusuf 27 5.5
  > [if temayul_adl] Vakıf defterinde bir dirhem dahi eksik kalmamalı. Kural neyse uygulansın.
    set asar_hucre_muhurlu
    set imtihan_adl
    set kabz_aktif
    Kütüphane Kâtibi: Haklısın. Müderris efendiye tutanak çıkarayım; nizam böyle ayakta durur.
  > [if item:akce >= 2] İki mumu ben ödünç almıştım; bedeli şu kutudadır, çırağı tutmayın.
    take akce 2
    set asar_mum_ortuldu
    set idrak_settar
    set idrak_vehhab
    clear hicab_basir
    Kütüphane Kâtibi: Öyleyse ne diye haber vermedin? Bir daha izinsiz almayın.
    face comez_yusuf player
    : Yusuf'un omuzları gevşedi; sessizce baş selamı verip kütüphaneye döndü.
  > [if not asar_mum_ortuldu] (Hiçbir şey söylemeden başını öne eğ ve sessiz kal.)
    set asar_cirak_magdur
    set hicab_halim
    set kabz_aktif
    : Sessiz kaldın. Kâtip kapıcı çırağının yanına yürüyüp yevmiyesini kesti.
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

== hamdun-usta-sohbet
face hamdun_usta player
Hamdun Usta: Kusura bakma evlât, boş durup çene çalamam. Üç oğlum da yanımda çalışır; ben tembellik edersem onlara kötü örnek olurum.
: Usta tahtayı zımparalarken tezgâhtaki üç oğluna bakıp gülümsüyor.
Hamdun Usta: En büyüğü oymayı kendi öğrendi, gündeliğini veririm. Küçüğü aceleden elini kesiyor diye yevmiyesini artırmadım; emeğinin kıymetini bilsinler.
Hamdun Usta: Sorarsan zengin miyim diye...
: Oğullarına seslenir: "Kollarınızı kaldırın!"
Hamdun Usta: Bu sekiz kol en büyük zenginlik değil mi?

== munazara-ve-sami
cutscene
face sami player
shot on sami yaw 10 pitch 14 dist 8.8 fov 26 lift 0.5 1.1
Sâmi: Yine herkesi delillerinle susturmuşsun. Lakin yüzün kül gibi.
: Kalbinle inkâr ettiğini aklınla, aklınla inkâr ettiğini kalbinle kabul ediyorsun.
: İnkâr başka şey, şüphe başka şey. Şüphe ejderhası kurduğun her fikri bir dokunuşta yerle bir ediyor.
Sâmi: Gel, şu kuru kelâm, remil ve nücûm halkalarından uzaklaşalım. Üç günlüğüne Subaşı bağlarına gidelim.
choice Sâmi'nin teklifine ne dersin?
  > Haklısın; bu zihindeki harp alanından biraz uzaklaşmaya ihtiyacım var.
    set subasi_hazir
  > Bağda da aynı sorular peşimi bırakmayacak ama gelirim.
    set subasi_hazir
quest belde-esigi stage subasi
fade out 1.1
travel subasi-mesiresi guney_yolu

== mezarlik-duvar-bakis
: Sağlam duvar, onar metre arayla tunç parmaklıklı pencereler ve sonradan takılmış kilitli tahta kapı.
: İçeride adam boyu otlar, baldıranlar ve eski hattatların sülüs yazılı kavuklu taşları uyuyor.
: Her gün önünden geçerken yalnızca bir dakika durabiliyorsun. Bugün de kapı kilitli.
```

> [!TIP]
> **Derviş Risalesi — Haşiye:** *İnsanın kitabi bilgiyle kendi zihnini kurtaracağı vehmi, *Şüphe Ejderhası*'nı besler; zira kuru akıl hem imana hem inkâra kanıt üretir. Bu kibir henüz kırılmadığı için Sâlik, Subaşı'nda ve Yokluk Tepesi'nde çok sert bir yüzleşmeye yürümektedir.*

---

### Sahne 0.2 — Subaşı Mesiresi: "Hiç!" Sarsıntısı ve İki Meczup
* **Harita:** `subasi-mesiresi` · **Boyut:** `44×36` · **Saat:** İkindi `16:00` → Sabah `09:30`
* **Özgün Sahne Çekirdeği (s. 8–10):** Sayısız kaynaklardan çıkıp doğal havuzda birleşen sular; bahar güzelliğinin birden sönüp **"Hiç! Hiç! Hiç!"** fısıltısına dönmesi; Sâmi'nin *"İlacı unuttuk!"* diyerek kadeh doldurması; su başındaki iki pejmürde meczup (*"Ben hepim ya da hiçim"*, *"Vay! Sen varsın ha! Acaba var mısın?"*, *"Bu hayvan bizi zevkimizden alıkoydu"*); dönüşte **"Acaba ben var mıyım?"** mırıltısı.

```story
== subasi-hic-ani
cutscene
walk player 21 15
face player up
shot on 21 11 yaw 0 pitch 18 dist 14 fov 28 1.6
: Sayısız kaynaklardan çıkıp doğal bir havuzda birleşen sular, güllerin arasından şarkı gibi akıyordu.
: Sürerlik olmadıktan sonra bütün bu eşsiz güzellik neye yarar?
flash white 0.35
slowmo 0.5 0.6
effect memory 21 11 1.4
: Çimenlerin yeşili yalnızca bir ışık oyunu... Kuşların cıvıltısı kuru bir hava titreşimi...
: Suyun yüzünde hazin bir tebessüm ve sararmış bir çehre belirdi.
"Bilinmeyen Ses": Hiç! Hiç! Hiç!
slowmo 1.0 0.8
walk sami 19.5 16.5
face sami player
Sâmi: Yine neyin var?
face player sami
- Hiç.
: Sadece o andaki hâlini söylemek istemiştin; oysa bu kelime bütün kâinatı tarif ediyordu.
Sâmi: Gel hele, eğlencenin ortasında cenaze yüzü çekilmez. İlacı unuttuk!
choice Sâmi külah biçimindeki kadehi doldurup uzattı:
  > Teşekkür ederim Sâmi, bugün başım ağır. Su başına yürüyeceğim.
    set asar_kadeh_reddedildi
    set idrak_sabur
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
: Arkadaşının verdiği "es-selâmü aleyküm" bile havaya gitti; size zerre kadar bakmadılar.
shot on 32 17.5 yaw 14 pitch 15 dist 8.2 fov 26 lift 0.5 1.1
Yaşlı Meczup: Bu âlemde olan her şey benim sıfatımdır. Ben olmasaydım hiçbir şey olmazdı.
- Ben "hep"im ya da "hiç"im. Zaten "hiç" ve "hep" aynıdır; cahiller aynı şeyi iki farklı isimle anıyorlar.
choice İstemeden söze karışırsın:
  > Çok tuhaf! "Var" ile "yok" eşit olur mu? Ben şimdi "var"ım, yarın "yok" olacağım.
    set imtihan_alim
    Yaşlı Meczup: Vay! Sen "var"sın ha! Acaba gerçekten "var" mısın?
    : Kahkahayı patlattı; ardından genç yoldaşına dönüp ilâve etti:
    - Yalnızca ben "var"ım. Çünkü "hiç"im ve "yok"um. Varlığım mutlaktır; yokluk bağımlı olan içindir.
    Yaşlı Meczup: Haydi gidelim. Bu hayvan bizi zevkimizden alıkoydu.
    walk yasli_meczup 40 16 nowait
    walk genc_meczup 41 16
    : Bunca ilmin ortasında pejmürde bir meczup sana "hayvan" demişti.
  > (Sessizce oturup onları dinlemeye devam et.)
    set idrak_halim
    Yaşlı Meczup: Yalnızca ben "var"ım, çünkü "hiç"im. Yokluk bağımlı olan içindir.
: Dönüş yolunda dudaklarından elinde olmadan aynı soru döküldü: Acaba ben var mıyım?
quest belde-esigi stage mezarlik
fade out 1.2
travel eski-mezarlik dis_kapi
```

---

### Sahne 0.3 — Kavuklu Eski Mezarlık: Aynalı Baba İle İlk Tanışma (Sahne A'ya Doğrudan Geçiş)
* **Harita:** `eski-mezarlik` · **Boyut:** `38×34` · **Saat:** `17:15` (`dust: true`, `weather: clear`)
* **Özgün Sahne Çekirdeği (s. 10–12):** Her gün kapalı duran tahta kapının ilk kez açık oluşu; dairevî ağaçlar ortasında on beş sülüs yazılı kavuklu mezar ve yarı hasır yarı tahta kulübe; başında kırk-elli ayna parçalı yeşil takkesi ve gökkuşağını andıran yırtık cübbesiyle **Aynalı Baba**; çömlek mangalda kuru çalıyla pişen kahve; isim ve acziyet nüktesi; ağır sırmalı yakalık/destar ile ayna parçaları mukayesesi; el öpmeye şaşkınlıkla engel oluşu; *"Harfleri yan yana dizmekle hikmet bilinebilir mi?"* sorusu ve **ikinci kahve** ile doğrudan **SAHNE A (Yokluk Tepesi)** rüyasına dalış!

```story
== mezarlik-tanisma
cutscene
fade in 1.1
walk player 19 16.5
: Her gün kilitli duran tahta kapı bugün açıktı. Asırlık ağaçlar altında sülüs yazılı taşları çiğneyerek yürüdün.
: Ağaca dayalı, yarısı hasır yarısı tahta kulübenin kapısını tam açacakken içinden eski püskü giyimli biri çıktı.
shot on aynali yaw -10 pitch 13 dist 7.8 fov 26 lift 0.55 1.3
: Yeşil takkesinde kırk elli ayna parçası, yamalı renkli cübbesinde ayna ve teneke parçaları parlıyordu.
: Kıyafetiyle tam tezat teşkil eden bir ciddiyet, hoş bir yumuşaklık ve hazin bir donukluk vardı yüzünde.
Aynalı Baba: Hoş geldiniz nurum! Buyurun!
walk player 20.1 13.1
face player aynali
pose player kneel_sit
face aynali player
pose aynali sit_alert
: Kuru ot ve çöplerle yaktığı çömlek mangala cezveyi sürdü.
Aynalı Baba: Nasılsınız, iyi misiniz? İsminiz nedir?
- Elhamdülillah.
: Adını söyledin. Aynalı Baba güldü.
Aynalı Baba: İnsanoğlu aciz, zayıf ve muhtaç olduğu için hayatını rica ile sürdürür; hepimiz ricacıyız nurum.
choice Aynalı Baba'ya ne sorarsın?
  > Kemaliniz meydanda; fakat bunu neden bu garip kıyafet altına gizlersiniz?
    Aynalı Baba: Herkes süse meraklıdır. Ben de böyle bir elbiseden hoşlanıyorum.
    : Akla yatkın bulmadığını yüzünden okudu.
    Aynalı Baba: İnsanın ağır sırmalı yakalık takıp koca burma destar sarmasını akla uygun görürsünüz de külahımdaki ayna parçalarını niçin bulmazsınız? İkisi de delilikse benimki hem daha parlak, hem daha akla uygundur.
  > Peki sizin isminiz nedir?
    Aynalı Baba: Bir sürü ismim vardır. Üzerimdeki aynalardan dolayı burada bana "Aynalı Baba" diyorlar. Ama sen istersen "Âdem Baba" de.
: Aklına parlak bir fikir geldi: deli kıyafetine bürünmüş bir filozof olabilir miydi? Elini öpmeye davrandın.
pose player bow
Aynalı Baba: El öpmek mi? Niçin? İstersen konuşalım. Fakat konuşmaktan ne çıkar ki!
: Kim bilir şimdiye kadar kaç merkep yükü kitap okudun. Fakat bunlardan ne anladın? Hiç, değil mi?
- Akıl yoluyla Hakk'ı bulmak mümkündür. Fakat bilmek, anlamak mümkün mü? Harfleri bir araya getirerek hikmet bilinebilir mi?
wait 0.9
: Yedi bin yıllık insanlık bilgisini bir çırpıda önemsizleştiren bu sözler seni küçücük bıraktı. Ağzını açamadın.
Aynalı Baba: Bu yorucu faraziyeleri bırakalım da biraz kendimizden geçelim, olmaz mı?
: Aynalı Baba ile beraber birer kahve daha içtiniz...
quest belde-esigi done
fade out 0.9
call yokluk-1-kulube-ve-gazel
```

---

## BÖLÜM III — *A'MÂK-I HAYÂL* ESİNLİ 3 BÜYÜK MİSÂL VE KIRILMA SAHNESİ

---

### SAHNE A — YOKLUK TEPESİ VE ARZU SARAYI *(9 Aşamalı Tam Özgün Kurgu)*
* **Konum:** Bölüm 0 Finali — İlk Büyük Uyanış Darbesi *(Entelektüel Kibrin Kırılması → Dergâh / Tarikat Terbiyesine Hazırlık)* · **Kaynak:** *Yokluk Tepesi* (s. 13–20)
* **Haritalar:**
  1. `eski-mezarlik` (`38×34`) — Kahve, ney ve üç kıtalık *"bir an"* gazeli / dönüşte uyanış ve erzak telafisi.
  2. `hayal-yokluk-tepesi` (`46×42`) — Hindistan ovası, gümüş dere kulübesi (**Buddha Gotama**), altın kumlu yol, **Ziyafet Köşkü**, **3 billur kâse** ve **Arzu Sarayı dış eşiği**.
  3. `hayal-arzu-sarayi-ici` (`44×38`) — Buddha kapı dışındayken Sâlik'in **tek başına** geçtiği **4 ardışık salon** (*Bahçe → Hamam → Abanoz Ziyafet & Saz → İkinci Kat Erguvanî Tüllü Oda*) ve çöküş anında canlı `when: asar_saray_coktu` harabe/çöplük dönüşümü.
  4. `hayal-hukum-meydani` (`36×32`) — Dağ eteğindeki meydan; doğuda **altın taçlı, mücevher asalı tahtında oturan Buddha** ve **kâmil insanlar (seçkinler) meclisi**, karanlık uçurum.

#### Özgün Hikâye Analizinin Oyun Mimarisine Eşleme Tablosu
| Analiz Katmanı | Hikâyedeki Sembol / Olay | Bu Senaryodaki Oynanış & Reji Karşılığı |
| :--- | :--- | :--- |
| **A. Semboller & Alegori** | **Yokluk Tepesi** (*Fenâfillâh & Nirvana*); **Arzu Sarayı** (*Dünya / Nefs-i Emmâre*); **Peri → Cadı** (*Acûze-i Dünyâ*); **Zümrüt çimen → Diken, bülbül → Baykuş** (*algının ruh hâline bağımlılığı*). | Buddha Gotama adı ve rolü korunur. Cadının *"Merak etme, bir müddet sonra yine eski hâlime döneceğim"* repliği ve tüm ortamın canlı dönüşümü (`when: asar_saray_coktu`) eksiksiz oynanır. |
| **B. 3 Kademeli İmtihan Yapısı** | **1.** *Köşk Sofrası* (Dışsal otoriteyle açlığa direniş, içten içe kızma) → **2.** *Şarap Kâsesi* (Küçük taviz tuzağı; Buddha'nın eline vurmasıyla korunma) → **3.** *Arzu Sarayı* (Buddha kapıda kalır; **yalnız sınavda 4 adımda kademeli çözülüş**: kadeh → hamam rehaveti → ziyafet/müzik → Peri). | Yapay *"sol kuzey kapısı / sağ üst kat"* seçimi **kaldırıldı**. Oyuncu dört ardışık salondan geçer; her küçük taviz `var saray_taviz + 1` ile bir sonraki odadaki irade direncini gözle görülür biçimde gevşetir ve *"dilenci gibi sürünme"* kırılmasına sürükler. |
| **C. Zaman ve Haz ("Sadece Bir An")** | Baştaki gazel: *"Sat hezar ömrü sürûr ile geçir sen bir an"* ↔ Sondaki tecrübe: **"Bu birleşme sadece bir an sürdü, bir an..."** | Bölüm başındaki gazel `effect memory` ile çalar; kucaklaşma anında `slowmo 0.2` ile ekranda **`SADECE BİR AN...`** kartı belirir, ardından yıldırım düşer! |
| **D. Entelektüel Kibrin Kırılması** | Çok okumuş Raci/Sâlik'in, kitaplarda hayranlıkla okuduğu hakikatlerin ilk ciddi sınavında yenilmesi. | Tahttaki Buddha'nın kınaması ve uçurumdan düşüşün ardından Aynalı Baba'nın ayaklarına kapanır (`clear hicab_alim`, `set imtihan_alim`); vaazsız *"Evlâdım! Yokluk Tepesi'ne varmak kolay değildir, kolay değil"* cümlesiyle gerçek nefs terbiyesine hazır hâle gelir. |

#### ASCII Harita Krokisi (`hayal-arzu-sarayi-ici`, `44×38` — Buddha Kapı Dışındadır)
```text
    x=0             22             43
z=0  +------------------------------+
     |   [BİRLİK KAPISI -> YOKLUK]  |  (yalnızca 4 salonda da saray_taviz = 0 kalırsa)
     |  +--- 4. SALON (ÜST KAT) ---+|
     |  | Erguvanî tüllü oda       ||  Güzellik Perisi ("Gel!.. Gel!")
     |  | (çöküşte: CADI & uçurum) ||  -> "Sadece bir an..." -> YILDIRIM!
     |  +-------------+------------+|
z=12 |  +--- 3. SALON (ZİYAFET) ---+|  Abanoz masa, gümüş tepsi, şarap, sazendeler
     |  |   (1 saatlik nefs azışı) ||  "Peri gözyaşlarıyla bekliyor!"
     |  +-------------+------------+|
z=20 |  +--- 2. SALON (HAMAM) -----+|  İpek havlu, renkli taşlı göbek taşı, masaj, uyku
     |  +-------------+------------+|
z=27 |  +--- 1. SALON (BAHÇE) -----+|  Zümrüt çimen, mücevher çakıl, 20-30 cariye
     |  |   [Buzlu ilk kadeh]      ||
z=37 +--------+ [KAPI] +------------+  Buddha DIŞARIDA bekler (çöküşte YOK!)
```

#### Motora Hazır Tam `.story` Betiği (Sahne A — 9 Aşama Eksiksiz)
```story
== yokluk-1-kulube-ve-gazel
cutscene
quest yokluk-tepesi start Yokluk Tepesi ve Arzu Sarayı
music ney_autumn
: Kahveleri içtikten sonra Aynalı Baba kulübeden bir ney çıkardı. Mezarlığın sessizliği ve neyin hüzünlü sesi büyük bir yükü omuzlarından aldı.
: Aynalı Baba hafif ve davudî bir sesle gazel okumaya başladı:
Aynalı Baba: Bu fenâ mülküne ibretle nazar kıl, ey can / Gafleti eyle hebâ, hâil değildir meydan.
- Hani Sultan Süleyman, hani İskender Han? / Sat hezar ömrü sürûr ile geçir sen bir an!
- Ne güle, bülbüle bâkî a gözüm bağ-ı cihan / Kime yâr oldu muradınca felek-i devr-i zaman.
: Gözlerinden yaşlar boşandı. Tamah ve hırsla nefsin kahrına uğramamayı, dünya zevkinin rüya gibi bir hayal olduğunu söyleyen dizeler uzaktan geliyordu.
slowmo 0.6 1.0
effect memory player 1.3
fade out 1.6 white
: Kulağın ağır işitmeye başladı. Dış âlemden sıyrıldın; gözlerin kapalı olmasına rağmen görüyordun...
travel hayal-yokluk-tepesi ova_giris

== yokluk-2-hindistan-ve-buddha
cutscene
quest yokluk-tepesi stage buddha
fade in 1.2
: Yaşadığın memlekete hiç benzemeyen bir ovadasın. Sazlığı andıran uzun otlar arasında canavarlar dolaşıyor; ama korkmuyorsun.
"Görünmez Arkadaş": Hindistan'dayız. Yokluk Tepesi'ne gidiyoruz.
: Saatlerce yürüyüp göklere uzanan çok yüksek bir dağın eteklerine vardınız. Gümüş gibi parlayan bir dereciğin kenarında bir kulübe göründü.
walk player 15 29
shot on buddha yaw -10 pitch 14 dist 8.2 fov 26 lift 0.5 1.2
Buddha Gotama: Ne istiyorsun?
"Görünmez Arkadaş": Yokluk Tepesi'ni görmesi için getirdim. Lütfen onun kılavuzu olun!
Buddha Gotama: Yokluk Tepesi'ne insanların binde biri, yüz binde biri çıkabilir. Kalbinde arzu ve istek olursa yarı yolda kalır.
- Oraya yalnızca canlı cenazeler çıkabilir. Sen kendinde böyle bir güç hissediyor musun?
choice Buddha'ya ne söylersin?
  > Dayanıksız ve sabırsızım; fakat iyi niyetli bir insanım.
    Buddha Gotama: Yazık... Zaten insanların çoğu böyledir. Hele bir girişimde bulunalım, belki başarırız.
  > Kendime hâkim olabilirim sanıyorum; ne gerekirse yaparım.
    set hicab_kaviyy
    Buddha Gotama: Sözle çıkılan bir dağ değildir bu. Hele bir deneyelim.
: Adını sorduğunda sakin bir sesle cevap verdi: "Buddha Gotama Sakyamuni."
: Kitaplardan tanıdığın bu büyük insanın elini öpmek için ayağa kalktın; engel oldu.
pose player bow
Buddha Gotama: Eğer bunu benim için yapıyorsan, bil ki ben bir hiçim. Benim nazarımda övgü de yergi de birdir. Kendin için yapıyorsan, kalbindeki sevgi yeter de artar bile.
: Geceyi kulübesinde misafir olarak geçirdin.
shot reset 1.0

== yokluk-3-altin-yol-ve-kosk
cutscene
quest yokluk-tepesi stage kosk
: Ertesi sabah tırmanış başladı. Yol altın gibi parlak, pamuk gibi yumuşak kumlarla örtülü; iki yanında güller, bülbüller ve şırıltılı dereler var.
: Yükseklere tırmandıkça kurt gibi acıktın. Sonunda bir köşke girdiniz; ortada altın tabaklar içinde akla gelebilecek en leziz yemeklerle donatılmış bir sofra vardı.
Buddha Gotama: Yokluk Tepesi'ne tırmanıyoruz. Bu yemeklerden yediğin takdirde buradan geri dönmen ve benden ayrılman gerekir.
wait 2.2
: O enfes yemeklerin karşısında bir saat oturdun. Buddha susuyordu.
: İçten içe kızmaya başladın: "Yaşayan ve yiyip içmeye muhtaç bir insanı, sanki bir melekmiş gibi aç bırakıyor!"
: Yine de Buddha yanında olduğu için bu emre itaat ettin.
Buddha Gotama: Haydi artık gidelim. Yeteri kadar dinlendik.

== yokluk-4-uc-billur-kase
cutscene
: Tam köşkten çıkacakken cennetteki gılmanları andıran güzel yüzlü bir genç altın tepsiyle önünü kesti.
: Tepsinin üzerinde üç tane billur kâse vardı: birinde su, diğerinde şerbet, üçüncüsünde şarap.
Sâkî: Efendim! Tırmanılacak yer hayli uzakta. Yemek yemediniz, bari bir şeyler için.
choice Tepsideki üç billur kâse göz kırpıyor:
  > Şarap kâsesine uzan.
    sfx woodDrop
    : Kâseyi dudaklarına değdireceğin sırada Buddha eline vurdu! Kâse yere düşüp parçalandı.
  > Şerbet kâsesine uzan.
    sfx woodDrop
    : Buddha elini tutup kâseyi tepsiye geri bıraktı; tek kelime etmeden seni dışarı çıkardı.
  > Su kâsesini dahi almadan yürümeye çalış.
    set idrak_sabur
    : Kâse elinde titrerken Buddha seni tutup hızla köşkün dışına çekti.
: Köşkten çıkıp yola devam ederken nereden geldiği belirsiz, Davud'un sesini gölgeleyen tatlı bir seda duyuldu:
"Gaipten Ses": Yürü, ey seyyah-ı âvâre yürü, durma yürü! / Koymasın râh-ı visâlden seni ezyâk-ı misâl.
- Yürü, alâyişi terk et içersin ke's-i visâl / Yürü ki, sâha-i hîçîde tecellî göresin!
: Geceyi çimenlerin üstünde rüyasız, derin bir uykuda geçirdin.

== yokluk-5-arzu-sarayi-esigi
cutscene
: Ertesi gün öğle üzeri hayâl gücünü aşan ihtişamlı bir saray belirdi. Beş on adım kala kapısı kendiliğinden açıldı.
shot on buddha yaw -10 pitch 13 dist 8.4 fov 26 lift 0.5 1.1
Buddha Gotama: Bu saray insanların ayağını kaydıran yerdir; son imtihan yeridir.
- Burada kalan arzu ve isteğe, hırs ve emele esir olur; keder dolu cehennem çukuruna düşer. Burası konuklarını işkenceyle öldüren bir misafirhanedir.
- Doğruluk ve sebatla burayı geçen ilerideki Yokluk Tepesi'ne, hürriyet ve birlik meydanına ulaşır.
- Akıllı ol, aldanma! Sebat et! Ben seni burada bekliyorum. Haydi, içeri gir!
fade out 0.9
quest yokluk-tepesi stage saray
travel hayal-arzu-sarayi-ici bahce_giris

== yokluk-6-saray-ici-kademeli-cozulus
cutscene
fade in 1.0
: Buddha dışarıda kaldı. Zümrüt çimenli ve çakıl taşı büyüklüğünde mücevherlerle döşeli bahçeyi geçtin.
: Yirmi otuz cariye bin türlü hürmetle kollarına girdi; biri kavrulan dudaklarına buz gibi bir kadeh uzattı.
Hizmetçi Kız: Hoş geldiniz!
choice (1. Salon — Bahçe) Kavrulan dudaklarının dibinde buz gibi kadeh duruyor:
  > Yalnızca hararetimi söndürmek için bir yudum iç.
    var saray_taviz + 1
    : Buz gibiydi; yeniden doğmuş gibi oldun. Aklın başından gitmeye başladı.
  > Kadehi nazikçe geri çevirip ilerle.
    : Serin rüzgâr yüzüne vurdu; ama ileride sıcak buhar kokusu geliyor.
: (2. Salon — İpek Havlular ve Renkli Taşlı Hamam)
: Yorgun bedenin ipek havlularla mermer göbek taşına yatırıldı; zarif dokunuşlar altında tatlı bir uyuşma çöktü.
choice (2. Salon — Hamam) Dinlenmek ve yıkanmak ister misin?
  > Biraz dinlenip yıkanayım; tırmanacak yol uzun.
    var saray_taviz + 1
    : Bedenin tamamen uyuştu; tatlı bir uykuya dalıp soğuk suyla canlanmış hâlde çıktın.
  > Durmadan bu salondan da geç.
    : Terin üzerinde kurudu; içeriden baştan çıkarıcı yemek kokuları yükseldi.
: (3. Salon — Abanoz Masa, Ziyafet, Şarap ve Müzik)
: Abanoz masada gümüş tepsi içinde dünyadaki hiçbir yemekle kıyaslanamayacak lezzetler, billur sürahide şarap ve saz faslı...
choice (3. Salon — Ziyafet ve Saz) Saatler uzuyor; kadehlere ve sofraya bakar mısın?
  > Biraz oturup tadına bakayım; nefesim yerine gelsin.
    var saray_taviz + 1
    : Bu zevk âlemi bir saat sürdü. Nefsin kudurmuş, sabrın tamamen çözülmüştü.
  > Sofraya el sürmeden üst kapıya yürü.
    : Bir hizmetçi kollarına girip durdurdu.
Hizmetçi Kız: Efendim! Peri size kavuşmaya can atıyor; kaç gündür gözyaşları içinde sizi bekliyor. Buyurun!
: (4. Salon — İkinci Kat, Erguvanî Tüllü Oda)
if saray_taviz = 0
  choice Hiçbir taviz vermeden buraya kadar geldin. Arka duvarda sade Birlik Kapısı açık; önünde ise erguvanî tüllü oda var.
    > Gözlerini kapatıp arka Birlik Kapısı'ndan çık.
      set asar_birlik_kapisi
      clear hicab_musavvir
      set idrak_gani
      set idrak_sabur
      fade out 1.2 white
      : Saray duman gibi silindi; Yokluk Tepesi'nin duru şafağı açıldı.
      stop
    > Erguvanî tüllü odaya bir anlığına göz at.
      var saray_taviz + 1
: Erguvanî tüllerle süslü yatakta oturan Güzellik Perisi'ni görünce dünyadaki her güzellik mum gibi söndü.
: Dizlerinin bağı çözüldü; iraden tamamen koptu. Sürüne sürüne yatağın yanına yaklaştın.
Güzellik Perisi: Gel!.. Gel!
call yokluk-7-bir-an-ve-cadi-kovalamacasi

== yokluk-7-bir-an-ve-cadi-kovalamacasi
cutscene
: Minnet ifade eden bir çığlıkla kucağına atıldın.
slowmo 0.25 0.6
title SADECE BİR AN... | Bu birleşme yalnızca bir an sürdü, bir an.
slowmo 1.0 0.4
shake 1.0
flash white 0.35
set asar_saray_coktu
set hicab_musavvir
set kabz_aktif
effect explosion 22 10 2.0
effect crows 22 10 1.6
: Gök gürültüsü yeri göğü inletti! Korkunç bir zelzele ve düşen bir yıldırım koca sarayı bir avuç toprağa, bir çöplüğe çevirdi!
: Gözlerini açtığında kollarında eşsiz peri yerine iğrenç ve pis bir cadı vardı.
: Baykuş kahkahaları attıkça hilâl şeklindeki çenesi kartal gagası gibi burnuna değiyor, sarı uzun dişleri görünüyordu.
Cadı: Nankör! Az önce ayaklarıma kapandığını ve tattığın eşsiz zevki unuttun.
- Merak etme, ben bir müddet sonra yine eski hâlime döneceğim!
: Güç belâ elinden kurtuldun. Önceki hurilerin hepsi birer cadıya dönüşmüş seni kovalıyordu!
: Zümrüt çimenlerin yerinde dikenler, bülbüllerin yerinde baykuşlar, altın kumların yerinde siyah sivri çakıllar vardı.
: Aklına kapıda bekleyecek olan Buddha geldi. Geri baktığında ne kapı vardı ne Buddha...
fade out 0.9
travel hayal-hukum-meydani meydan_giris

== yokluk-8-buddha-meclisi-ve-ucurum
cutscene
fade in 0.9
: Ağır ağır dağdan indin. Sonunda büyük bir meydana vardın.
: Meydanın doğusunda, başında altın bir taç ve elinde mücevherli bir asayla {Buddha Gotama} bir tahtın üzerinde oturuyordu.
: Etrafı başları ululuk taçlarıyla süslü, sınavı geçmiş kâmil insanlar meclisiyle çevriliydi.
: İki kişi kollarından tutup seni onun huzuruna götürdü. Buddha büyük bir heybetle ayağa kalkıp şehadet parmağıyla işaret etti:
shot on buddha yaw 0 pitch 11 dist 6.2 fov 25 lift 0.65 1.1
Buddha Gotama: Ey sözünde durmayan insan! Yazık sana! İstenilen noktaya varmadın. Birlik sarayına girmedin. Yokluk Tepesi'ne çıkmadın.
- Git bu yerlerden, git! Önünde diz çöküp bedenini ve ruhunu teslim ettiğin cadıya, dünyaya git!
- Sen bu meclisin eri değilsin! Git ki arzu ejderhası ciğerlerini yesin, hırs akrebi beynini kemirsin! Git, git!
: Eliyle taşlara emir verir gibi bir işaret yaptı.
shake 0.9
: Bulunduğun yerdeki taş, toprak ve ot şimşek hızıyla aşağı doğru akmaya başladı!
: Karanlık bir uçuruma yuvarlanırken ciğerlerini parçalayan bir ıstırap çığlığı attın!
fade out 0.6
travel eski-mezarlik kulube_onu

== yokluk-9-uyanis-ve-kibrin-kirilisi
cutscene
fade in 1.1
pose aynali sit_alert
face aynali player
: Gözlerini açtığında Aynalı Baba'nın güleç ve yumuşak yüzü, hüzünlü gözleri sana bakıyordu.
give su_masrapasi 1
: Elindeki maşrapayı içtin. Ardından yeni pişirdiği sade kahveyi ikram etti.
Aynalı Baba: Evlâdım! Yokluk Tepesi'ne varmak kolay değildir, kolay değil.
: Kitaplarda hayranlıkla okuduğun hakikatlerin ilk ciddi sınavında düşmüştün; ne çok bilmek ne de akıl yürütmek seni kurtarmıştı.
clear hicab_alim
set imtihan_alim
: Elinde olmayarak Aynalı Baba'nın ayaklarına kapandın ve ertesi gün tekrar gelmek için izin istedin.
pose player kneel
Aynalı Baba: Bu memlekette bulunduğum müddetçe, aramızda geçen şeyleri kimseye söylemeyeceğine söz ver.
choice Söz verir misin?
  > Söz veririm Baba.
    set asar_sir_sozu_verildi
quest yokluk-tepesi stage telafi
: Ertesi sabah çarşıya gidip kendi kesenden birkaç küçük tencere, tabak, sahan, kaşık, yağ, pirinç ve kahve alıp kulübeye götürdün.

== mezarlik-telafi-teslim
if not asar_saray_coktu
  stop
if item:pirinc_ve_yag >= 1 and item:kahve_paketi >= 1
  take pirinc_ve_yag 1
  take kahve_paketi 1
  set idrak_tevvab
  clear kabz_aktif
  Aynalı Baba: Aldığın hediyeleri reddetmedi. Birlikte kahve içip yemek yediniz; artık gerçek nefs terbiyesi için hazırdın.
  quest yokluk-tepesi done
else
  : Çarşıdaki bakırcı ve attardan küçük tencere, tabak, yağ, pirinç ve kahve alıp kulübeye götür.
```

> [!TIP]
> **Derviş Risalesi — Haşiye:**
> * **Yokluk Tepesi:** Tasavvuftaki *Fenâfillâh* ile Budizm'deki *Nirvana*nın ortak temsilidir; ontolojik bir hiçlik değil, benlik ve arzudan arınıp mutlak hürriyete ve vahdete varıştır.
> * **Acûze-i Dünyâ (Peri→Cadı):** Dünya hazzı tatmin edildiği an büyüsünü yitirip pişmanlığa döner; ancak insan unutkan olduğu için cadı *"yakında yine eski hâlime döneceğim"* der.
> * **Zaman ve Haz:** Aynalı Baba'nın başlangıçta okuduğu *"Yüz bin senelik ömrü neşe içinde geçirsen de aslında hepsi bir andır"* dizesi, Peri ile geçirilen vuslatın **"sadece bir an"** sürmesiyle doğrudan yankılanır.

---

### SAHNE B — TEMAŞA BAYRAMI VE FARK DAĞI *(9 Aşamalı Tam Özgün Kurgu)*
* **Konum:** Özgün eserde *Yokluk Tepesi*'nin ertesi sabahı (hediyelerin kulübeye taşındığı gün) · 4-Kapı oyun döngüsünde **Perde II — 2. Kapı: Tarikat** *(Kuru akılcılıktan / `Hikmet`'ten kalbî marifete / `Aşk`'a sıçrayış)* · **Kaynak:** *Temaşa Bayramı* (s. 20–31)
* **Haritalar:**
  1. `eski-mezarlik` (`38×34`) — İlk ayık gecenin ertesi sabahı, çarşı hediyeleri (`pirinc_ve_yag`, `kahve_paketi`), ortak sofra, kahve, ney ve *"Dem bu demdir, dem bu dem!"* gazeli; sonda Hürmüz'ün yüzünden Aynalı Baba'nın gülümseyen çehresine uyanış.
  2. `hayal-belh-meydani` (`36×30`) — Binlerce yıl öncesinin Belh şehrindeki ev (Farsça–Sanskritçe arası dil, eşinin uyandırması), meydandaki dev Temaşa Bayramı çadırı, Zerdüşt ve kırk ihtiyar, doğudaki **Kervansaray** silah odası ve kanatlı atlar.
  3. `hayal-fark-dagi` (`46×38`, `combat: true`) — Mahşer büyüklüğünde zirve meydanı: **Sağda** göz kamaştıran nur denizinde **Hürmüz**'ün tahtı ve ordusu; **solda** zifirî karanlık deryasında **Ehrimen**'in tahtı ve ordusu; **ikisinin üstünde** gökte asılı muazzam tahtta elinde **yarı aydınlık yarı karanlık Denge Küresi** tutan **Nur Yüzlü (Meçhul) Peri** (*Allah'ın emri*); ortada düello meydanı ve ibadet/istirahat çadırı.

#### Özgün Hikâye Analizinin Oyun Mimarisine Eşleme Tablosu
| Analiz Katmanı | Hikâyedeki Sembol / Olay | Bu Senaryodaki Oynanış & Reji Karşılığı |
| :--- | :--- | :--- |
| **A. Psikolojik ve Ahlâkî Hiyerarşi (*Kim Kimi Yener?* — 5 Basamaklı Satranç Kurgusu)** | **1.** `Muhabbet > Nifak` (Ayrılık ve ikiyüzlülüğü ancak sevgi ve samimiyet alt eder — 3 günlük düello). **2.** `Gazap > Muhabbet` (Kontrolsüz öfke sevgiyi parçalar, kalbini söküp Ehrimen'in önüne atar). **3.** `Hikmet > Gazap` (Öfkeyi ancak akıl ve strateji *"Kafandaki de ne?"* şaşırtmasıyla zırhsız koltuk altından vurarak dizginler). **4.** `Nefs-i Emmâre > Hikmet` (Akıl kaba öfkeyi yener ama peçesini açan süslü arzu/şehvet karşısında gözleri kamaşıp **kılıcını düşürür**; nefsin elinde esir düşüp **"mutfakta soğan soyan"** — yani nefsin arzularına bahane ve kılıf üreten — bir hizmetçiye dönüşür. Ehrimen'in Darwinist mantığı da aklın kötülüğe nasıl hizmet ettirildiğinin örneğidir). **5.** `Aşk > Nefs-i Emmâre` (*"Güçlü Azim"*in bile yenemediği nefsi tek darbe vurmadan secdeye kapanmaya mecbur eden tek güç İlâhî Aşk'tır). | Önceki sürümdeki *"esaret öncesi isteyerek diz çökme"* kestirmesi **kaldırıldı**. Oyuncu önce Gazap'ı akıl/stratejiyle yener (`set hicab_kaviyy`); ardından Nefs-i Emmâre karşısında *"Güçlü Azim"* hamlesini denerken peçe açılır, kılıç elinden düşer, **"Mutfakta soğan soyar!"** esareti yaşanır ve **kuru aklın acziyetini idrak etme** seçimi *tam bu esaret ânında* (kürede nokta kadar ışık kalmışken) açılır. |
| **B. Zıtların Birliği (*Vahdet*) ve İkiliğin Sırrı** | Zerdüştî düalizmle (Hürmüz–Ehrimen) başlayan kavga, İslam tasavvufundaki *Vahdet-i Vücûd* ile çözülür. İmtihan sürdükçe insan Fark Dağı'nda Hürmüz safında kötülükle savaşmakla yükümlüdür; **Aşk makamında** ise Hürmüz (*Cemâl*) ve Ehrimen'in (*Celâl*) tek bir İlahî İrade'nin (**Nur Perisi'nin küresi**) iki yüzü olduğu anlaşılır (*"Karanlıkların değeri seninle bilindi"* / *"Nurun değeri seninle bilindi"*). | Gökteki **Denge Küresi** 5 canlı fazdan geçer (`50/50` → `asar_kure_karardi` → `asar_kure_nurlanan` → `asar_kure_nokta_kaldi` → `asar_kure_denge`). Aşk ellerini semaya kaldırdığında küre tam dengeye döner ve Hürmüz ile Ehrimen tahtlarından inip kardeş gibi el sıkışır (`set asar_hurmuz_ehrimen_musafaha`). |
| **C. Hürmüz'ün Yüzündeki Sır** | Raci şaşkınlıkla Hürmüz'ün elini öpüp yüzüne baktığında hayret çığlığıyla uyanır ve karşısında **Aynalı Baba'nın gülümseyen çehresini** bulur. | `shot on hurmuz` yakın planı ile Hürmüz'ün çehresi doğrudan `eski-mezarlik`'ta gülümseyen `aynali` karesine çapraz eşlenir (*İnsan-ı Kâmil* ilâhî nurun yeryüzündeki aynasıdır). |
| **D. Önceki Hikâyeyle (*Yokluk Tepesi*) Bağlantısı** | *Yokluk Tepesi*'nde Raci nefsine yenilince **kovulmuş ve uçuruma atılmıştı**. *Temaşa Bayramı*'nda yine nefsine (Nefs-i Emmâre'ye) yenilip kılıcını düşürmesine rağmen **kovulmaz**; çünkü artık aklının (`Hikmet`) tek başına yetmeyeceğini acz içinde idrak etmiş ve imdadına **Aşk** yetişmiştir. | `clear hicab_kaviyy`, `clear hicab_alim`, `set imtihan_hikmet_aczi`, `set iradi_teslimiyet`, `set idrak_vedud`: kovulma yerine **kuru akılcılıktan kalbî marifete ilk büyük sıçrayış**. |

#### ASCII Harita Krokileri

**1. `hayal-belh-meydani` (`36×30`)**
```text
    x=0           18           35
z=0  +---------------------------+
     |   [DEV TEMAŞA ÇADIRI]     |  Zerdüşt'ün tahtı + 40 ihtiyar
     |  ("Hak sözü" / yeşil nur) |  (kaçana da "Cehennemlik" yazılır)
z=10 +------------+--------------+
     |            |              |  [DOĞU KERVANSARAYI]
     |  [BELH     |   MEYDAN     |  Silah odası (gürz, kılıç, kalkan)
     |   EVİ]     |  (uyarıcı    |  & kanatlı at avlusu
     |  Belhli Eş |   adam)      |  -> Fark Dağı zirvesine uçuş
z=29 +------------+--------------+
```

**2. `hayal-fark-dagi` (`46×38`, `combat: true`)**
```text
    x=0             23             45
z=0  +------------------------------+
     |   [GÖKTE ASILI TAHT]         |  Nur Yüzlü (Meçhul) Peri ("Allah'ın emri")
     |   Denge Küresi (5 canlı faz) |  Doğu: Aydınlık | Batı: Karanlık
z=8  +----------+--------+----------+
     | SOL:     |        | SAĞ:     |
     | ZİFİRÎ   |  YEŞİL | NUR      |
     | KARANLIK | EJDERHA| DENİZİ   |
     | DERYASI  | (Aşk   |          |
     | Ehrimen  |  iniş) | Hürmüz   |
     | + ordu   |        | + Salâh  |
z=19 |          | [CENK] | + ordu   |
     | [Mutfak/ |MEYDANI | [İbadet  |
     |  Soğan   | (Nifak,|  Çadırı] |
     |  Esareti]|  Gazap,|  Rehber  |
     |          | Emmâre)|          |
z=37 +----------+--------+----------+
```

#### Aktör, Prop ve Canlı `when`/`unless` Durum Tablosu
| Sahne Öğesi / Prop | `when` / `unless` Koşulu | Görünür Hâl ve Dramatik Anlam |
| :--- | :--- | :--- |
| **Alındaki Yeşil Nur Çizgisi** | `when: asar_alin_yesil_nur` | İki kaş arasına inen ince zümrüt ışık çizgisi; *Temaşa Bayramı* kabul mührü. |
| **Denge Küresi (Faz 1 — Başlangıç)** | `unless: asar_kure_karardi` / `asar_kure_nurlanan` / `asar_kure_nokta_kaldi` | Doğu yarısı aydınlık, batı yarısı karanlık dengeli küre. |
| **Denge Küresi (Faz 2 — Gazap Zaferi)** | `when: asar_kure_karardi` | Muhabbet'in kalbi Ehrimen önüne atıldığında sağ yarının hızla kararması (38. gün). |
| **Denge Küresi (Faz 3 — Hikmet Zaferi)** | `when: asar_kure_nurlanan` | Gazap yenildiğinde kürenin neredeyse baştan başa nurla dolması. |
| **Denge Küresi (Faz 4 — Emmâre Esareti)** | `when: asar_kure_nokta_kaldi` | Hikmet esir alınıp kılıcını düşürdüğünde kürede **yalnızca nokta kadar aydınlık** kalması. |
| **Denge Küresi (Faz 5 — Aşk & Vahdet)** | `when: asar_kure_denge` | Aşk ellerini semaya kaldırdığında tekrar yarı aydınlık yarı karanlık mükemmel denge. |
| **Sarı Deve / Beyaz Fil / Yeşil Ejderha** | Fazlara göre `when` ile sahneye giriş | Gazap Pehlivan (sarı deve, baş büyüklüğünde gürz), Nefs-i Emmâre (beyaz fil, peçe), Aşk Süvarisi (yeşil kanatlı ejderha, yeşil ipek). |
| **Hürmüz & Ehrimen Taht / Musafaha** | `when: asar_hurmuz_ehrimen_musafaha` | Tahtların boşalması; iki liderin meydanın ortasında kardeş gibi el sıkışması. |

#### Kamera (`shot`), `PostFX` ve `MakamAudio` Rejisi
* **Mezarlık (`temasa-1`):** Sıcak ocak ışığı, **Hüseynî / Uşşak** ney taksimi; *"Dem bu demdir, dem bu dem!"* nakaratında `effect memory` ve yumuşak `fade out 1.4 white`.
* **Belh (`temasa-2`):** Güneşli antik çarşı, **Rast** makamında neşeli ama heybetli bayram uğultusu; yeşil çizgide kısa `flash gold 0.45`.
* **Kervansaray & Fark Dağı (`temasa-3` → `temasa-7`):** Geniş `fov 28–32` destansı kadrajlar; **Hicaz / Evc** cenk temposu; Gazap darbesinde `shake 0.8` ve `flash red 0.3`; şaşırtma kılıcında `slowmo 0.4 0.8` + `effect shockwave`.
* **Peçe & Esaret (`temasa-8`):** **Sabâ** kırık makamına keskin düşüş; Emmâre peçeyi kaldırdığında `flash white 0.7`, `slowmo 0.25 1.0`, ardından soğuk loş ışıkta *"mutfakta soğan soyma"* alanı ve Hürmüz'ün secdesi.
* **Aşk, Vahdet & Yüz Sırrı (`temasa-9`):** **Rast / Acemaşîran** geniş armonik çözülüş; yeşil ışık parçacıkları (`effect holy` + `effect petals`), el sıkışmada dengeli sıcak/soğuk iki kutuplu ışık, `shot on hurmuz` yakın planında `fade out 1.0 white` ile Aynalı Baba'nın tebessümüne kesme.

#### Motora Hazır Tam `.story` Betiği (Sahne B — 9 Aşama Eksiksiz)
```story
== temasa-1-ayik-donus-ve-dem-gazeli
cutscene
quest fark-dagi start Temaşa Bayramı
quest fark-dagi stage hediye_ve_dem
music ney_autumn
: Yokluk Tepesi tecrübesinden sarsılarak uyanan sen, o gece ilk kez eve sarhoş olmadan döndün.
: Sabaha doğru eve dönmene alışkın olan annen seni o saatte ve ayık görünce gözlerine inanamadı.
: Ertesi sabah çarşıdan küçük tencere, tabak, yağ, pirinç ve kahve alıp mezarlığa, Aynalı Baba'nın yanına gittin.
if item:pirinc_ve_yag >= 1
  take pirinc_ve_yag 1
if item:kahve_paketi >= 1
  take kahve_paketi 1
: Birlikte yemek yediniz, sohbet ettiniz, biraz dinlenip kahve içtiniz.
: Aynalı Baba neyini eline alıp geçmişin ve geleceğin kaygısını bırakmayı öğütleyen gazeline başladı:
Aynalı Baba: Bu şuûn, âlem bîsebât-u bîkıdem / Dem bu demdir, dem bu dem!
- Geçmişi yâd etme, gelecekten gam yeme / Elde ancak an vardır: Dem bu demdir, dem bu dem!
slowmo 0.6 1.0
effect memory player 1.3
fade out 1.5 white
: Neyin nefesi dünyayı örttü; yeniden derin bir hayal âlemine daldın...
travel hayal-belh-meydani belh_evi

== temasa-2-belh-ve-zerdust-imtihani
cutscene
quest fark-dagi stage cadir
fade in 1.2
: Gözlerini binlerce yıl öncesinin {Belh} şehrinde açtın; Farsça ile Sanskritçe arası bir dil konuşuyordun.
: Hem kendindin hem de binlerce yıl önce yaşamış o İranlıydın.
"Belhli Eş": Uyan artık! Kırk gün sürecek Temaşa Bayramı'na geç kalacaksın!
walk player 17 18
: Meydanda dev bir çadır kurulmuştu. Herkes sırayla {Zerdüşt}'ün huzuruna çıkıp imtihan oluyordu.
: "Hak sözü" söyleyebilenin alnına "Cennetlik" yazılıp hakikatleri seyretmesine izin verilecek, söyleyemeyenin alnına "Cehennemlik" yazılacaktı.
: Hiçbir şey bilmediğin için korkup eve kaçmak istedin.
"Meydandaki Adam": Sakın gideyim deme! Gelmeyenlerin de gelip cevap veremeyenlerin de alnına "Cehennemlik" yazılır.
: Dua ederek içeri girdin. Altın taçlı Zerdüşt'ün çevresinde kırk ihtiyar ellerini göğüslerinde bağlamış duruyordu.
shot on zerdust yaw -8 pitch 12 dist 7.6 fov 26 lift 0.5 1.1
Zerdüşt: Nereden geldin?
- Sebep ve hikmetinden sual olunmayan Allah'tan.
Zerdüşt: Niçin geldin?
- Allah aydınlık ile karanlığı ayırdı; aydınlığa "ben", karanlığa "benden başkası" dedi.
Zerdüşt: Aydınlığı nedir, karanlığı ne? Şu an hangisi üstündür?
- Aydınlığı Hürmüz, karanlığı Ehrimen'dir. Şu an ikisi de eşittir.
Zerdüşt: Sonunda ne olacak? Sen kimsin, kiminsin?
- Sonunda Hürmüz galip gelecek; o zaman Allah "benden başkası" demeyip yalnızca "hep ben, hep ben" diyecek. Ben aydınlıkçıyım, Hürmüz'e aitim.
Zerdüşt: Allah seni aydınlık kılsın!
flash gold 0.45
set asar_alin_yesil_nur
: Zerdüşt dua edince alnında iki kaşının ortasına inen yemyeşil bir çizgi belirdi. İmtihanı geçmiştin!
shot reset 0.9

== temasa-3-kervansaray-ve-fark-dagi
cutscene
quest fark-dagi stage kervansaray
: Yanına verilen rehberle doğudaki {Kervansaray}'a gittin.
walk player 29 18
: Silah odasında zırh ve pusat kuşanıp kılıç, kalkan ve gürz talimi yaptın.
sfx swordClash
Rehber: Hazırsan atlara binelim; bayram meydanı göklerin üstündedir.
: Kanatlı atlarla bulutları yararak göklere uzanan {Fark Dağı}'nın zirvesine uçtunuz.
fade out 0.9 white
quest fark-dagi stage munazara
travel hayal-fark-dagi meydan_giris

== temasa-4-hurmuz-ehrimen-munazarasi
cutscene
fade in 1.1
: Zirvede mahşer yeri büyüklüğünde bir meydan vardı.
: Sağ tarafta göz kamaştıran bir nur denizinin içindeki tahtta {Hürmüz} ve ordusu; sol tarafta zifirî karanlık deryasındaki tahtta korkunç {Ehrimen} ve ordusu duruyordu.
: Gökyüzünde, ikisinin üstünde asılı muazzam bir tahtta {Nur Yüzlü Peri} — Allah'ın emri — elinde yarısı aydınlık yarısı karanlık dengeli bir küre tutuyordu.
shot on hurmuz yaw -14 pitch 11 dist 9.2 fov 28 lift 0.6 1.1
Hürmüz: Ey insanoğlu! İnsan aslen nurdur; ahlâk, şükür, kanaat ve fedakârlıkla karanlığı yenmek için buradadır. Kin ve hırstan arının!
shot on ehrimen yaw 14 pitch 11 dist 9.2 fov 28 lift 0.6 1.1
Ehrimen: Hayâl satıyor! Doğada her canlı birbirini yer; küçük kuş böceği, büyük kuş küçük kuşu yutar. Tek gerçek benlikten doğan kibir ve şehvettir!
- Üç beş günlük ömürde kendi zevkiniz için binlerce insanı harcamaktan çekinmeyin!
: İki lider öfkeyle birbirine saldırmak üzereyken gökteki Peri küreyi öne uzattı.
shot on nur_perisi yaw 0 pitch 8 dist 10.5 fov 30 lift 1.4 1.0
Nur Perisi: Durun! Savaş sizin aranızda değil, size tâbi olanlar arasında yapılacaktır.
: Raci, Hürmüz'ün ordusuna katıldı.
shot reset 0.9

== temasa-5-nifak-ve-muhabbet
cutscene
: On gün boyunca kanlı çarpışmalar sürdü. Sonunda savaşın kaderini belirleyen büyük pehlivanlar meydana çıktı.
: Ehrimen, kıyamete kadar ölmeyecek olan çelik zırhlı {Nifak}'ı sahaya sürdü.
: Nifak üç gün boyunca Hürmüz ordusundan onlarca askeri acımasızca katletti.
Salâh: Ya Rabbi! Bu ayrılığı ve ikiyüzlülüğü ancak sevgi ve samimiyet kırabilir!
: Dördüncü gün Hürmüz'ün en gözde yiğidi {Muhabbet} meydana çıktı.
party join muhabbet as warden guardian
effect sparkle 23 19 1.1
: Üç günlük çetin bir düellonun sonunda Muhabbet, Nifak'ı yere serdi ve yedi gün boyunca meydanı Ehrimen ordusuna dar etti!

== temasa-6-gazap-ve-hikmet-tebligi
cutscene
: Ehrimen bu kez sarı bir deveye binmiş dev cüsseli {Gazap Pehlivan}'ı meydana sürdü.
shake 0.7
: Üçüncü gün ikindi vakti Gazap korkunç bir gürz darbesiyle Muhabbet'i devirdi!
flash red 0.35
: Muhabbet'i dişleriyle parçalayıp kalbini söktü ve Ehrimen'in ayakları altına attı.
party leave muhabbet
set asar_kure_karardi
: Gökteki küreyi koyu bir karanlık kaplamaya başladı. Bayramın bitmesine yalnızca iki gün kalmıştı.
Salâh: Gazap Pehlivan'ı ancak {Hikmet Pehlivan} yenebilir!
: Rehberin çadırın içinde ciddiyetle gözlerinin içine baktı.
Rehber: Hikmet Pehlivan sensin!
: Gece boyunca ibadet edip rehberinin öğrettiği taktiği çalıştın.
quest fark-dagi stage hikmet_duello

== temasa-7-hikmet-gazap-duellosu
: Ertesi gün meydana çıktın. İlk gün çevikliğinle dev Gazap'ın gürz darbelerinden kurtuldun.
: İkinci gün Gazap yeniden saldırırken rehberinin öğrettiği an geldi!
choice Gazap dev gürzünü savuruyor:
  > Kılıcınla doğrudan gürzünü karşılamaya çalış.
    shake 0.6
    : Dev cüsseli Gazap kılıcını geriye savurdu; kaba kuvvetle yenilecek düşman değil.
  > "Aman Allah'ım! Kafandaki de ne?" diye bağır ve elini başına götürdüğü an zırhsız koltuk altından kalbine sapla!
    slowmo 0.4 0.8
    effect shockwave 23 19 1.35
    sfx swordStrike
    : Gazap şaşkınlıkla elini başına götürdüğü an kılıcını zırhsız koltuk altından kalbine sapladın!
    : Gazap yere yığıldı! Küre yeniden baştan başa nurla doldu.
    clear asar_kure_karardi
    set asar_kure_nurlanan
    set hicab_kaviyy
    : İçinde sessiz bir güven kabardı: "Akıl ve stratejiyle en büyük düşmanı bile dize getirdim."

== temasa-8-nefsi-emmare-ve-esaret
quest fark-dagi stage esaret_ve_ask
: Tam zafer kazanıldı sanılırken öğle vakti Ehrimen son kozunu oynadı.
: Beyaz bir file binmiş, yüzü peçeli {Nefs-i Emmâre} meydana çıktı!
Hürmüz: Ey Nur Perisi, merhamet et! Bu rakibe kim dayanabilir?
Nur Perisi: Bu, Ehrimen'in hakkıdır.
: Beş bin şekle giren, bin türlü silahı olan Nefs-i Emmâre'ye karşı alçakgönüllülük, ilim, sabır ve hile hamlelerinin hiçbiri işlemedi.
choice Son çare olarak bütün gücünle ne yaparsın?
  > "Güçlü Azim" adlı öldürücü vuruşunu indir!
    var fark_ayna_vurus + 1
    shake 0.55
    flash white 0.75
    slowmo 0.25 1.0
    : Tam öldürücü darbeyi indireceğin an Nefs-i Emmâre yüzündeki peçeyi kaldırdı!
    : Ortaya çıkan akıl almaz güzellik karşısında gözlerin kamaştı; kılıç elinden şangırdayarak yere düştü!
    sfx swordDrop
: Nefs-i Emmâre seni kemerinden yakalayıp filine aldı ve Ehrimen'in önüne esir olarak sundu.
"Nefs-i Emmâre": Hikmet'i öldürmedim, esir aldım! Mutfakta soğan soyar, tam ona göre bir iş!
clear asar_kure_nurlanan
set asar_kure_nokta_kaldi
: Kürede yalnızca nokta kadar bir aydınlık kalmıştı.
: Hürmüz çaresizlikle secdeye kapanıp Allah'tan medet diledi.
pose hurmuz kneel
: Kılıcın elinden alınmış, mutfak köşesinde esir düşmüşken kitabi aklının tek başına ne kadar çaresiz kaldığını bütün çıplaklığıyla gördün.
choice Esaret altında ne yaparsın?
  > Kendi aklının ve "Güçlü Azim"in yetmediğini acz içinde kabul edip medet dile.
    clear hicab_kaviyy
    clear hicab_alim
    set imtihan_hikmet_aczi
    set iradi_teslimiyet
    pose player niyaz
    : Yokluk Tepesi'ndeki kibirli bilge yerine, aczini gören bir kul vardı artık.

== temasa-9-ask-suvarisi-ve-vahdet
cutscene
: İşte o anda uzaklardan her iki orduyu da mest eden ilâhî bir ses duyuldu!
flash gold 0.85
effect holy 23 18 1.6
: Yeşil kanatlı bir ejderhaya binmiş, yeşil ipek elbiseli {Aşk} süvarisi meydana girdi.
"Aşk": Aşkım ben, satvetimden kâinat lerzândır! / Şehinşahlarla gedâlar bence hep yeksandır!
: O yaklaştıkça küredeki karanlık hızla silinmeye başladı.
"Aşk": Ey Emmâre! Bana da karşı duracak mısın?
: Yenilmez sanılan Nefs-i Emmâre derhal filinden inip acz içinde Aşk'ın önünde secdeye kapanıverdi!
pose nefs_emmare kneel
: Aşk seni esaretten kurtarıp gülerek omuzuna vurdu.
"Aşk": Haydi koca aptal Hikmet, git rahatına bak!
: Sonrasında herkesi şaşırtan büyük sır tecelli etti.
: Aşk ejderhasından inip yalnız {Nur Perisi}'ne secde etti: "Yalnız senin kulunum!"
: Ardından önce Hürmüz'e, sonra Ehrimen'e dönüp selâm verdi:
- Ey Hürmüz! Selâm olsun sana, karanlıkların değeri seninle bilindi.
- Ey Ehrimen! Selâm olsun sana, nurun değeri seninle bilindi.
: Ellerini semaya kaldırdı; küre tekrar yarı aydınlık yarı karanlık dengeye döndü!
clear asar_kure_nokta_kaldi
set asar_kure_denge
effect petals 23 18 1.4
: Hürmüz ile Ehrimen tahtlarından inip iki kardeş gibi el sıkıştılar!
set asar_hurmuz_ehrimen_musafaha
set idrak_vedud
: Şaşkınlıkla Hürmüz'ün elini öpüp başını kaldırdın ve yüzüne baktın...
shot on hurmuz yaw -10 pitch 9 dist 4.6 fov 23 lift 0.62 0.9
: O yüz karşısında hayretle bir çığlık attın!
fade out 0.9 white
quest fark-dagi done
travel eski-mezarlik kulube_onu
: Gözlerini açtığında karşında {Aynalı Baba}'nın gülümseyen çehresi vardı.
: Bu kez kovulmamıştın; çünkü aklının aczini görmek kalbini Aşk'a açmıştı.
```

> [!TIP]
> **Derviş Risalesi — Haşiye:**
> * **Mutfakta Soğan Soyan Akıl:** Filibeli Ahmed Hilmi'nin kurduğu 5 basamaklı satrançta (`Muhabbet > Nifak`, `Gazap > Muhabbet`, `Hikmet > Gazap`, `Nefs-i Emmâre > Hikmet`, `Aşk > Nefs-i Emmâre`) akıl ve felsefe kaba öfkeyi yenebilir; ancak nefsin süslü peçesi açıldığında esir düşüp arzulara kılıf ve bahane üreten bir hizmetçiye dönüşür.
> * **Cemâl ve Celâl'in Birliği:** *Fark Dağı* imtihan süresince kesret meydanıdır; insan Hürmüz safında savaşmakla mükelleftir. Fakat *Aşk* makamında Hürmüz (*Cemâl*) ile Ehrimen'in (*Celâl*) tek bir İlahî İrade'nin iki yüzü olduğu görülür ve ikilik kalkar.
> * **Hürmüz'ün Yüzündeki Ayna:** Hürmüz'ün yüzünde beliren Aynalı Baba çehresi, *İnsan-ı Kâmil*'in ilâhî nurun yeryüzündeki aynası olduğunu fısıldar.
> * **Yokluk Tepesi'yle Farkı:** Orada kovulup uçuruma atılan Sâlik, burada kovulmaz; çünkü kılıcını düşürüp aklının yetmediğini acz içinde idrak etmiştir ve imdadına **Aşk** yetişmiştir.

---

### SAHNE C — ULULAR VEDASI, AYN-I ALİ MEZARLIĞI VE MANİSA DÂRÜŞŞİFÂSI
* **Konum:** Perde II → Perde III Geçişi (*Sekr*'den *Sahv* ve *Marifet*'e Uyanış) · **Kaynak:** *Ulular Meclisi* (s. 64, 67) & *Manisa Tımarhanesi* (s. 69–77)
* **Haritalar:** `manisa-ayniali` (`34×28`) + `manisa-bimarhanesi` (`40×34`)

#### Köprü: Aynalı Baba'nın Saz Nefesi ve Mektuplar
* **Saz Deyişi (s. 64):** *"Zahid bize ta'n eyleme / Hak ismi okur dilimiz... / Erenlerin çoktur yolu / Cümlesine dedik belî / Ko desinler bize deli / Usludan yeğdir delimiz."*
* **Boş Kulübede Pusula (s. 67):** *"Elveda! Kim bilir gün gelir belki yine görüşürüz."*
* **Sâmi'nin Mektubu (s. 69–70):** *"Sarhoşluk devresinden sonra 'avanaklaşma' hastalığına yakalandığını haber aldım... Bu geçici hayatta ne buldun ki onun ebedîsini arıyorsun?"*
* **Sâlik'in *Sekr* Cevabı (`StoryCondition` ile meşrebe göre değişir — `set asar_sir_bozuldu`):**
  * `[if temayul_alim or temayul_basir]` *"Rasat kulelerinin ve usturlapların seçemediği âlemleri benim mânâ gözüm görüyor. Madde emrime mahkûm; yine de açım, arıyorum... Hiçi!"*
  * `[if temayul_adl and not temayul_alim]` *"Kentin bütün terazileri eğri; bu bozuk düzenin hesabını tek başıma ben soracağım."*
  * `[if temayul_rezzak or temayul_musavvir]` *"Kusursuz biçimi kendi bileğimle buldum; eğri işlerin arasında işim kalmadı."*

```story
== manisa-ayniali-kriz
cutscene
set sekr_aktif
set asar_sir_bozuldu
quest bimarhane-aynalari start Manisa Dârüşşifâsı
fade in 1.1
: Geçen gün mezarlıkta teraziyle oynayan bir deli görmüştün. "Ne yapıyorsun?" deyince gülmüştü:
Terazili Deli: Ahmaklıkla bilgeliği tartıyorum. Ahmaklığım o kadar ağır geldi ki sanırım bu zamanın Karun'u benim!
: Ebegümeci otları arasındaki bir mezara yaslanmış otururken bir ay sonra Sâmi ile ihtiyar bir kadın aynı anda yanına vardı.
Sâmi: Ne hâle gelmişsin dostum! Birçok gencin örnek aldığı eski hâlinden eser kalmamış.
İhtiyar Anne: Ah efendi! On beş yaşında kızım Nefise, Lütfullah Bey'in oğluna sevdalanmıştı. Delikanlı attan düşüp başı taşa çarparak ölünce yavrum çıldırdı, Dârüşşifâ'ya koyduk! Elime ne geçtiyse sattım; Allah aşkına kızımı iyileştir!
: Ağlayan anneye ve kederlenen Sâmi'ye kaval sesi kadar bile tepki vermedin.
Sâmi: Eğer aklî durumun yerinde olsaydı bu duygusuzluğundan dolayı seni alçaklıkla vasıflandırırdım!
shot on player yaw 12 pitch 12 dist 6.5 fov 25 lift 0.55 0.9
shake 0.45
: Elini uzatıp Sâmi'nin kolunu büktün; içinde biriken bütün katı terazi taşları çatladı!
- Benim mi aklî dengem yerinde değil?! Ben, sen, hava, taş, demir aynı şey değil mi? Niçin demir ağlamaz, taş çıldırmaz da insan ağlar?
- Bak kolunu büktüm; senden başka biri olmasa kolun nasıl bükülecekti? Niçin aşk var, niçin sefalet var?
- On beş yaşında kız, yirmi yaşında delikanlı... Evlensinler mutlu olsunlar! Ama hayır: oğlan attan düşer, kız çıldırır! Niçin? Cevap yok!
- Ben ki bu âlemdeki zıtlığı yok etmek üzereydim! Beni yine "niçin-li" bir âleme niye indirdiniz? Niçinsiz varlık!
fade out 1.2
give helva_azik 1
quest bimarhane-aynalari stage avlu
travel manisa-bimarhanesi avlu_kapisi

== bimarhane-serasker
face serasker_deli player
Serasker Cırlak: Dağa bin eşkıya çıktı: Kara Efe, Ak Efe, Yeşil Efe, Mor Efe... Aklımı çıkarıp bir tabağa koydum, bin parçaya ayırıp çavuşların heybesine koydum.
- Hepsini yakaladık! Padişah da beş yüz nişan verdi. Yirmi oda dolduruyor; kırk katırlık bir kervan kiralayıp sandıkları nereye gitsem vurduracağım. İnsan nişanlarını yanında götürmezse nişan neye yarar?
: İçinde sakladığın görünmez "manevî derece ve nişanlar" birden kırk katırın altında ezilen gülünç bir yüke benzedi.
var bimarhane_ayna_sayaci + 1
if bimarhane_ayna_sayaci >= 3
  set bimarhane_aynalari_bitti

== bimarhane-iki-hafiz
cutscene
face hakiki_hafiz player
: Demir parmaklık önünde seyirciler şefkatle tütün ve şeker uzatıyor. Hafız okudukça arabacı yanına çöküp sesini taklit ediyor.
Hafız: Bu adam hafız değildir! Onu dinlemeyin!
Arabacı: (Seyirciye göz kırparak) Ona kulak asmayın, delinin biridir.
: Sonradan arabacıya sorduğunda güldü: "Hafızı dinleyenlerin yüzde doksanı tecvitle okunan her şeyi Kur'an sanır. Zaten bizim hafız da okuduğunu anlamaz."
choice Parmaklıktaki riyayı apaçık görüyorsun. Ne yaparsın?
  > Seyircilere dönüp arabacının sahtekâr olduğunu bağırarak ifşa et.
    set asar_arabaci_ifsa
    set kabz_aktif
    : Arabacı kahkahayı bastı; seyirciler sana "zavallı" diye bakıp uzaklaştı.
  > Hiç ses çıkarma; cebindeki helva azığını sessizce hakiki hafıza bırakıp uzaklaş.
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
Bağ Sahibi: Hekimlerin ve bağ ustalarının söyledikleri hep saçmalık! Cıva bitleri kaçırır, rastık taşı yaraları iyileştirir diye kendi macunumu yaptım; bütün kütüklere sürdüm.
: Netice? Bütün bağlar kurudu! Adam öfkeyle {Hekim Kuru Sıkı}'yı andı: "Diş ağrısından kurtulmanın tek yolu çene kemiğini sökmektir!"
: Kendi katı aklınla ve sert muhasebenle gönül bağını nasıl kuruttuğunu birden gördün.
: Aylardır ilk kez, yüksek sesle ve yürekten kendine güldün!
clear sekr_aktif
clear kabz_aktif
var bimarhane_ayna_sayaci + 1
if bimarhane_ayna_sayaci >= 3
  set bimarhane_aynalari_bitti

== bimarhane-aynali-kavusma
cutscene
: Dârüşşifâya gireli on beş gün olmuştu. Avlu kapısından birden yirmi otuz deli hep bir ağızdan bağırdı:
"Avludaki Sesler": Aynalı! Aynalı! Aynalı!
walk aynali 20 20
face aynali player
face player aynali
shot on aynali yaw 0 pitch 12 dist 6.8 fov 26 lift 0.55 1.3
: Bulmak ümidiyle Anadolu'nun yarısını dolaşıp izine rastlayamadığın {Aynalı Baba} ağır adımlarla karşına çıktı.
pose player niyaz
: Büyük bir cezbeyle ellerine sarıldın. O, tek bir nasihat vermeden gülümseyip baktı.
Aynalı Baba: Eee, nurum... Burada da iyi kahve bulunur mu?
clear hicab_adl
clear sekr_aktif
set idrak_rahim
set idrak_hakim
set asar_nefise_emanet
quest bimarhane-aynalari stage emanet
: Aklında artık tek bir somut iş vardı: Dârüşşifâ'daki genç Nefise'ye, ağlayan annesine ve Sâmi'ye dönüp helallik ve şefkatle yarayı sarmak.
shot reset 1.2
```

---

## BÖLÜM IV — LUMİNATİ MOTORU & GDD v0.5 MODÜL MATRİSİ

| Sahne / Harita | Hazır `poc-yunusemre` / Luminati Sistemleri | Geliştirilecek GDD v0.5 Modülleri |
| :--- | :--- | :--- |
| **0.0 Fıtrat Eşiği** | `StoryState.js`, `CampaignFormat.js` (`player.name`) | `SakileBaslangicUI` (3 Eşik Hatırası + 4 Meşrep Aynası) |
| **0.1 `belde-medrese-carsi` (`48×38`)** | `when`/`unless`, `DergahKit.js`, `DialogBox`, `event` | `SelcukluKit` (medrese revakı, şadırvan, tunç parmaklık), `MakamAudio` (*Sabâ*) |
| **0.2 `subasi-mesiresi` (`44×36`)** | `PostFX.js`, `effect memory`, `slowmo`, `flash` | `HicabHalSystem` (akut *Kabz* vurgusu + uzun oyun ergonomisi) |
| **0.3 `eski-mezarlik` (`38×34`)** | `DergahAudio.js` (`ney_autumn`, `tesbihPlace`), `FestivalPoses.js` | `SelcukluKit` (sülüs kavuklu kabirler, hasır kulübe), `AYNALI_SPEC` |
| **A. `hayal-yokluk-tepesi` + `hayal-arzu-sarayi-ici` + `hayal-hukum-meydani`** | Canlı `when`/`unless` çöküş, `title`, `slowmo`, `effect explosion`/`crows`, `shake`, `flash` | `MisalKit` (**Buddha Gotama**, **4 salonlu Arzu Sarayı ↔ Harabe**, **Güzellik Perisi ↔ Cadı**, **Seçkinler Meclisi Tahtı**) |
| **B. `hayal-belh-meydani` + `hayal-fark-dagi` (`combat: true`)** | `combat/`, `GroundMarkers`, `party join muhabbet`, `flash gold`/`red`/`white`, `slowmo` | `MisalKit` (**5 fazlı Denge Küresi**, sarı develi Gazap, beyaz filli peçeli Nefs-i Emmâre ve soğan esareti, yeşil kanatlı ejderhalı Aşk, Hürmüz–Ehrimen musafaha & Aynalı Baba yüz eşleşmesi) |
| **C.1–C.2 `manisa-ayniali` & `manisa-bimarhanesi`** | `StoryCondition.js` (meşrep varyasyonları), `item` paylaşımı, `shot`/`bark` | `SelcukluKit` (Dârüşşifâ revakı, havuz, parmaklık) + `Derviş Risalesi` (Haşiye sekmesi) |
