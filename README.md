# SkiGyimes · Wellness & Hotel

Magyar nyelvű bejárás a SkiGyimes üdülőhelyhez. A teljes képernyős nyitópanoráma együtt mutatja a hotelt, a tetőtéri wellnesst és a bobpályát. Görgetésre folyamatosan közelít a kép, majd a végponton a három helyszín közül lehet választani. A széles és az álló képkivágás külön, a referenciafotók alapján készült. A völgyből a hotel legfelső szintjén lévő wellnesshez, a bobpályához és a sípályához jutunk el. A jelenetek görgetéssel, helyszínválasztással vagy automatikus lejátszással követhetők. A felvonóknál külön sípálya-belépő jelenik meg. A helyszín kiválasztása a panorámába közelítéssel és áttűnéssel indul. A hotelmodell homlokzatát és tetőteraszát az új áttekintő alapján rekonstruáltuk, külön sekély medencerésszel és jacuzzival. A térképen hómentes és téli látkép között lehet váltani. A részletes bejárásból elérhető a hotel forgatható modellje és bemutatószobája, a tetőterasz felülnézete, a medencék és a szaunák.

A hotel kiválasztása önálló, teljes képernyős bejárást nyit. A fotóminőség megőrzésére az áttekintőből és egy szomszédos kameranézetből optikai mozgásbecsléssel készített videó adja a húzással vezérelhető, korlátozott szögű külső kameramozgást. Az ablakok kijelölhetők, a belépés folyamatos közelítéssel vezet ugyanabba a referenciafotók alapján berendezett, körbenézhető mintaszobába. A vissza gomb a hotel elé, majd a nyitópanorámára vezet.

## Futtatás

Node.js 20.19+ (a 20-as ágon) vagy 22.12+ szükséges.

```sh
npm ci
npm run dev
npm run build
```

A fejlesztői szerver a 3000-es porton indul. A gyártási build a `dist/` mappába kerül, és kiszolgálható statikus tárhelyről. Az `npm run preview` parancs a buildet szolgálja ki a 3000-es porton.

A gyártási build a GitHub Pages `/SkyGyimes/` útvonalát használja. A `main` ágra feltöltött módosításokból a `Publish website` GitHub Actions munkafolyamat automatikusan új verziót készít és telepít. A helyi fejlesztői szerver továbbra is a gyökérútvonalon érhető el.

A hotelmodellt és a szobapanorámát a böngésző WebGL-lel jeleníti meg. A kamera a kiválasztott ablakhoz siklik, majd feltárul a bemutatószoba. WebGL nélkül mozgatható képeken lehet megnézni a külsőt és a szobát. A böngésző csökkentett mozgás beállításával a belépés közvetlen.

A `hotel.webp` a forgatható 3D nézet nyitóképéből készült. A `room-alt.webp` a helyszíni fotók alapján rekonstruált szobapanoráma. A belépéskor látható `room.webp` ugyanezen panoráma perspektivikus nézete.

A forgatható hotel homlokzati textúráit a referencia látványképből igazítottuk a 3D felületekre. A képen takart homlokzatok a látható részletekből készített rekonstrukciók.

## Képek és minták

A `public/media/` alatti saját látványképek és a medencéről készült rövid MP4 klip referenciafotók alapján mutatják be az élményt. A tetőteraszon a nagy, szögletes kültéri medence, a sekélyebb rész, a külön kerek pezsgőmedence és az L alakú üvegfal szolgált vizuális támpontként. A víz fodrozódását, a párát és a havazást a böngésző rajzolja a jelenetekre. Az összkép és a pályák látványtervek.

A megadott videók közül a Lynam Up anyagában a 9,5 és 12. másodperc közötti felülnézetből szemmagasságba érkezés, illetve a 31. másodpercnél látható vízszinti nézet adta a bejárás sorrendjét. A Maison Élan és a Solco videójából a homlokzattól a konkrét nyílászáróig tartó kameramozgást és a rövid jelenetcímeket vettük mintának. A SkiGyimes saját képeket és felületet használ.

- Címkézett jelenetváltási pontok és húzható nézet a [Pannellum túrapéldája](https://pannellum.org/documentation/examples/tour/) alapján.
- Közvetlen helyszínválasztás és teljes képernyő a [Marzipano mintatúrája](https://github.com/google/marzipano/tree/master/demos/sample-tour) alapján.
- Forgatható hotel és felülethez rögzített, kattintható ablakok a [Google model-viewer példája](https://modelviewer.dev/examples/annotations/#cameraViews) alapján.
