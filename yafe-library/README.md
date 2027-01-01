# יפה – הוצאה לאור · ספרייה

ספריית הספרים של הוצאת יפה, לפרסום ב-GitHub Pages.

## מבנה

- `index.html` – דף הספרייה (ארבעה מדפים: קודש, היסטוריה, חכמה, ויצירה ואמנות, ושולחן קריאה)
- `books.js` / `books.json` – נתוני הספרים (שם, מחבר, מדף, תוכן הדש, נתיבי קבצים)
- `books/<slug>/` – תיקייה לכל ספר: `cover.png`, `spine.png`, וקובץ ה-EPUB
- `assets/textures/` – מרקמי עץ וקלף
- `assets/figurines/` – הדמויות הפיקסריות היושבות על המדפים

## העלאה לגיטהאב

1. צרו מאגר חדש (למשל `yafe-library`) והעלו אליו את כל תוכן התיקייה הזו.
2. ב-Settings > Pages בחרו Branch: `main`, Folder: `/ (root)`.
3. האתר יעלה בכתובת `https://<username>.github.io/yafe-library/`.

## הוספת ספר חדש

1. צרו תיקייה `books/<slug>/` עם `cover.png`, `spine.png` וקובץ EPUB (ואם יש, גם PDF).
2. הוסיפו רשומה ב-`books.js` (וב-`books.json`): מדף (`kodesh` / `history` / `chochma`), שם, מחבר, שורת משנה, תוכן דש ונתיבים. אם יש PDF, מלאו את שדה `pdf` והכפתור יופעל אוטומטית.
