# Licho nie śpi

Przeglądarkowa strategia o nawiedzaniu. Ludzie zajęli domy demonów z polskich podań, a ty jako Licho rozstawiasz Beboka, Utopca, Zmorę i resztę tak, żeby wypłoszyć wszystkich przed świtem.

To oryginalna gra w gatunku „dowodzisz duchami”. Nazwa, postacie, poziomy, grafika i muzyka powstały dla niej od zera. Grafikę rysuje kod na płótnie, a dźwięk generuje Web Audio, więc w repozytorium nie ma obrazków ani nagrań.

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

## Kod

| Katalog | Co zawiera |
| --- | --- |
| `src/data` | demony, moce, meble i poziomy; tu zmienia się treść i balans |
| `src/sim` | symulacja bez grafiki, deterministyczna dla danego seeda |
| `src/render` | wycinanki: budynek, ludzie, demony, efekty |
| `src/ui` | ekrany, panel gry i zapis postępu (`localStorage`) |
| `src/audio` | muzyka i efekty |
| `test` | testy symulacji i boty do balansu |

```sh
npm run check        # typy
npm test             # testy
npm run balance      # bot przechodzi każdy poziom w trzech tempach gry
node test/auto.ts    # gracz, który wszystko zostawia na „sam”
node test/idle.ts    # pierwsza noc bez przenoszenia demonów
```

Fonty Grenze Gotisch i Alegreya Sans są na licencji OFL, jej treść leży w `src/fonts`.
