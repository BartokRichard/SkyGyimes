# SkiGyimes · Wellness & Hotel

Magyar nyelvű virtuális túra a SkiGyimes wellness és hotel koncepciójához. A tetőteraszon felülről választhatsz medencét, vízszintből nézheted a havas völgyet, és körülnézhetsz a kültéri panorámaszaunában vagy a beltéri finn szaunában. A hotel 3D modelljén minden kijelölhető ablak ugyanazt a bemutatószobát nyitja.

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

A hotel kártyájához használt `hotel.webp` a 3D nézet nyitóképéből készült. A `room-alt.webp` a helyszíni fotók alapján rekonstruált szobapanoráma. A belépéskor látható `room.webp` ugyanezen panoráma perspektivikus nézete.

A forgatható hotel homlokzati textúráit a referencia látványképből igazítottuk a 3D felületekre. A képen takart homlokzatok a látható részletekből készített rekonstrukciók.

## Képek és minták

A `public/media/` alatti saját generált WebP látványtervek és a belőlük készített rövid MP4 klip jelzik a javasolt élményt. A tetőterasz kerek medencéjéhez, világos korlátjához és a vidéki környezethez a felhasználó által küldött SkiGyimes-fotó adott támpontot. A havas látvány referenciafotója fölvonómentes téli változatot inspirált. A pontos helyszíni elrendezés, homlokzat, szoba és beltér helyszíni képekkel pontosítható. A hivatalos SkiGyimes-oldal a munka során nem volt elérhető a felhőkörnyezetből.

- Címkézett jelenetváltási pontok és húzható nézet a [Pannellum túrapéldája](https://pannellum.org/documentation/examples/tour/) alapján.
- Közvetlen helyszínválasztás és teljes képernyő a [Marzipano mintatúrája](https://github.com/google/marzipano/tree/master/demos/sample-tour) alapján.
- Forgatható hotel és felülethez rögzített, kattintható ablakok a [Google model-viewer példája](https://modelviewer.dev/examples/annotations/#cameraViews) alapján.
