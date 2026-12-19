# Bicz

Bicz przy kursorze myszy. Nakładka na cały ekran Windows: żadnego okna, bicz wisi nad wszystkim, a kliknięcia przechodzą przez niego do programów pod spodem. Machnij mocno myszką, a strzeli, sypnie iskrami i krzyknie „FASTER!”. Podobno Claude i ChatGPT piszą po tym szybciej.

## Pobieranie

1. Wejdź w [Releases](../../releases/latest) i pobierz `Bicz-windows-x64.zip`.
2. Rozpakuj cały folder `Bicz` gdziekolwiek.
3. Uruchom `Bicz.exe`.

Windows może przy pierwszym uruchomieniu pokazać ostrzeżenie SmartScreen, bo program nie jest podpisany: „Więcej informacji” → „Uruchom mimo to”.

## Sterowanie

| Co | Jak |
| --- | --- |
| Strzał z bicza | mocny, szybki ruch myszką |
| Schowaj / pokaż bicz | `Ctrl+Shift+B` |
| Zamknij | `Ctrl+Shift+Q` albo ikona przy zegarze |
| Wyłącz dźwięk | ikona przy zegarze → Dźwięk |

### Włączanie skrótem klawiszowym

Są dwa sposoby:

- **Bicz zawsze pod ręką:** ikona przy zegarze → „Uruchamiaj z Windowsem”. Bicz startuje schowany razem z systemem i czeka na `Ctrl+Shift+B`.
- **Własny skrót Windows:** zrób skrót do `Bicz.exe` na pulpicie, we Właściwościach skrótu ustaw „Klawisz skrótu”, np. `Ctrl+Alt+B`. Ten skrót uruchamia Bicz, a gdy już działa, chowa go i pokazuje.

## Dźwięki

Wszystkie dźwięki powstają w programie z szumu, bez plików audio: trzy rodzaje strzału (suchy, pełny, dzwoniący) w losowej wysokości, podwójne strzały, cięższy huk przy najmocniejszych machnięciach, echo i świst przy słabszych.

## Ze źródeł

```
npm install
npm start
npm run build
```

`npm run build` składa `dist/Bicz/Bicz.exe` z Electrona.
