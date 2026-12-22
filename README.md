# Player z napisami .ass

## Instalacja
Wrzuć zawartość tego folderu do repo z GitHub Pages. Folder `jassub/` musi leżeć obok `index.html`, bo to silnik napisów (libass).

## Użycie
Otwórz playera bez parametrów, a pojawi się generator kodu `<iframe>`.

Parametry w linku:
| param | co robi |
|---|---|
| `v` | wideo: plik .mp4 (H.264 + AAC) / .webm albo strumień HLS .m3u8 **wymagane** |
| `s` | napisy .ass/.ssa (możesz podać kilka razy) |
| `sl` | nazwy ścieżek napisów (w tej samej kolejności co `s`) |
| `f` | dodatkowy font .ttf/.otf/.woff2 (można powtarzać) |
| `t` | tytuł (np. nazwa anime) |
| `e` | podtytuł pod tytułem (np. `Odcinek 3 — tytuł`) |
| `op` | opening, np. `1:30-3:00`: pokazuje przycisk „Pomiń opening” i znacznik na pasku |
| `ed` | ending, np. `21:40-23:10` |
| `next` | link do playera z następnym odcinkiem: po końcu odpala się odliczanie |
| `p` | miniaturka (poster) |
| `c`, `c2` | kolory akcentu (hex bez `#`), drugi jest do gradientu |
| `o` | przesunięcie napisów w sekundach: minus = wcześniej (np. `-1.5`), plus = później |
| `autoplay=1` | autostart (wyciszony, takie są zasady przeglądarek) |
| `notitle=1` | ukrywa tytuł |

Linki z Dropboxa (`?dl=0`) i `github.com/.../blob/...` są zamieniane automatycznie na bezpośrednie. Ścieżki mogą być też względne (`v=odcinki/ep01.mp4`).

## Strumienie .m3u8
Linki .m3u8 (takie jak do VLC) też działają. Chrome, Edge i Safari grają je same; Firefox przez dołączoną bibliotekę hls.js (`lib/`), z wyborem jakości w ⚙. Przeglądarka, w przeciwieństwie do VLC, odtworzy strumień tylko wtedy, gdy serwer na to pozwala, a wiele takich linków wygasa po kilku godzinach.

## Bajery
- Podgląd klatki po najechaniu na pasek przewijania
- Poświata ambient (kolory obrazu w czarnych pasach), do wyłączenia w ⚙
- Pomijanie openingu i endingu, ręcznie albo automatycznie. Jeśli ustawiono zakres endingu, domyślnie pojawia się mała plansza z 5 s odliczaniem; „Oglądaj ending” anuluje pominięcie w tym odcinku. Automatyczne pomijanie openingu i endingu można niezależnie wyłączyć w ustawieniach.
- Wznawianie od miejsca, w którym ktoś skończył
- Odliczanie do następnego odcinka
- Przytrzymanie obrazu przyspiesza do 2×
- Na telefonie dwuklik po lewej lub prawej stronie przewija o 10 s
- Napisy dialogowe same podskakują nad pasek, kiedy kontrolki są widoczne (znaki z \pos zostają na miejscu); do wyłączenia w ⚙
- Regulacja opóźnienia napisów w ⚙ (klawisze G / H)
- Przesuwanie napisów: w ⚙ wyłącz „Zablokuj napisy” (albo klawisz T), złap napisy myszką lub palcem i przeciągnij gdziekolwiek; Shift+strzałki przesuwają o 1%. Pozycja się zapamiętuje, znaki zostają na miejscu
- Klik w czas przełącza na czas pozostały
- Własne napisy .ass/.srt: przeciągnij plik na player albo wybierz go w ⚙
- Małe okienko (PiP) razem z napisami .ass w Chrome i Edge; w innych przeglądarkach zwykłe okienko bez napisów
- Lista skrótów pod klawiszem `?`

## Przygotowanie odcinka (ffmpeg)
```
# MKV (H.264) → MP4 bez ponownego kodowania, z szybkim startem
ffmpeg -i ep01.mkv -map 0:v:0 -map 0:a:0 -c copy -movflags +faststart ep01.mp4
# wyciągnięcie napisów .ass z MKV
ffmpeg -i ep01.mkv -map 0:s:0 ep01.ass
# wyciągnięcie fontów z MKV (wrzuć je do fonty/ i podaj przez f=)
ffmpeg -dump_attachment:t "" -i ep01.mkv
```
Jeśli wideo jest w HEVC/10-bit albo audio w DTS, trzeba przekodować: `-c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -c:a aac -b:a 160k`.


## Playlisty i stałe linki (Firebase)

- Otwórz generator bez parametrów, zarejestruj konto e-mail/hasło lub zaloguj się.
- Uzupełnij odcinek, dodawaj kolejne przez **+ Dodaj odcinek**; zmieniaj ich kolejność strzałkami. Wszystkie dotychczasowe pola dotyczą wybranego odcinka. Miniaturka to adres obrazu/postera. Limit: 200 odcinków.
- Kliknij **Zapisz player i utwórz stałe linki**. Link **`?series=ID`** i kod iframe pozostają identyczne po zmianach. Link **`?edit=ID`** otwiera edytor, lecz zapis wymaga zalogowania na konto twórcy. Nie przechowuj poufnych adresów ani tokenów w publicznej playliście.
- W odtwarzaczu przycisk **Odcinki** otwiera panel listy z tytułami i miniaturkami. Po zakończeniu bieżącego odcinka uruchamia się istniejące odliczanie (8 s), po którym odtwarza się kolejny odcinek z playlisty. Można je anulować; na ostatnim odcinku nie ma automatycznego przekierowania. Gdy ending kończy się razem z odcinkiem, plansza endingu przechodzi do następnego odcinka po 5 s; gdy po oznaczonym endingu znajduje się jeszcze scena, pomija wyłącznie oznaczony zakres. Zakończenie naturalne nadal uruchamia 8-sekundowe odliczanie.
- Zmiana odcinka przeładowuje player, zachowując możliwość osadzenia w iframe. Autostart jest wyciszony zgodnie z ograniczeniami przeglądarek; tryb natywnego pełnego ekranu/PiP może wymagać ponownego włączenia. Oglądany odcinek ma własny identyfikator, więc zmiana kolejności nie zmienia jego identyfikatora. Odśwież stronę, aby wczytać najnowszą wersję po edycji.
- Stare linki `?v=…` i tradycyjny generator nadal działają bez Firebase. W ustawieniach starego playera można wybrać **Utwórz edytowalną kopię odcinka**. Stary link zawierający dane w URL nie może sam stać się dynamiczny; należy udostępnić nowy link `?series=ID`.

### Backend

Aplikacja webowa korzysta z Firebase Authentication (Email/Password) i Realtime Database projektu `player-9746d` (europe-west1). Konfiguracja w `firebase-client.mjs` to publiczna konfiguracja klienta, nie klucz konta serwisowego. Nie ma backendu Node ani konieczności budowania aplikacji. Reguły w `database.rules.json` pozwalają odczytać konkretną playlistę bez logowania, ale nie całą bazę. Tylko zalogowany właściciel może zapisywać; nie można przejąć rekordu przez zmianę UID ani usunąć całego playera. Reguły zostały opublikowane w projekcie. Edycja fabrycznego linku nie jest zabezpieczeniem samym w sobie — autoryzacja odbywa się w bazie.

### Testy

`node --test tests/playlist-model.test.mjs` sprawdza model danych, zgodność parametrów, odrzucanie niebezpiecznych URL, kolejność i stałe linki. Reguły można bez zapisywania testowych danych sprawdzić w **Realtime Database → Rules → Rules playground** (odczyt bez logowania, zapis bez logowania, zapis z poprawnym/niepoprawnym UID).


Test przeglądarkowy (izoluje Firebase przez mock, nie tworzy kont ani danych produkcyjnych):
```bash
npm install --no-save playwright
npx playwright install chromium
ffmpeg -f lavfi -i color=c=purple:s=320x180:r=24 -t 2 -c:v libvpx-vp9 -pix_fmt yuv420p -y sample.webm
python -m http.server 8765
# W drugim terminalu:
node tests/browser-smoke.cjs
```
Plik sample.webm jest wyłącznie lokalnym materiałem testowym. Test sprawdza generator, zapis i edycję, zmianę kolejności, odmowę edycji innego użytkownika w UI, menu odcinków, stare linki oraz automatyczne przełączanie po zakończeniu wideo.


Test pomijania endingu i kompaktowego paska (lokalne wideo testowe, Firebase zastąpiony mockiem):
```bash
ffmpeg -f lavfi -i color=c=purple:s=320x180:r=24 -t 30 -c:v libvpx-vp9 -pix_fmt yuv420p -y ending-sample.webm
# Uruchom serwer i zainstaluj Playwright jak wyżej.
node tests/ending-smoke.cjs
```
Sprawdza automatyczne przejście do następnego odcinka, zatrzymanie odliczania przy pauzie, anulowanie, zachowanie scen po endingu, wyłączenie automatycznego pomijania i kompaktowy układ na komputerze oraz telefonie.
