== dergah-giris
pose taptuk meditate
sfx doorCreak
fade in 1.1
walk player esik_ici
set dergah_door_closed
wait 0.25

== esik-destur
cutscene
pose taptuk meditate
shot on esik_ots yaw 14 pitch 12 dist 7.4 fov 28 lift 0.65 1.8
face player taptuk
pose player niyaz
Yunus Emre: Destur var mıdır Şeyhim?
set dergah_hush
wait 2.0
shot on taptuk yaw -10 pitch 11 dist 5.3 fov 26 lift 0.55 1.1
pose taptuk tesbih_kiss
wait 1.15
sfx tesbihPlace
set tesbih_on_rahle
pose taptuk sit_alert
face taptuk player
wait 0.45
Taptuk Emre: Gel Yunus'um.
set destur_alindi
pose player none
shot reset 1.1

== ocagin-niyeti
cutscene
walk player huzur_oturus
face player taptuk
face taptuk player
pose player kneel_sit
pose taptuk sit_alert
shot on sohbet_kadraj yaw 52 pitch 11 dist 7.6 fov 27 lift 0.6 1.4
Taptuk Emre: Hoş geldin oğul. Sabahtan beri avluda bir gölge gibi dolanırsın. Gönlün bugün biraz dalgalı görünür, yüzünden okunur.
Yunus Emre: Bağışla Şeyhim... Günlerdir bu eşikte hizmet ederim, aş taşırım, su çekerim. Lakin içimdeki şu sızı bir türlü dinmez. Sanki bir şey eksik... Sanki ne kadar çalışsam da yerimde sayarım.
shot on ocak_kadraj yaw 24 pitch 13 dist 6.4 fov 26 lift 0.6 1.2
Taptuk Emre: Ocağa bak Yunus'um. Ateşin harı azalmış, közü kalmış. İnsan gönlü de öyledir; içine odun atılmazsa, emek verilmezse soğur. Eksik olan dışarıda değildir oğul, lakin kişi kendini bazen elinin terinde bulur.
shot on sohbet_kadraj yaw 52 pitch 11 dist 7.6 fov 27 lift 0.6 1.0
Yunus Emre: Emret Şeyhim, ne hizmet düşerse başım üstüne.
Taptuk Emre: Kış kapıya dayandı, geceler ayaza kesti. Yolcu gelir, garip gelir; bu dergâhın ocağı sönmemeli, kazanı kaynamalı. Var git yukarıki ormana, dergâh için odun topla.
pose player none
Yunus Emre: Eyvallah Şeyhim. Urganımı alıp hemen yola koyulurum.
pose taptuk hand_raise
shot on taptuk yaw 16 pitch 10 dist 5.1 fov 25 lift 0.55 0.9
Taptuk Emre: Yalnız bir şeyi unutma Yunus'um... Bu kapıdan içeri ne girerse, senin niyetin de onunla birlikte girer. Getirdiğin yük, gönlünün aynasıdır.
shot on sohbet_kadraj yaw 48 pitch 11 dist 7.4 fov 27 lift 0.6 0.8
pose player niyaz
Yunus Emre: Sözün başım gözüm üstüne Şeyhim. Desturunla...
pose taptuk sit_alert
Taptuk Emre: Yolun açık, gönlün ferah olsun oğul.
shot on sohbet_kadraj yaw 28 pitch 14 dist 8.2 fov 28 lift 0.6 0.8
pose player niyaz
wait 0.7
pose player none
face player taptuk
walk player geri_cekil back
face player down
pose taptuk bow
wait 0.55
sfx tesbihPlace
clear tesbih_on_rahle
pose taptuk meditate
clear dergah_hush
set sohbet_bitti
shot reset 1.0
quest ocagin-niyeti stage hazirlik

== taptuk_konus
if not destur_alindi
  : Taptuk Emre gözleri yarı kapalı, sakin bir zikir içinde oturuyor.
  stop
if not sohbet_bitti
  call ocagin-niyeti
  stop
: Şeyh Taptuk Emre tesbihini çekerek sessiz zikrine dönmüş. Kapı yanından urganı ve baltayı alıp yukarıki ormana çıkabilirsin.

== urgan-al
sfx ropeGrab
give urgan 1
set has_rope
if has_axe
  quest ocagin-niyeti stage orman
else
  toast Hasır urganı aldın. Kapının diğer yanındaki baltayı da al.

== balta-al
sfx axeGrab
give balta 1
set has_axe
if has_rope
  quest ocagin-niyeti stage orman
else
  toast Baltayı aldın. Kapı yanındaki hasır urganı da al.

== egri-odun-al
sfx woodPick
var egri_odun + 1
var toplam_odun + 1
toast Odun toplandı (${toplam_odun} / 5)

== duz-odun-al
sfx woodChop
var duz_odun + 1
var toplam_odun + 1
toast Odun toplandı (${toplam_odun} / 5)

== odun-tamam
quest ocagin-niyeti stage donus

== odunlari-birak
if toplam_odun < 5
  : Henüz yeterli odun toplamadın (${toplam_odun} / 5). Yukarıki ormandan dergâhın ocağı için biraz daha odun topla.
  stop
cutscene
sfx woodDrop
set odunlar_birakildi
set final_basladi
walk player yunus_final
face player taptuk
face taptuk player
if egri_odun = 0
  set final_duz
  shot on avlu_final yaw 22 pitch 12 dist 7.4 fov 28 lift 0.6 1.3
  wait 0.8
  Taptuk Emre: Yunus'um, koca ormanda hiç mi eğri odun yoktu?
  shot on player yaw -18 pitch 11 dist 5.2 fov 25 lift 0.55 1.1
  pose player niyaz
  Yunus Emre: Vardı Şeyhim... Lakin bu dergâhtan içeri eğri odun yakışmaz.
  wait 1.2
  fade out 1.5
  title YUNUS EMRE | Bu dergâhtan içeri eğri odun yakışmaz.
  fade in 0.7
  ending egri-odun YUNUS EMRE | Bu dergâhtan içeri eğri odun yakışmaz.
else
  set final_egri
  shot on avlu_final yaw 22 pitch 12 dist 7.4 fov 28 lift 0.6 1.3
  wait 0.8
  pose taptuk bow
  wait 0.45
  pose taptuk none
  Taptuk Emre: Eline sağlık oğul, ocak yanar elbet. Lakin eğri odun ocağa sığmaz, dumanı göz yakar. Yarın bir kez daha bak bakalım ormana...
  wait 1.2
  fade out 1.5
  title YUNUS EMRE | Getirdiğin yük, gönlünün aynasıdır.
  fade in 0.7
  ending egri-dal YUNUS EMRE | Yarın bir kez daha bak bakalım ormana...
