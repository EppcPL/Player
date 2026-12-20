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
- Pomijanie openingu i endingu, ręcznie albo automatycznie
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
