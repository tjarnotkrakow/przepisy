// osascript -l JavaScript spell.js words.txt  → prints the words the macOS Polish spell checker does not know
ObjC.import('AppKit'); ObjC.import('Foundation');
function run(argv) {
  const sc = $.NSSpellChecker.sharedSpellChecker; sc.setLanguage('pl');
  const txt = $.NSString.stringWithContentsOfFileEncodingError(argv[0], $.NSUTF8StringEncoding, null).js;
  return txt.split('\n').filter(w => w && sc.checkSpellingOfStringStartingAt(w, 0).length > 0).join('\n');
}
