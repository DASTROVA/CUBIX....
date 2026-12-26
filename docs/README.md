# CUBIX, 3-bosqich
Yangi: slotli inventar, verstak, pechka, rudalar, survival/creative, jon, ochlik, kun-tun, yomg‘ir, qo‘y va tungi Soya.
Yangi: qo‘l, qahramon (V), inventar (E), yangi teksturalar, koshin, paxta.
SPCK: ZIP'ni import qiling, index.html'ni preview qiling. Three.js CDN'dan olinadi, internet kerak.

Bor: chunk'li cheksiz dunyo (o'rmon, cho'l, qor, suv, tog'), daraxtlar, qazish, qo'yish, to'qnashuv, suzish,
blok inventari, taxta yasash, IndexedDB saqlash, sensorli boshqaruv.

Yo'q: greedy meshing, g'orlar, rudalar, sudrab tashlanadigan inventar, 3x3 crafting, pechka, sandiq, sog'liq/ochlik,
kun-tun, moblar, uchinchi shaxs, multiplayer, sozlamalar, PWA, Capacitor.

Test: faqat JavaScript sintaksisi tekshirilgan. Brauzerda va telefonda sinalmagan.

## 4-bosqich
Rudalar (ko‘mir, temir, oltin, olmos), 5 xil kirka, qilich, lapatka, bolta; 4 xil zirh; retseptlar kitobi.

## Hotspot rejimi (Termux + Node.js)
1. Host telefonda hotspot yoqing, do‘stlar ulansin.
2. Termux: pkg install nodejs, so‘ng CUBIX papkasida: node server.js
3. Ekranda chiqqan manzilni brauzerda oching.
Sinxron: o‘yinchilar harakati va bloklar. Mob, inventar, pechka sinxron emas. Server o‘chsa dunyo yo‘qoladi.

## 5-bosqich
Yangi kirish ekrani, yog‘och uslubidagi inventar, 18 ta blok, yorilish va parcha animatsiyalari, zarar effekti, tajriba.

## 6-bosqich
Yangi inventar oynasi, zirh slotlari va qahramon ko‘rinishi, o‘ng tomonda yasash mumkin bo‘lgan narsalar.

## 7-bosqich
Yerda turadigan predmetlar (Q yoki “Tashlash”), burchak va oyoq soyalari, sozlamalar, telefon joylashuvi.

## 8-bosqich
Blok teksturalari qayta chizildi, 3D inventar belgilari, soyali predmet belgilari, mob va oyna teksturalari.

## 9-bosqich
**Internetda birga o‘ynash:** Do‘stlar bilan → Xona ochish → 5 belgili kodni do‘stga ayting. Do‘st kodni yozib “Ulanish”ni bosadi (8 kishigacha).
- Ikkalasida ham o‘yin ochiq va internet bo‘lishi kerak. Xona egasi o‘yinni yopsa yoki fonga olsa, xona to‘xtaydi.
- PeerJS (WebRTC) bepul umumiy signal serveridan foydalanadi. Ba’zi mobil tarmoqlarda ulanmasligi mumkin; unda Wi‑Fi yoki hotspotda sinang.
- Mehmonning o‘z saqlangan dunyosiga tegilmaydi. Pechka va yerdagi predmetlar sinxron emas.

**Olamlar:** verstakda darvoza yasang (8 ta tosh g‘isht + olmos = Yulduz; + oltin quyma = Cho‘g‘). Darvozaga “Qo‘yish” bilan bosiladi. Yulduz olamida boss: Yulduz ajdari.
**Rels:** rels, tezlatkich rels, aravacha. Aravachaga “Qo‘yish” bilan minib, W/joystik bilan yuriladi.
**Yotoq:** 3 paxta (yoki oq jun) + 3 taxta. Tunda uxlash va qayta tug‘ilish joyi.
**Moblar:** sigir, tovuq, tuya, o‘rgimchak; Yulduz kiyigi, Bo‘shliq ko‘zi; Cho‘g‘ maxluq, Olov ruhi, Kul toshbaqasi.
Yoqutdan yangi asbob va zirh yasaladi.

## 12-bosqich (1.1)
- Moblar, qahramon, savdogar, asboblar, buyumlar, sandiq, tandir, rasta, mash‘ala va aravacha **Blender**’da yasalgan (`tools/gen.py`; natija: `models.js`, `icons.js`).
- Qayta yasash: `pip install bpy`, so‘ng loyiha papkasida `python3 tools/gen.py . /tmp`.
- Yangi musiqa (dutor va doira), tushayotgan barglar, yurganda chang, gradient osmon, quyosh va oy.
- Tiniqroq tasvir; telefon qiynalsa tiniqlik o‘zi pasayadi.

## 11-bosqich (1.0)
- **Ovoz va musiqa:** Sozlamalarda balandligi alohida.
- **Sandiq:** verstakda 8 taxta.
- **Mash‘ala:** ko‘mir + tayoq (4 ta). G‘or va uylarni yoritadi.
- **Dehqonchilik:** chim qazisangiz ba’zan urug‘ tushadi. Lapatka bilan “Qo‘yish” yerni haydaydi, urug‘ ekiladi, taxminan 2 daqiqada yetiladi.
- **Tandir:** 8 g‘isht. Verstakda 3 bug‘doy = xamir, tandirda yoqilg‘i bilan yopib non qilinadi.
- **Kamon:** 3 tayoq + 3 paxta. O‘q: tosh + tayoq + pat (ustma-ust).
- **Choyxona va savdogar:** boshlanish joyi yonida va dunyo bo‘ylab. Cho‘lda xazinali minora.
- **Qovun:** dashtda o‘sadi.
- **PWA:** https orqali ochilganda telefonga o‘rnatiladi va oflayn ishlaydi.
- G‘or va choyxonalar faqat **yangi dunyoda** paydo bo‘ladi. Eski saqlangan dunyo o‘zgarmaydi.
- Tuzatildi: inventar to‘lganda buyum yo‘qolishi, do‘stlar bilan pechkaning tez ishlashi.

## 10-bosqich
Yangi biomlar: gilos bog‘i, lolazor, dasht, changalzor (cho‘lda kaktus). Eshik: 6 taxta (verstakda), “Qo‘yish” bilan ochiladi.
Animatsiyalar: moblar oyog‘i va qanoti, do‘stlarning yurishi va urishi, eshik, suv va lava oqishi, bulutlar, qo‘l tebranishi.
