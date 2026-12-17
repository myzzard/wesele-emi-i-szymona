# Strona do zdjęć z wesela Emilki i Szymona – instrukcja

Goście skanują kod QR, wybierają zdjęcia i filmy w telefonie, a te trafiają **w oryginalnej jakości** do folderu na Dysku Google Młodej Pary (osobny podfolder dla każdego gościa). Bez aplikacji, bez logowania, bez opłat za usługę.

## Adres dla gości
**https://myzzard.github.io/wesele-emi-i-szymona/** (strona `index.html` z tego repozytorium, przez GitHub Pages).
Strona łączy się z Apps Script przez adres `/exec` wpisany w `scriptUrl` w `index.html`. Pliki do wklejenia w Apps Script są w folderze `apps-script/`.

## Pliki
| Plik | Do czego służy |
|---|---|
| `Code.gs` | Kod „serwera” (Google Apps Script). Zapisuje pliki na Dysk. |
| `Index.html` | Strona, którą widzą goście. |
| `appsscript.json` | Ustawienia uprawnień projektu Apps Script. |
| `plakat-qr.html` | Plakat A5 z kodem QR do druku (na stoły, przy barze, przy wejściu). |

## Uruchomienie (ok. 15 minut)
Najlepiej na koncie Google Emilki lub Szymona, bo to tam będą lądować zdjęcia.

1. **Folder:** na [drive.google.com](https://drive.google.com) utwórz folder, np. „Zdjęcia od gości”. Otwórz go i skopiuj z paska adresu jego ID (część po `/folders/`).
2. **Projekt:** wejdź na [script.google.com](https://script.google.com) → *Nowy projekt*. Nazwij go np. „Wesele – zdjęcia”.
3. **Kod:** w pliku `Code.gs` usuń zawartość i wklej `Code.gs` stąd. W linii `FOLDER_ID` wklej ID folderu.
4. **Strona:** kliknij **+** obok „Pliki” → *HTML* → nazwa **`Index`** (bez .html) → wklej zawartość `Index.html`. Możesz tu wpisać datę ślubu w `date: ''`.
5. **Uprawnienia:** ⚙️ *Ustawienia projektu* → zaznacz „Pokaż plik manifestu appsscript.json”. Wróć do edytora, otwórz `appsscript.json` i wklej zawartość tego pliku stąd.
6. **Autoryzacja:** wybierz u góry funkcję `test` i kliknij ▶ *Uruchom*. Google poprosi o zgody → *Zaawansowane* → *Przejdź do projektu (niebezpieczne)* → *Zezwól*. To normalne dla własnych skryptów. Funkcja udostępnia też folder do oglądania („każdy z linkiem”), żeby działała galeria.
7. **Publikacja:** *Wdróż* → *Nowe wdrożenie* → typ **Aplikacja internetowa**. „Wykonaj jako: **Ja**”, „Kto ma dostęp: **Każdy**”. Skopiuj adres kończący się na `/exec` – to jest adres strony dla gości.
8. **Plakat:** otwórz `plakat-qr.html` w przeglądarce, wklej adres `/exec`, kliknij „Drukuj / zapisz jako PDF”.
9. **Test:** zeskanuj kod swoim telefonem, wyślij 2–3 zdjęcia i jeden film, sprawdź, czy są w folderze. Najlepiej zróbcie to też na iPhonie i na Androidzie.

> Po każdej zmianie kodu trzeba zrobić *Wdróż → Zarządzaj wdrożeniami → ✏️ → Wersja: Nowa wersja*. Wtedy adres (i kod QR) pozostaje ten sam.

## Ważne przed weselem
- **Miejsce na Dysku:** darmowe konto ma 15 GB. Przy 100 gościach z filmami to może nie wystarczyć. Na 1–2 miesiące warto włączyć Google One 100 GB (kilka–kilkanaście zł miesięcznie) albo użyć konta z wolnym miejscem.
- **Wi‑Fi na sali:** jeśli zasięg jest słaby, podajcie gościom hasło do Wi‑Fi na plakacie. Strona sama ponawia przerwane wysyłanie, a goście mogą też wrócić i wysłać zdjęcia po weselu.
- Nad stroną z Apps Script Google wyświetla mały pasek „Ta aplikacja została utworzona przez użytkownika Google Apps Script”. To normalne. Jeśli chcecie stronę bez paska i z ładniejszym adresem, można opublikować `Index.html` np. na GitHub Pages i wpisać adres `/exec` w `scriptUrl` (w kodzie strony).

## Galeria dla gości
Pod formularzem goście widzą wspólną galerię: najnowsze zdjęcia i filmy, powiększanie, przewijanie palcem i podpis „fot. imię”.
- **Ukrycie zdjęcia:** usuń plik z folderu na Dysku (wystarczy przenieść do kosza). Zniknie z galerii w ciągu około minuty, po odświeżeniu strony.
- **Wyłączenie galerii:** w `Code.gs` ustaw `GALLERY: false`, a w Dysku zmień udostępnianie folderu z powrotem na „Ograniczone”. Potem nowe wdrożenie.
- Nie usuwajcie pliku `_galeria (nie usuwac).json` z folderu, bo to spis zdjęć dla galerii.
- Uwaga na prywatność: kto zna adres strony, widzi zdjęcia z galerii. Same życzenia nie są w niej pokazywane.

## Po weselu
- Zamknięcie przyjmowania plików: w `Code.gs` ustaw `UPLOADS_OPEN: false` i zrób nowe wdrożenie (patrz wyżej).
- Pobranie wszystkiego: na Dysku kliknij folder prawym → *Pobierz* (Google spakuje go do ZIP).

## Dobre praktyki, które uwzględniliśmy
- **Zero tarcia:** kod QR → strona → wybór zdjęć. Bez aplikacji, kont i haseł (to najczęstszy powód, dla którego goście nie wysyłają zdjęć).
- **Pełna jakość:** pliki trafiają w oryginale, w tym zdjęcia HEIC z iPhone'a i filmy. Komunikatory typu WhatsApp kompresują zdjęcia.
- **Wiele plików naraz** i dowolnie wiele razy, z paskiem postępu i automatycznym ponawianiem przy słabym zasięgu.
- **Podpis gościa** (opcjonalny), z którego powstaje osobny podfolder, a imię jest zapamiętywane w telefonie.
- **Życzenia** dla Młodej Pary jako bonus (zapisywane jako pliki tekstowe obok zdjęć).
- **Kody QR w wielu miejscach:** na każdym stole, przy barze, przy wejściu i przy księdze gości, z krótkim zaproszeniem. Warto też przypomnieć o nich na zaproszeniach, w ogłoszeniu wodzireja/DJ‑a i w podziękowaniach po weselu (wiele zdjęć goście przeglądają dopiero następnego dnia).
- **Wspólna galeria na żywo**, żeby goście widzieli, co już dodali inni (to zachęca do wysyłania), a para może usunąć niechciane zdjęcie.
