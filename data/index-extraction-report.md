# Index / Surah-start-page extraction report

**Edition:** *The Holy Qur'an — Arabic Text and English Translation*, translated by Maulawi Sher Ali, with the alternative translation of, and footnotes to, some verses by Hadrat Mirza Tahir Ahmad. New-font *Khatt-e-Manzoor* edition, Islam International Publications Ltd., UK 2021. ISBN 978-1-84880-022-9.

**Image set:** 1028 images, `Holy-Quran-English-0001.png` … `Holy-Quran-English-1028.png`. `data/pages.json` maps 1:1 and in order: image/page number *N* → `pages.json[N-1]` → file `…-NNNN.png`.

**Generated:** 2026-12-07

---

## 1. Key finding (important)

The user's premise — that the **فهرس at the end of the book maps surah names to page numbers** — is only partly correct.

* The **end matter does contain an "Index"**, but it is a **topical/subject index** (e.g. *"ABRAHAM — builds the House of Allah, 2:128"*). Its own header says:
  > *"Reference to chapters is given before colon followed by reference to verse(s)."*
  It references **chapter:verse**, **not page numbers**, so it cannot be used directly as a surah→page table.
* The actual **surah → page table is at the FRONT of the book**: a printed **"CONTENTS"** table on images **0005–0008**, plus an **"Alphabetical List of Chapters with Page Numbers"** and **"List of Parts with Page Numbers"** on image **0009**.

Fortunately the front contents table gives a clean, complete mapping for all 114 surahs, and it cross-checks against real chapter-heading pages (see §4).

---

## 2. Where the index / contents pages are

| Images | Printed pages | Content |
|---|---|---|
| 0001 | cover | Title / cover |
| 0002 | — | Blank (5 KB image, mean=0) |
| 0003–0004 | front matter | Half-title / title & copyright page (edition identified on 0004) |
| **0005–0008** | front matter (roman) | **CONTENTS — table of chapters with page numbers (ch. 1–114)** |
| **0009** | front matter | **List of Parts with Page Numbers** + **Alphabetical List of Chapters with Page Numbers** |
| 0010 | 1 (roman? no) | Publisher's Note |
| 0011–0015 | front matter | Foreword, transliteration system, pause symbols |
| 0016 | — | Blank (5 KB) |
| **0017** | **1** | **First Qur'an page — Al-Fatihah** |
| … | … | Qur'an text + English translation |
| 0958 | 942 | Prayer at completion of recitation |
| 0959–0961 | 943–945 | Some Arabic Words Explained |
| **0962** | — | **Blank** (separates text from index) |
| **0963–1019** | **947–1003** | **INDEX (topical; chapter:verse references, 57 images)** |
| 1020 | 1004 | Explanatory List of some Quranic Words and Expressions |
| 1021–1028 | 1005–1012 | List of References of Proposed Translations |

Notes:
* The end index **starts at image 0963** (page begins with the word "Index" and the "AARON" entry) and **ends at image 1019** (last entry "ZACHARIAH"). Image 0962 is blank; image 1019 is mostly empty.
* The end index letter range confirms it is a single alphabetical subject index, not a surah table.

---

## 3. Book page offset

**Offset = +16 images.**

```
image_page_number = printed_page_number + 16
printed_page_number = image_page_number - 16
```

Images 1–16 are front matter (cover, copyright, contents, forewords, transliteration notes, blank leaves). Image **0017 = printed page 1 = Al-Fatihah**.

Independent confirmations of the offset:

| Printed page | Expected image | Actual image content (OCR) |
|---|---|---|
| 1 | 17 | Chapter 1 — AL-FATIHAH |
| 2 | 18 | AL-BAQARAH |
| 67 | 83 | AL-E-IMRAN |
| 105 | 121 | Chapter 4 — AN-NISA' |
| 413 | 429 | Chapter 18 — AL-KAHF |
| 526 | 542 | Part 19 — ASH-SHU'ARA' |
| 640 | 656 | Chapter 36 — YA SIN |
| 686 | 702 | AL-MU'MIN (Ghafir) |
| 845 | 861 | Chapter 67 — AL-MULK |
| 889 | 905 | Chapter 78 — AN-NABA' |
| 921 | 937 | AL-LAIL |
| 937 | 953 | Chapter 105 — AL-FIL |
| 941 | 957 | Chapter 113 — AL-FALAQ; AN-NAS follows on same page |
| **947 (Index)** | **963** | **"Index" — AARON entry** |
| **942 (Prayer)** | **958** | **"Prayer offered at the completion…"** |
| **1004 (Explan. list)** | **1020** | **"Explanatory List of some Quranic Words…"** |
| **1005 (References)** | **1021** | **"List of References of Proposed Translations"** |

Offset is therefore **high confidence**.

> **App coordinate note:** `assets/js/app.js` uses `state.pages[startPage - 1]`, so `startPage` must be the **image/page array number (1-based)**, i.e. `printedPage + 16`. Al-Fatihah is `startPage: 17`, not `1`.

---

## 4. Extracted surah start-page mapping

Source: printed CONTENTS table on images 0005–0008. Pages 0005 (ch. 1–25) and 0009 (alphabetical list) OCR'd cleanly. For images 0006–0008 the **page-number column was cropped and OCR'd separately** (clean digits); chapter numbers were assigned by contiguous sequence and the count matches exactly:

* image 0006 → 33 numbers (526…813) = chapters 26–58
* image 0007 → 33 numbers (818…919) = chapters 59–91
* image 0008 → 23 numbers (921…941) = chapters 92–114

`startPage` below is the app/image page number used in `data/surahs_startpages.guess.json` (`printedPage + 16`).

| # | Surah | Printed p. | startPage (image) |
|---:|---|---:|---:|
| 1 | Al-Fatihah | 1 | 17 |
| 2 | Al-Baqarah | 2 | 18 |
| 3 | Ali 'Imran | 67 | 83 |
| 4 | An-Nisa | 105 | 121 |
| 5 | Al-Ma'idah | 146 | 162 |
| 6 | Al-An'am | 175 | 191 |
| 7 | Al-A'raf | 207 | 223 |
| 8 | Al-Anfal | 243 | 259 |
| 9 | At-Tawbah | 257 | 273 |
| 10 | Yunus | 284 | 300 |
| 11 | Hud | 305 | 321 |
| 12 | Yusuf | 326 | 342 |
| 13 | Ar-Ra'd | 346 | 362 |
| 14 | Ibrahim | 355 | 371 |
| 15 | Al-Hijr | 365 | 381 |
| 16 | An-Nahl | 375 | 391 |
| 17 | Al-Isra | 396 | 412 |
| 18 | Al-Kahf | 413 | 429 |
| 19 | Maryam | 431 | 447 |
| 20 | Ta-Ha | 442 | 458 |
| 21 | Al-Anbiya | 458 | 474 |
| 22 | Al-Hajj | 473 | 489 |
| 23 | Al-Mu'minun | 487 | 503 |
| 24 | An-Nur | 500 | 516 |
| 25 | Al-Furqan | 515 | 531 |
| 26 | Ash-Shu'ara | 526 | 542 |
| 27 | An-Naml | 543 | 559 |
| 28 | Al-Qasas | 557 | 573 |
| 29 | Al-Ankabut | 573 | 589 |
| 30 | Ar-Rum | 585 | 601 |
| 31 | Luqman | 595 | 611 |
| 32 | As-Sajdah | 601 | 617 |
| 33 | Al-Ahzab | 606 | 622 |
| 34 | Saba | 621 | 637 |
| 35 | Fatir | 631 | 647 |
| 36 | Ya-Sin | 640 | 656 |
| 37 | As-Saffat | 650 | 666 |
| 38 | Sad | 663 | 679 |
| 39 | Az-Zumar | 673 | 689 |
| 40 | Ghafir | 686 | 702 |
| 41 | Fussilat | 700 | 716 |
| 42 | Ash-Shura | 710 | 726 |
| 43 | Az-Zukhruf | 720 | 736 |
| 44 | Ad-Dukhan | 731 | 747 |
| 45 | Al-Jathiyah | 736 | 752 |
| 46 | Al-Ahqaf | 742 | 758 |
| 47 | Muhammad | 749 | 765 |
| 48 | Al-Fath | 756 | 772 |
| 49 | Al-Hujurat | 763 | 779 |
| 50 | Qaf | 767 | 783 |
| 51 | Adh-Dhariyat | 772 | 788 |
| 52 | At-Tur | 778 | 794 |
| 53 | An-Najm | 783 | 799 |
| 54 | Al-Qamar | 788 | 804 |
| 55 | Ar-Rahman | 793 | 809 |
| 56 | Al-Waqi'ah | 799 | 815 |
| 57 | Al-Hadid | 806 | 822 |
| 58 | Al-Mujadalah | 813 | 829 |
| 59 | Al-Hashr | 818 | 834 |
| 60 | Al-Mumtahanah | 823 | 839 |
| 61 | As-Saff | 827 | 843 |
| 62 | Al-Jumu'ah | 830 | 846 |
| 63 | Al-Munafiqun | 832 | 848 |
| 64 | At-Taghabun | 835 | 851 |
| 65 | At-Talaq | 838 | 854 |
| 66 | At-Tahrim | 842 | 858 |
| 67 | Al-Mulk | 845 | 861 |
| 68 | Al-Qalam | 849 | 865 |
| 69 | Al-Haqqah | 854 | 870 |
| 70 | Al-Ma'arij | 859 | 875 |
| 71 | Nuh | 863 | 879 |
| 72 | Al-Jinn | 867 | 883 |
| 73 | Al-Muzzammil | 871 | 887 |
| 74 | Al-Muddaththir | 874 | 890 |
| 75 | Al-Qiyamah | 878 | 894 |
| 76 | Al-Insan | 881 | 897 |
| 77 | Al-Mursalat | 885 | 901 |
| 78 | An-Naba | 889 | 905 |
| 79 | An-Nazi'at | 892 | 908 |
| 80 | Abasa | 895 | 911 |
| 81 | At-Takwir | 898 | 914 |
| 82 | Al-Infitar | 900 | 916 |
| 83 | Al-Mutaffifin | 902 | 918 |
| 84 | Al-Inshiqaq | 905 | 921 |
| 85 | Al-Buruj | 907 | 923 |
| 86 | At-Tariq | 909 | 925 |
| 87 | Al-A'la | 910 | 926 |
| 88 | Al-Ghashiyah | 912 | 928 |
| 89 | Al-Fajr | 914 | 930 |
| 90 | Al-Balad | 917 | 933 |
| 91 | Ash-Shams | 919 | 935 |
| 92 | Al-Lail | 921 | 937 |
| 93 | Ad-Duha | 923 | 939 |
| 94 | Al-Inshirah | 924 | 940 |
| 95 | At-Tin | 925 | 941 |
| 96 | Al-Alaq | 926 | 942 |
| 97 | Al-Qadr | 928 | 944 |
| 98 | Al-Bayyinah | 929 | 945 |
| 99 | Az-Zilzal | 931 | 947 |
| 100 | Al-Adiyat | 932 | 948 |
| 101 | Al-Qari'ah | 933 | 949 |
| 102 | At-Takathur | 934 | 950 |
| 103 | Al-Asr | 935 | 951 |
| 104 | Al-Humazah | 936 | 952 |
| 105 | Al-Fil | 937 | 953 |
| 106 | Quraish | 937 | 953 |
| 107 | Al-Ma'un | 938 | 954 |
| 108 | Al-Kauthar | 938 | 954 |
| 109 | Al-Kafirun | 939 | 955 |
| 110 | An-Nasr | 939 | 955 |
| 111 | Al-Lahab | 940 | 956 |
| 112 | Al-Ikhlas | 940 | 956 |
| 113 | Al-Falaq | 941 | 957 |
| 114 | An-Nas | 941 | 957 |

Consecutive surahs sharing the same printed page (e.g. 105/106, 107/108, 109/110, 111/112, 113/114) are genuine — small surahs share one page, and this was visually confirmed for 113/114 on image 0957 (Al-Falaq at top, An-Nas at bottom).

---

## 5. Parts (juz) list found on image 0009

Printed page numbers as printed in the book (add +16 for image/startPage):

`Part 1 = 1, 2 = 29, 3 = 36, 4 = 84, 5 = 111, 6 = 138, 7 = 165, 8 = 194, 9 = 222, 10 = 249, 11 = 275, 12 = 306, 13 = 335, 14 = 365, 15 = 396, 16 = 425, 17 = 458, 18 = 487, 19 = 518, 20 = 551, 21 = 580, 22 = 611, 23 = 642, 24 = 678, 25 = 707, 26 = 742, 27 = 774, 28 = 813, 29 = 845, 30 = 889.`

> **Warning:** the current `data/juz.json` is **not** this book's mapping. It uses evenly-spaced guesses `1, 35, 69, 103, …` which match neither the printed parts list nor the +16 image offset. It should be regenerated from the list above (e.g. Juz 1 `startPage: 17`, Juz 2 `startPage: 45`, …), after the same visual check.

---

## 6. Confidence

| Item | Confidence | Basis |
|---|---|---|
| Edition identification | High | Copyright page image 0004 |
| Contents pages location (0005–0008) | High | OCR headings + clean page-number column |
| Surah printed-page numbers | High | Number column OCR'd clean, monotonic, count matches 33/33/23 |
| Image↔printed offset (+16) | High | 17 independent cross-checks incl. index/appendices |
| startPage values in guess JSON | High | All derived from printed table; 21 chapter starts OCR-verified (ch. 1,2,3,4,10,18,26,30,31,36,40,50,60,67,70,78,92,100,105,113,114) |
| End index = topical index, not surah page table | High | Index header text + sample entries reference chapter:verse |

OCR was performed with Tesseract 5.3.4 (`eng`, `ara`) at 1 thread/page. No image was visually inspected by a human in this task; conclusions are OCR/text-based, so a quick human spot-check of the pages listed below is still recommended.

---

## 7. Recommended next step (manual visual verification)

1. Open these images (local copies in `/tmp/opencode/quran-pages/`) and confirm:
   * `0005.png` … `0008.png` — the CONTENTS table (spot-check chapter 1, 26, 59, 92, 114 pages).
   * `0009.png` — parts + alphabetical chapter lists.
   * `0017.png` — Al-Fatihah heading (printed page 1).
   * `0957.png` — Al-Falaq top / An-Nas bottom (printed 941).
   * `0963.png` — first Index page (printed 947) and `1019.png` last Index page.
2. If confirmed, merge `data/surahs_startpages.guess.json` → `data/surahs.json` (`startPage` = value from the guess file; keep `printedPage`/confidence metadata if useful).
3. Decide how the UI should display page numbers: the app's page counter will show **17** for Al-Fatihah because 16 front-matter images precede it. Either accept this, or add a display offset of −16 for pages ≥ 17 (only cosmetic).
4. Fix `data/juz.json` using the printed parts list in §5 (+16), since the current values are inaccurate.
5. Optional: keep the end topical Index pages (0963–1019) as a separate in-app subject index; they map to *surah:ayah*, which could be linked to the reader via verse lookup.

---

## 8. Files created / used

Created:
* `/mnt/projects/10.com.ly/data/surahs_startpages.guess.json` — all 114 surahs with `printedPage`, `startPage`, 0-based image index, confidence, and verification flags.
* `/mnt/projects/10.com.ly/data/index-extraction-report.md` — this report.

Downloaded images and OCR text (scratch, not part of the repo):
* `/tmp/opencode/quran-pages/NNNN.png` — sampled pages (first 5, last 40, front matter 6–25, 939–961, middle samples).
* `/tmp/opencode/quran-pages/ocr/NNNN.eng.txt` — English OCR output.
* `/tmp/opencode/quran-pages/ocr_ara/NNNN.ara.txt` — Arabic OCR output (partial run).
* `/tmp/opencode/quran-pages/crop_0006_pg.png`, `crop_0007_pg.png`, `crop_0008_pg.png` — cropped page-number columns.

Nothing in the existing project was deleted or modified; `data/pages.json`, `data/surahs.json` and `data/juz.json` are untouched.

---

## 9. Independent verification against the publisher's PDF

After the extraction above, the official PDF of the same edition was located online:

- **Source:** https://files.alislam.cloud/pdf/Holy-Quran-English.pdf
- **Edition:** *The Holy Qur'an — Arabic Text and English Translation*, Maulawi Sher Ali, Khatt-e-Manzoor 2021, Islam International Publications (ISBN 978-1-84880-022-9).

Its printed **CONTENTS** table matches the extracted surah start pages exactly, e.g.:

| Surah | Printed | Image (startPage) |
|---|---:|---:|
| Al-Fatihah | 1 | 17 |
| Al-Baqarah | 2 | 18 |
| Al-e-Imran | 67 | 83 |
| Al-Kahf | 413 | 429 |
| Ya Sin | 640 | 656 |
| Al-Mulk | 845 | 861 |
| Al-Falaq / An-Nas | 941 | 957 |

The official **List of Parts** also confirms the juz starts, with one correction to §5:

- **Part 3 = printed page 56** (not 36). `data/juz.json` was corrected to `startPage: 72`.
- All other parts match §5.

This is an independent confirmation of both the **+16 offset** and the **surah start-page table**.
