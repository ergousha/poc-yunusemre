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
Yunus Emre: Destur var mıdır Şeyhim? #line:D579E5784620468D8BD5153F6AA89440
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
Taptuk Emre: Gel Yunus'um. #line:E9BC06BBB820DC69222E9A20A1587F11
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
Taptuk Emre: Hoş geldin oğul. Sabahtan beri avluda bir gölge gibi dolanırsın. Gönlün bugün biraz dalgalı görünür, yüzünden okunur. #line:E3D67BE3D88BFFAA25790CB243E480A9
Yunus Emre: Bağışla Şeyhim... Günlerdir bu eşikte hizmet ederim, aş taşırım, su çekerim. Lakin içimdeki şu sızı bir türlü dinmez. Sanki bir şey eksik... Sanki ne kadar çalışsam da yerimde sayarım. #line:391B70AEAC888B1031BC7201E298914B
shot on ocak_kadraj yaw 24 pitch 13 dist 6.4 fov 26 lift 0.6 1.2
Taptuk Emre: Ocağa bak Yunus'um. Ateşin harı azalmış, közü kalmış. İnsan gönlü de öyledir; içine odun atılmazsa, emek verilmezse soğur. Eksik olan dışarıda değildir oğul, lakin kişi kendini bazen elinin terinde bulur. #line:93B0FBB386D8764C9F793409A62BFAFB
shot on sohbet_kadraj yaw 52 pitch 11 dist 7.6 fov 27 lift 0.6 1.0
Yunus Emre: Emret Şeyhim, ne hizmet düşerse başım üstüne. #line:4EE58DBC8F7D00AE1633CBF5D2318ADD
Taptuk Emre: Kış kapıya dayandı, geceler ayaza kesti. Yolcu gelir, garip gelir; bu dergâhın ocağı sönmemeli, kazanı kaynamalı. Var git yukarıki ormana, dergâh için odun topla. #line:4013527BE85329E568C97EE0FB2C846F
pose player none
Yunus Emre: Eyvallah Şeyhim. Urganımı alıp hemen yola koyulurum. #line:31D81E619093588EBD55398F9A41511C
pose taptuk hand_raise
shot on taptuk yaw 16 pitch 10 dist 5.1 fov 25 lift 0.55 0.9
Taptuk Emre: Yalnız bir şeyi unutma Yunus'um... Bu kapıdan içeri ne girerse, senin niyetin de onunla birlikte girer. Getirdiğin yük, gönlünün aynasıdır. #line:DDFC43188C7C20D4D0607BF45A170878
shot on sohbet_kadraj yaw 48 pitch 11 dist 7.4 fov 27 lift 0.6 0.8
pose player niyaz
Yunus Emre: Sözün başım gözüm üstüne Şeyhim. Desturunla... #line:D738A9908CBCCAB7B8FB86CF441A2938
pose taptuk sit_alert
Taptuk Emre: Yolun açık, gönlün ferah olsun oğul. #line:87E1F279EAC59E877406C1CF9AE58F37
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
  : Taptuk Emre gözleri yarı kapalı, sakin bir zikir içinde oturuyor. #line:84CF8B0FCFF6633AE93F96BA854B7781
  stop
if not sohbet_bitti
  call ocagin-niyeti
  stop
if toplam_odun >= 5
  Taptuk Emre: Sırtındaki yük tamam görünüyor Yunus'um. Odunları avluya, odunluğa bırak bakalım. #line:9243425E89090A19C03118E4A0F1355F
  stop
if has_rope and has_axe
  Taptuk Emre: Yolun açık, gönlün ferah olsun oğul. Yukarıki orman dergâhın ardındadır. #line:D9BA9D827B4772F93CF0CA14861D06E6
  stop
: Şeyh Taptuk Emre tesbihini çekerek sessiz zikrine dönmüş. Kapı yanından urganı ve baltayı alıp yukarıki ormana çıkabilirsin. #line:D377F829090898B225E99992515348DA

== urgan-al
sfx ropeGrab
give urgan 1
set has_rope
if has_axe
  quest ocagin-niyeti stage orman
else
  toast Hasır urganı aldın. Kapının diğer yanındaki baltayı da al. #line:917154BDA7AA3B70852898FA061FB6AD

== balta-al
sfx axeGrab
give balta 1
set has_axe
if has_rope
  quest ocagin-niyeti stage orman
else
  toast Baltayı aldın. Kapı yanındaki hasır urganı da al. #line:ACE41A38CCB6AFDA66E682BACDE8FE4F

== egri-odun-al
sfx woodPick
var egri_odun + 1
var toplam_odun + 1
toast Odun toplandı (${toplam_odun} / 5) #line:C5EA250B4D91FFE512EB181B3A7F65F5

== duz-odun-al
sfx woodChop
var duz_odun + 1
var toplam_odun + 1
toast Odun toplandı (${toplam_odun} / 5) #line:A6AA36A92C210EC14507122C18BB8776

== odun-tamam
quest ocagin-niyeti stage donus

== odunlari-birak
if toplam_odun < 5
  : Henüz yeterli odun toplamadın (${toplam_odun} / 5). Yukarıki ormandan dergâhın ocağı için biraz daha odun topla. #line:A69085E304F942A23C3CB39B3E4DE7EF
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
  Taptuk Emre: Yunus'um, koca ormanda hiç mi eğri odun yoktu? #line:177A78246C93AEB6252BA8EA69850C1D
  shot on player yaw -18 pitch 11 dist 5.2 fov 25 lift 0.55 1.1
  pose player niyaz
  Yunus Emre: Vardı Şeyhim... Lakin bu dergâhtan içeri eğri odun yakışmaz. #line:47821FA800ED49F3579CCAC317177A7A
  wait 1.2
  fade out 1.5
  title YUNUS EMRE | Bu dergâhtan içeri eğri odun yakışmaz. #line:BE0AF0B2EB0C45B29ED402CCFF929EC7
  fade in 0.7
  ending egri-odun YUNUS EMRE | Bu dergâhtan içeri eğri odun yakışmaz. #line:8C0019B360C2E1270BC6475C0401B1D2
else
  set final_egri
  shot on avlu_final yaw 22 pitch 12 dist 7.4 fov 28 lift 0.6 1.3
  wait 0.8
  pose taptuk bow
  wait 0.45
  pose taptuk none
  Taptuk Emre: Eline sağlık oğul, ocak yanar elbet. Lakin eğri odun ocağa sığmaz, dumanı göz yakar. Yarın bir kez daha bak bakalım ormana... #line:F41F6814C70AED390DA7107F76A5CE0C
  wait 1.2
  fade out 1.5
  title YUNUS EMRE | Getirdiğin yük, gönlünün aynasıdır. #line:6621879113C19281D5E032A925D5E159
  fade in 0.7
  ending egri-dal YUNUS EMRE | Yarın bir kez daha bak bakalım ormana... #line:74F83811F34ECA54E468C734A2666724
