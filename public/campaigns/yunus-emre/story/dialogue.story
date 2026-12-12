== rehber
if item:yol-feneri
  - Fenerin isigi hic sonmesin, yolcu. Bu koyu ve hikayeyi diledigin gibi degistirebilirsin.
  stop
- Hos geldin yolcu! Bu senin yeni oyununun baslangic haritasi.
choice Yolculuga baslamaya hazir misin?
  > Hazirim, feneri alayim
    - Buyur, {Yol Feneri} artik senin.
    give yol-feneri
    quest ilk-adim stage basladi
  > Biraz etrafa bakayim
    - Acele etme, ne zaman istersen tekrar konusabiliriz.
