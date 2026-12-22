# Logi — Karakter Sketsa Logika

Paket ini berisi karakter **Logi** dalam bentuk **kode** (bisa digambar ulang di pose apa pun) dan **PNG transparan** yang siap dipakai.

## Isi folder

```
logi_character/
├── logi.py            ← kode karakter Logi (semua sudut pandang + ekspresi + pose)
├── lib.py             ← kit gaya sketsa: garis spidol bergetar, stabilo, kertas buku, teks
├── export_logi.py     ← script untuk membuat ulang semua PNG
├── requirements.txt
├── fonts/             ← Kalam, Patrick Hand, Permanent Marker (lisensi OFL/Apache, bebas dipakai)
└── png/
    ├── SHEET_model.png        ← model sheet: depan, samping, belakang + palet warna + ciri wajib
    ├── SHEET_turnaround.png   ← 6 sudut pandang
    ├── SHEET_ekspresi.png     ← 12 ekspresi
    ├── SHEET_pose.png         ← 13 pose
    ├── 1_turnaround/          ← badan utuh: depan, 3/4 kanan, samping kanan, belakang, samping kiri, 3/4 kiri
    ├── 2_kepala_turnaround/   ← kepala saja, 6 sudut yang sama
    ├── 3_ekspresi/            ← netral, senyum, senang, kaget, bingung, mikir, serius, lega, ngomong, sedih, pusing, panik
    ├── 4_pose/                ← berdiri, dadah, nunjuk kiri/kanan/atas, kaget, garuk kepala, lap keringat,
    │                            tangan di pinggang, semangat, duduk, jalan samping, terbang
    └── 5_profil/              ← foto profil 1024×1024 (latar biru, kedua tangan ke bawah)
```

Semua PNG di subfolder berlatar **transparan**, jadi bisa langsung ditaruh di editor video atau dijadikan referensi untuk AI image/video generator.

## Desain terkunci (jangan diubah)

- Rambut hitam berantakan, poni runcing tidak rata, ada **jambul melingkar (cowlick)** di atas kepala
- Mata anime tajam warna **biru-abu**, alis tegas
- **Kacamata half-rim** (bingkai hanya di bagian atas)
- Leher selalu terlihat, kulit peach
- **Kaos V-neck lengan pendek biru-abu** (warna branding Sketsa Logika)
- Gaya: garis spidol hitam tebal yang sedikit bergetar, di atas kertas buku bergaris

| Bagian | Hex |
|---|---|
| Kulit | `#f6c9a8` |
| Bayangan kulit | `#e7a985` |
| Rambut | `#1b1b22` |
| Kaos (branding) | `#6f8daa` |
| Kaos bayangan | `#58748f` |
| Celana | `#2f3a4a` |
| Mata | `#5d7d99` / gelap `#2f4459` |
| Garis spidol | `#1d1d26` |
| Sepatu | `#22252c` |

## Cara pakai kodenya

```bash
pip install -r requirements.txt
python export_logi.py          # membuat ulang semua PNG ke folder png/
```

Menggambar Logi sendiri:

```python
import numpy as np, skia
from PIL import Image
from lib import *
from logi import logi

arr = np.zeros((1080, 1920, 4), np.uint8)
c = skia.Surface(arr).getCanvas()
set_time(1.0)                 # waktu animasi (kedip & garis bergetar ikut waktu ini)
paper(c)                      # latar kertas buku
logi(c, 960, 360, 1.0, view="front", eyes="happy", mouth="grin", armR=(-50, -100))
Image.fromarray(arr[..., :3]).save("logi.png")
```

### Parameter `logi(c, x, y, s, rot, seed, **opsi)`

- `x, y` = titik tengah kepala; `s` = skala (1.0 ≈ tinggi badan 520 px); `rot` = rotasi derajat
- `view`: `"front"`, `"threequarter"`, `"side"`, `"back"`
- `facing`: `"right"` / `"left"` (untuk samping & 3/4)
- `eyes`: `"normal"`, `"wide"`, `"squint"`, `"happy"`, `"closed"`, `"spiral"`
- `mouth`: `"smile"`, `"grin"`, `"open"`, `"o"`, `"flat"`, `"wavy"`, `"frown"`
- `look=(x, y)` arah lirikan (-1..1), `brow` (+ = serius/marah, − = khawatir), `head_tilt` (derajat)
- `armL`, `armR` = (sudut lengan atas, sudut lengan bawah) dalam derajat; 0 = ke kanan layar, 90 = ke bawah, −90 = ke atas
- `legs`: `"stand"`, `"sit"`, `"fly"`; `legL`, `legR` = sudut kaki
- `body=False` → kepala saja; `sweat`, `blush` → `True/False`; `blink=False` → matikan kedip otomatis
- `props=fungsi(c, hands)` → untuk menggambar benda di tangan (posisi tangan ada di `hands["L"]` / `hands["R"]`)

Untuk animasi, panggil `set_time(t)` setiap frame. Garis akan "bergetar" 8× per detik seperti gambar tangan, dan Logi berkedip otomatis.

## Prompt untuk AI generator (konsisten dengan desain ini)

```
CHARACTER (Logi, keep consistent): handsome anime-style young man, messy black hair with uneven spiky fringe and a curled cowlick on top, sharp blue-grey anime eyes with defined brows, half-rim glasses (frame only on top), visible neck, peach skin tone, blue-grey short-sleeve V-neck t-shirt, dark navy pants. 2D hand-drawn sketch style, thick black marker outlines, notebook paper texture.
```

Lampirkan `png/SHEET_model.png` sebagai gambar referensi supaya hasilnya lebih konsisten.
