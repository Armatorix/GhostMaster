# Licho nie śpi

Przeglądarkowa strategia o nawiedzaniu. Ludzie zajęli domy demonów z polskich podań, a ty jako Licho rozstawiasz Beboka, Utopca, Zmorę i resztę tak, żeby wypłoszyć wszystkich przed świtem.

To oryginalna gra w gatunku „dowodzisz duchami”. Nazwa, postacie, poziomy, grafika i muzyka powstały dla niej od zera. Grafika jest w 3D (three.js): demony i ludzie są rzeźbieni kodem i zapisani jako gotowe siatki, a domy, meble i efekty powstają przy starcie poziomu. Dźwięk generuje Web Audio, więc w repozytorium nie ma obrazków ani nagrań. Do gry potrzebna jest przeglądarka z WebGL 2.

Gra ma 18 map w trzech rozdziałach i 13 demonów. Działa po polsku i po angielsku; język zmienia się na ekranie tytułowym i w pauzie.

| Rozdział | Mapy |
| --- | --- |
| Wsi spokojna | agroturystyka, remiza, sala weselna, młyn, plebania, dwór |
| Wielka płyta | kamienica, blok, urząd gminy, sanatorium, dworzec, kopalnia |
| Ziemia obiecana | smażalnia, osiedle strzeżone, firma Januszpol, telewizja, zamek, apartamentowiec |

Następny rozdział otwiera się po czterech skończonych mapach poprzedniego.

## Uruchomienie

Potrzebny jest Node 24 lub nowszy.

```sh
npm install
npm run dev      # http://localhost:5173, port zmienisz przez PORT=...
npm run build    # dist/index.html: cała gra w jednym pliku, działa też po dwukrotnym kliknięciu
```

## Zasady w skrócie

1. **Osadź demona** w siedlisku: łóżku, wannie, lustrze, piecu. Każdy lubi inne.
2. **Buduj niepokój** szmerami. Bez niego zjawy i koszmary prawie nie działają.
3. **Zbieraj strach.** Pełny czerwony pasek oznacza ucieczkę, a uciekinier straszy innych.
4. **Zmieniaj repertuar.** Powtarzana moc nudzi, trafiona fobia działa prawie dwa razy mocniej.
5. **Skrusz talizman** strachem w jego pokoju, żeby uwolnić kolejnego demona.

Klawisze: `1`–`5` demon, `Q W E R` moce, spacja pauza, `M` dźwięk, `Esc` menu. Działa też dotyk.

Kamera: przeciąganie przesuwa dom, prawy przycisk myszy albo dwa palce go obracają, kółko lub rozsunięcie palców przybliża. „Wyśrodkuj dom” wraca do całości.

## Kod

| Katalog | Co zawiera |
| --- | --- |
| `src/data` | demony, moce, meble i poziomy (`levels/`, po jednym pliku na mapę); tu zmienia się treść i balans |
| `src/i18n.ts` | wybór języka i funkcja `tx(pl, en)`, którą zapisany jest każdy tekst gry |
| `src/sim` | symulacja bez grafiki, deterministyczna dla danego seeda |
| `src/world` | świat 3D: domy, meble, ludzie, demony, efekty mocy, kamera i obraz końcowy |
| `src/world/house/places` | bryła, dach, okolica, wystrój i talizman każdej mapy |
| `src/sculpt` | rzeźby demonów i ludzi, z których powstają modele |
| `src/models` | upieczone modele (`.bin`), nie edytuje się ich ręcznie |
| `src/ui` | ekrany, panel gry i zapis postępu (`localStorage`) |
| `src/audio` | muzyka i efekty, syntezator w `synth.ts` |
| `test` | testy symulacji i boty do balansu |
| `tools` | pieczenie modeli, podglądy i zrzuty z gry |

```sh
npm run check        # typy
npm test             # testy
npm run balance      # bot przechodzi każdy poziom w trzech tempach gry
node test/balance.ts 12 blok zamek   # to samo dla wybranych map, 12 nocy na tempo
node tools/uklad.mjs                 # czy meble się nie nakładają i czy demony mają gdzie mieszkać
node tools/schody.mjs                # czy schody mieszczą się w pokojach i co zasłaniają
node test/auto.ts    # gracz, który wszystko zostawia na „sam”
node test/idle.ts    # pierwsza noc bez przenoszenia demonów
```

### Nowa mapa

1. Plik w `src/data/levels/` z pokojami, meblami, schodami i ludźmi, dopisany w `src/data/levels.ts`.
2. Wygląd w `src/world/house/places/`, wpisany do `index.ts`.
3. Osoby w `src/world/people/obsada.ts`.
4. `npm test`, `node tools/uklad.mjs` i `node test/balance.ts 12 <id>`.

### Teksty

Każdy tekst widoczny dla gracza ma obie wersje: `tx('po polsku', 'in English')`. Pilnuje tego `test/i18n.test.ts`. Napisy w samym świecie 3D (szyldy, kartki, neony) są tylko po polsku, bo należą do scenografii.

### Modele

Po zmianie rzeźby w `src/sculpt` trzeba upiec model od nowa:

```sh
node tools/bake.ts bebok            # jeden demon, bez nazwy piecze wszystkie demony
node tools/bake.ts bebok --draft    # szybciej i zgrubnie, do podglądu
node src/sculpt/people/_wypal.ts    # ludzie: głowy, sylwetki, włosy i buty
```

`npm run build` zapisuje modele w pliku gry jako gęsty tekst (13 bitów na dwa znaki), dzięki czemu całość mieści się w 16 MB. Rozmiar wypisuje na końcu.

Narzędzia do zrzutów (`tools/play.mjs`, `fx-sheet.mjs`, `title.mjs`, `ui-*.mjs`) potrzebują Playwrighta i zainstalowanego Chrome. Playwright nie jest zależnością projektu, ścieżkę do niego podaje zmienna `PLAYWRIGHT`.

Fonty Grenze Gotisch i Alegreya Sans są na licencji OFL, jej treść leży w `src/fonts`.
