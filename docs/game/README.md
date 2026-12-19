# Tam Oyun Tasarım Dokümanları (Game Design Documents)

> **Amaç.** `poc-yunusemre` prototipi ve Luminati (Three.js HD-2D) motoru temel alınarak geliştirilecek tam oyunun vizyon, ontolojik tasarım, mekanik şablon ve senaryo dokümanlarının merkezi dizini.
>
> **Hedef Kitle.** Yapımcılar, senaristler, oyun tasarımcıları, sanat/ses ekipleri, yazılım geliştiriciler ve AI ajanları.
>
> **İlgili Dokümanlar.** [Luminati Dokümantasyon Dizini](../README.md) · [Story Script Spesifikasyonu](../specs/STORY_SCRIPT.md) · [Campaign Format](../specs/CAMPAIGN_FORMAT.md)

---

## Doküman Yapısı

- **[tasavvuf_oyun_tasarim_sablonu.md](tasavvuf_oyun_tasarim_sablonu.md)** — **Ana Tasarım Şablonu (GDD v0.5):** Paydaş bilgilendirmesi, manevî vizyon, teolojik edep ve anlatı ilkeleri, edebî esin silsilesi, 4 Boyutlu Ontolojik Oyun Mimarisi (*Şâkile – Misâl – Ef'âl – Şehâdet*), puansız (riyasız) tezkiye sistemi, 4 Kapı 40 Makam omurgası, `poc-yunusemre` / Luminati motoru üzerine inşa edilecek 6 teknik modül ve **"Tersine FRP" tasarım zorlukları / çözüm matrisi (Bölüm VII)**.
- **`scenarios/`** — Bölüm ve sahne bazlı senaryo uygulamaları:
  - [salik_senaryo_bolum0_ve_amaki_hayal_sahneleri.md](scenarios/salik_senaryo_bolum0_ve_amaki_hayal_sahneleri.md) — **GDD v0.5 uyumlu Prodüksiyon Senaryo ve Sahne Rehberi:** Puansız niteliksel durum mimarisi (*Şâkile – Hicâb – İdrak – Âsâr*), Üç Eşik Hatırası, *A'mâk-ı Hayâl* uyarlamasıyla zenginleştirilmiş Bölüm 0 (Prolog) ve 3 büyük sahne (*Yokluk Tepesi & Arzu Sarayı*, *Temaşa Bayramı / Fark Dağı*, *Ayn-ı Ali Mezarlığı & Manisa Dârüşşifâsı*); her sahne için harita/koordinat krokileri, aktör–prop–canlı `when`/`unless` tabloları, kamera/`PostFX`/`MakamAudio` rejisi ve motora hazır `.story` betikleri.
