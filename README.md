# Player z napisami .ass

## Instalacja
Wrzuć cały folder `player/` do repo z włączonym GitHub Pages (np. `https://TWOJNICK.github.io/REPO/player/`).
Folder `jassub/` musi leżeć obok `index.html`, bo to silnik napisów (libass).

## Użycie
Otwórz `.../player/` bez parametrów, a pojawi się generator kodu `<iframe>`.

Parametry w linku:
| param | co robi |
|---|---|
| `v` | wideo (.mp4 H.264+AAC albo .webm) **wymagane** |
| `s` | napisy .ass/.ssa (możesz podać kilka razy) |
| `sl` | nazwa ścieżki napisów (w tej samej kolejności co `s`) |
| `f` | dodatkowy font .ttf/.otf/.woff2 (można powtarzać) |
| `t` | tytuł na górze |
| `p` | miniaturka (poster) |
| `c` | kolor akcentu, hex bez `#` |
| `o` | przesunięcie napisów w sekundach (np. `-0.5`) |
| `autoplay=1` | autostart (wyciszony, takie są zasady przeglądarek) |
| `notitle=1` | ukrywa tytuł |

Ścieżki mogą być względne (`v=odcinki/ep01.mp4`) albo pełne. Linki `github.com/.../blob/...` są zamieniane automatycznie na bezpośrednie.

## Gdzie trzymać pliki
- **Wideo → GitHub Releases** (do 2 GB na plik): `https://github.com/USER/REPO/releases/download/TAG/ep01.mp4`
- **Napisy i fonty → w repo** (GitHub Pages). Wtedy są na tej samej domenie co player, więc nie ma problemów z CORS.
- Zwykły plik w repo może mieć max 100 MB, więc całe odcinki zwykle się nie zmieszczą.

## Przygotowanie odcinka (ffmpeg)
```
# MKV (H.264) → MP4 bez ponownego kodowania, z szybkim startem
ffmpeg -i ep01.mkv -map 0:v:0 -map 0:a:0 -c copy -movflags +faststart ep01.mp4
# wyciągnięcie napisów .ass z MKV
ffmpeg -i ep01.mkv -map 0:s:0 ep01.ass
# wyciągnięcie fontów z MKV (wrzuć je do fonty/ i podaj przez f=)
ffmpeg -dump_attachment:t "" -i ep01.mkv
```
Jeśli wideo jest w HEVC/10-bit, trzeba przekodować do H.264: `-c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -c:a aac -b:a 160k`.

## Skróty
Spacja/K pauza · ←/→ 5 s · J/L 10 s · ↑/↓ głośność · M wycisz · F pełny ekran · C napisy · 0–9 skok o 10% · `,` `.` klatka (na pauzie)
Na player można też przeciągnąć plik .ass/.srt albo wczytać go z menu ⚙.
