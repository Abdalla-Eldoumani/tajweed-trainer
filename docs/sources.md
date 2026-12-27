# Sources and attribution

This app stands on the work of others who have made authenticated Quranic text, recitation, and tajweed data freely available. This page records what it uses and credits each source. If you reuse this project, keep these credits and honor each source's own terms.

## Quranic text and tajweed coloring

- **Quran.com Foundation API v4** (`https://api.quran.com/api/v4`). It sends each verse in two fields. `text_uthmani` has the letters. `text_uthmani_tajweed` has the colours as `<tajweed class="...">` markup, but it leaves a letter out of 454 words and joins two words in 2:181 and 13:37. So the app shows the letters of the first with the colours of the second, and `src/lib/coloured-verse.ts` puts them together. Chapter metadata, translations, tafsir, and word-by-word data also come from this API. Free, no key or account.
- **What the app writes its own way.** Two signs are placed the way the mushaf prints them: a pause sign sits on its word, and a tanween before baa is one vowel with the small meem. In two verses the markup names the wrong rule (17:7 and 75:27), and in 78 it leaves a madd or a hidden noon without its colour. Those 80 places get the colour of their rule. Nothing else about the verse changes.
- **Checked against the King Fahd text.** The letters of all 6,236 verses were compared with the King Fahd Complex's Hafs text (`text_qpc_hafs` in the same API) on 27 December 2026, and they agree. 23 verses write the same letters with another code or space.
- **Bundled snapshots.** The verses used in the lessons and quizzes are stored in `src/data/verse-snapshots.json`, so they can be read offline and the data stays fixed.

## Tajweed rules

The lessons were compared with these works on 27 December 2026, and [content-review.json](../src/data/content-review.json) has the pages for each entry. The first is a printed mushaf. The others were read on shamela.ws, which gives the page numbers of the printed books.

| Work | Author |
| --- | --- |
| Mushaf al-Tajweed (مصحف التجويد), Dar al-Ma'rifah, Damascus, 4th printing, 1420 AH, pages 49 to 62 of its appendix | |
| [al-Nashr](https://shamela.ws/book/22642) (النشر في القراءات العشر) | Ibn al-Jazari |
| [al-Tamhid](https://shamela.ws/book/8194) (التمهيد في علم التجويد) | Ibn al-Jazari |
| [al-Muqaddimah al-Jazariyyah](https://shamela.ws/book/581) (المقدمة الجزرية) | Ibn al-Jazari |
| [Tuhfat al-Atfal](https://shamela.ws/book/9632) (تحفة الأطفال) | Sulayman al-Jamzuri |
| [Hidayat al-Qari](https://shamela.ws/book/22869) (هداية القاري إلى تجويد كلام الباري) | Abd al-Fattah al-Marsafi |
| [Ghayat al-Murid](https://shamela.ws/book/7311) (غاية المريد في علم التجويد) | Atiyyah Qabil Nasr |
| [Ilal al-Wuquf](https://shamela.ws/book/30007) (علل الوقوف) | al-Sajawandi |
| [al-Muharrar](https://shamela.ws/book/13896) (المحرر في علوم القرآن) | Musa'id al-Tayyar |
| [Liqa'at Multaqa Ahl al-Hadith](https://shamela.ws/book/4382) (لقاءات ملتقى أهل الحديث بالعلماء), part 13 | Musa'id al-Tayyar |
| [Qawa'id al-Tajweed](https://shamela.ws/book/11301) (قواعد التجويد) | Abd al-Aziz al-Qari |
| [Mu'jam Ulum al-Quran](https://shamela.ws/book/38068) (معجم علوم القرآن) | Ibrahim al-Jarmi |
| [al-Mizan](https://shamela.ws/book/38104) (الميزان في أحكام تجويد القرآن) | Faryal al-Abd |
| [Fath Rabb al-Bariyyah](https://shamela.ws/book/21580) (فتح رب البرية شرح المقدمة الجزرية) | Safwat Mahmud Salim |
| [al-Wafi](https://shamela.ws/book/37615) (الوافي في كيفية ترتيل القرآن الكريم) | Ahmad al-Hafyan |
| [Lata'if al-Isharat](https://shamela.ws/book/30041) (لطائف الإشارات لفنون القراءات) | al-Qastallani |
| [al-Durr al-Nathir](https://shamela.ws/book/16999) (الدر النثير والعذب النمير) | al-Malaqi |
| [al-Rawdah al-Nadiyyah](https://shamela.ws/book/17065) (الروضة الندية شرح متن الجزرية) | Mahmud al-Abd |
| [Safahat fi Ulum al-Qira'at](https://shamela.ws/book/8639) (صفحات في علوم القراءات) | Abd al-Qayyum al-Sindi |

## Recitation audio

- **Quran.com Foundation API v4** for per-ayah audio (`/recitations/{id}/by_ayah/{key}`). The returned paths resolve to the Quran.com audio CDNs (`verses.quran.com` and the `quranicaudio.com` mirrors).
- **EveryAyah** (`https://everyayah.com`) for most of the reciters, served as per-ayah files. Their file paths are built from the folders recorded in `src/lib/reciters.ts`.
- **Warsh narration (separate):** one per-surah recitation (Younes Souilass), behind a disclaimer on the surah index and served from `https://server16.mp3quran.net`. Kept apart from the Hafs roster and the per-verse player; the app's text and tajweed colouring are Hafs an Asim.

The full roster is in `src/lib/reciters.ts`; the default is Mahmoud Khalil Al-Husary in the mu'allim (teaching) style, slow and clear for learning.

## Tajweed color scheme

The tajweed letter colors are the "new" (mushaf) scheme from the **Quranic Universal Library (QUL)**, the open data project at `github.com/TarteelAI/quranic-universal-library` that also backs the Quran.com tajweed markup. The values are transcribed verbatim from QUL into `src/lib/tajweed-colors.ts` (the single source of truth), with dark-mode variants checked for contrast.

These 17 classes aren't the 28 rules of Mushaf al-Tajweed. QUL greys every Hamzat al-Wasl, and the mushaf only the ones inside a word. QUL gives Ikhfaa, Ikhfaa Shafawi, Iqlab and Idgham colours of their own, and the mushaf has one green for the ghunnah in all of them. Idgham without Ghunnah has the same green as Idgham with Ghunnah here, and it's grey in the mushaf. A heavy Raa is dark blue in the mushaf and has no colour here.

## Fonts

Arabic is set in **Amiri**, and Qur'an text in **Amiri Quran**. The interface uses Alegreya Sans. All three are under the SIL Open Font License and served from the site itself.

`src/fonts/small-alif.woff2` holds one letter of Amiri Quran. The coloured text from Quran.com writes some small alifs with a character that Amiri Quran doesn't have, and browsers drew an alif with a hamza in its place. This font draws the small alif there. The app takes its letters from the plain text now, so this only matters if a verse comes without its plain text. `src/fonts/small-alif.py` builds it.

## Religious-content integrity

The app shows the letters and vowels of the Qur'an text as its source gives them and never writes any. [How the text is checked](../README.md#how-the-text-is-checked) is in the README.

## License

The application code is MIT licensed (see [LICENSE](../LICENSE)). That license covers this project's own source, not the Quranic text, recitation audio, or third-party data and fonts above, each of which remains under its own source's terms. If you reuse or redistribute, check those terms.
