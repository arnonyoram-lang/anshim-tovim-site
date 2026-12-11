// הכתובות שגוגל מכיר היום באתר הישן (SITE123) – מפת האתר הישנה, נסרקה 11.12.2026.
// כל אחת מהן חייבת להמשיך לעבוד באתר החדש. משמש את check.mjs (בדיקה מקומית) ואת check-live.mjs (בדיקה באוויר).
export const OLD = ['', 'עובדים-זרים', 'השמת-כא-לענף-הבניין', 'משרות-חדשות', 'about-1', 'שירותים', 'פרויקטים',
  'פרויקטים/item-id-64ef6efc947d6', 'פרויקטים/item-id-64ef6f28a8abd', 'פרויקטים/item-id-64ef6f56e72cd', 'פרויקטים/item-id-64ef6f570a5ef',
  'פרויקטים/item-id-64ef6f656d54e', 'פרויקטים/item-id-64ef6f65232a7', 'פרויקטים/item-id-64ef6f655f257', 'פרויקטים/item-id-64ef6f710e4bd',
  'מאמרים', 'מאמרים/9-steps-to-starting-a-business', 'מאמרים/7-big-things-a-start-up-must-have-to-succeed', 'מאמרים/how-to-make-extra-money',
  'מאמרים/boost-your-income', 'מאמרים/how-to-motivate-employees', 'מאמרים/how-to-pick-a-name-for-your-startup',
  'contact', 'terms', 'privacy', 'accessibility'];

// הגרסה בערבית שהאתר הישן תרגם לבד (/t-ar-jo/...) – מופנית לדף העברי המקביל.
export const OLD_ALL = [...OLD, ...OLD.map(p => 't-ar-jo' + (p ? '/' + p : ''))];
