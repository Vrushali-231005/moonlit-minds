import { createContext, useContext, useEffect, useState } from 'react'

// English text is the key. Each entry is [Hindi, Marathi]. Missing entries show English.
const D = {
  'Student': ['विद्यार्थी', 'विद्यार्थी'],
  'Teacher / Admin': ['शिक्षक / एडमिन', 'शिक्षक / ॲडमिन'],
  'Welcome back': ['आपका फिर से स्वागत है', 'पुन्हा स्वागत आहे'],
  'Username': ['यूज़रनेम', 'युजरनेम'],
  'Email': ['ईमेल', 'ईमेल'],
  'Password': ['पासवर्ड', 'पासवर्ड'],
  'Log in': ['लॉग इन करें', 'लॉग इन करा'],
  'Log out': ['लॉग आउट', 'लॉग आउट'],
  'Forgot your password? Ask your teacher to reset it.': ['पासवर्ड भूल गए? अपने शिक्षक से नया पासवर्ड लें।', 'पासवर्ड विसरलात? शिक्षकांकडून नवीन पासवर्ड घ्या.'],
  'Every mind has its own phase of shining.': ['हर मन के चमकने का अपना समय होता है।', 'प्रत्येक मनाची चमकण्याची आपली वेळ असते.'],
  'Marks, attendance and fees, in one calm place.': ['अंक, हाज़िरी और फ़ीस, सब एक जगह।', 'गुण, हजेरी आणि फी, सर्व एकाच ठिकाणी.'],
  'Wrong username or password': ['यूज़रनेम या पासवर्ड गलत है', 'युजरनेम किंवा पासवर्ड चुकीचा आहे'],
  'Too many wrong tries. Please wait 15 minutes.': ['बहुत बार गलत कोशिश हुई। 15 मिनट रुकें।', 'खूप वेळा चुकीचा प्रयत्न झाला. 15 मिनिटे थांबा.'],

  'Overview': ['सारांश', 'आढावा'],
  'Timetable': ['समय सारणी', 'वेळापत्रक'],
  'Marks': ['अंक', 'गुण'],
  'Attendance': ['हाज़िरी', 'हजेरी'],
  'Fees': ['फ़ीस', 'फी'],
  'Complaints': ['शिकायतें', 'तक्रारी'],
  'Hello, {name}': ['नमस्ते, {name}', 'नमस्कार, {name}'],
  'Class {c}': ['कक्षा {c}', 'इयत्ता {c}'],
  'Roll no.': ['रोल नंबर', 'रोल नंबर'],
  'Joined': ['प्रवेश तारीख', 'प्रवेश दिनांक'],
  'Parent': ['अभिभावक', 'पालक'],
  'School': ['स्कूल', 'शाळा'],
  'Days absent: {n}': ['अनुपस्थित दिन: {n}', 'गैरहजर दिवस: {n}'],
  'Average score': ['औसत अंक', 'सरासरी गुण'],
  'Up {n} points recently': ['हाल में {n} अंक बढ़े', 'अलीकडे {n} गुणांनी वाढ'],
  'Down {n} points recently': ['हाल में {n} अंक घटे', 'अलीकडे {n} गुणांनी घट'],
  'Fee balance': ['बाकी फ़ीस', 'बाकी फी'],
  'All paid': ['पूरी फ़ीस जमा', 'सर्व फी भरली'],
  'Open complaints': ['खुली शिकायतें', 'प्रलंबित तक्रारी'],
  "Today's classes": ['आज की कक्षाएँ', 'आजचे वर्ग'],
  'No class today.': ['आज कोई कक्षा नहीं है।', 'आज वर्ग नाही.'],
  'Full timetable': ['पूरी समय सारणी', 'संपूर्ण वेळापत्रक'],
  'Latest test': ['पिछली परीक्षा', 'शेवटची चाचणी'],
  'All marks': ['सभी अंक', 'सर्व गुण'],
  'No test marks yet.': ['अभी कोई अंक नहीं हैं।', 'अजून गुण उपलब्ध नाहीत.'],
  'Fee to pay': ['भरने वाली फ़ीस', 'भरायची फी'],
  'View and pay': ['देखें और भरें', 'पहा आणि भरा'],
  'Nothing to pay right now.': ['अभी कोई फ़ीस बाकी नहीं है।', 'सध्या कोणतीही फी बाकी नाही.'],
  'Timetable has not been added yet.': ['समय सारणी अभी जोड़ी नहीं गई है।', 'वेळापत्रक अजून जोडलेले नाही.'],
  'Timetable could not be loaded.': ['समय सारणी लोड नहीं हो सकी।', 'वेळापत्रक लोड होऊ शकले नाही.'],
  'Today': ['आज', 'आज'],
  'No class': ['कक्षा नहीं', 'वर्ग नाही'],

  'Improvement': ['सुधार', 'प्रगती'],
  '{n} points': ['{n} अंक', '{n} गुण'],
  'Needs at least 2 tests': ['कम से कम 2 परीक्षाएँ चाहिए', 'किमान 2 चाचण्या आवश्यक'],
  'Last {n} test(s) compared with the {n} before': ['पिछली {n} परीक्षाओं की तुलना उससे पहले की {n} से', 'शेवटच्या {n} चाचण्यांची आधीच्या {n} शी तुलना'],
  'Tests taken': ['दी गई परीक्षाएँ', 'दिलेल्या चाचण्या'],
  '{n} missed': ['{n} छूटी', '{n} चुकल्या'],
  'Progress over time (%)': ['समय के साथ प्रगति (%)', 'काळानुसार प्रगती (%)'],
  'Score': ['अंक', 'गुण'],
  'Class average': ['कक्षा का औसत', 'वर्गाची सरासरी'],
  'Date': ['तारीख', 'दिनांक'],
  'Test': ['परीक्षा', 'चाचणी'],
  'Subject': ['विषय', 'विषय'],
  'Remark': ['टिप्पणी', 'शेरा'],
  'Overall attendance': ['कुल हाज़िरी', 'एकूण हजेरी'],
  'Present': ['उपस्थित', 'हजर'],
  'Absent': ['अनुपस्थित', 'गैरहजर'],
  '{n} of them late': ['इनमें {n} बार देर से', 'त्यापैकी {n} वेळा उशिरा'],
  '{n} on leave': ['{n} छुट्टी पर', '{n} रजेवर'],
  'Month': ['महीना', 'महिना'],
  'present': ['उपस्थित', 'हजर'],
  'absent': ['अनुपस्थित', 'गैरहजर'],
  'late': ['देर से', 'उशिरा'],
  'leave': ['छुट्टी', 'रजा'],
  'not marked': ['दर्ज नहीं', 'नोंद नाही'],
  'No complaints. All good.': ['कोई शिकायत नहीं। सब बढ़िया।', 'कोणतीही तक्रार नाही. सर्व छान.'],
  'open': ['खुली', 'प्रलंबित'],
  'resolved': ['सुलझी', 'सोडवली'],
  'paid': ['जमा', 'भरली'],
  'due': ['बाकी', 'बाकी'],
  'overdue': ['तारीख निकल गई', 'मुदत संपली'],
  'part paid': ['आंशिक जमा', 'अंशतः भरली'],

  'No fees have been added yet.': ['अभी कोई फ़ीस नहीं जोड़ी गई है।', 'अजून फी जोडलेली नाही.'],
  'balance {a}': ['बाकी {a}', 'बाकी {a}'],
  '{a} is being checked (UTR {u})': ['{a} की जाँच हो रही है (UTR {u})', '{a} ची पडताळणी सुरू आहे (UTR {u})'],
  'Your last payment (UTR {u}) could not be verified. Please contact your teacher.': ['आपका पिछला भुगतान (UTR {u}) पुष्टि नहीं हो सका। शिक्षक से संपर्क करें।', 'तुमचे मागील पेमेंट (UTR {u}) पडताळता आले नाही. शिक्षकांशी संपर्क साधा.'],
  'Receipt {n}': ['रसीद {n}', 'पावती {n}'],
  'Pay fee': ['फ़ीस भरें', 'फी भरा'],
  'Pay fee for {m}': ['{m} की फ़ीस भरें', '{m} ची फी भरा'],
  'No QR code has been added yet. Please pay at the centre.': ['QR कोड अभी नहीं जोड़ा गया है। कृपया केंद्र पर भुगतान करें।', 'QR कोड अजून जोडलेला नाही. कृपया केंद्रावर फी भरा.'],
  'Open a UPI app (on phone)': ['UPI ऐप खोलें (फ़ोन पर)', 'UPI ॲप उघडा (फोनवर)'],
  'After paying, enter the transaction ID. Your fee shows as paid once your teacher checks it.': ['भुगतान के बाद ट्रांज़ैक्शन ID लिखें। शिक्षक की जाँच के बाद फ़ीस जमा दिखेगी।', 'पेमेंट केल्यावर ट्रान्झॅक्शन ID लिहा. शिक्षकांनी तपासल्यावर फी भरलेली दिसेल.'],
  'Amount paid (₹)': ['भरी गई राशि (₹)', 'भरलेली रक्कम (₹)'],
  'Transaction ID (UTR)': ['ट्रांज़ैक्शन ID (UTR)', 'ट्रान्झॅक्शन ID (UTR)'],
  'I have paid': ['मैंने भुगतान कर दिया', 'मी पेमेंट केले आहे'],
  'Sent to your teacher for checking': ['जाँच के लिए शिक्षक को भेज दिया', 'तपासणीसाठी शिक्षकांकडे पाठवले'],
  'Please log in again': ['कृपया फिर से लॉग इन करें', 'कृपया पुन्हा लॉग इन करा'],
  'Fee record not found': ['फ़ीस का रिकॉर्ड नहीं मिला', 'फीची नोंद सापडली नाही'],
  'Enter an amount up to the balance due': ['बाकी राशि तक की रकम लिखें', 'बाकी रकमेइतकी किंवा कमी रक्कम लिहा'],
  'Enter the UPI transaction ID (UTR) from your payment app': ['अपने पेमेंट ऐप से UPI ट्रांज़ैक्शन ID (UTR) लिखें', 'पेमेंट ॲपमधील UPI ट्रान्झॅक्शन ID (UTR) लिहा'],
  'A payment for this month is already waiting for approval': ['इस महीने का एक भुगतान पहले से जाँच में है', 'या महिन्याचे एक पेमेंट आधीच तपासणीत आहे'],
  'Loading…': ['लोड हो रहा है…', 'लोड होत आहे…'],
}

const LANGS = [['en', 'English', 'en-IN'], ['hi', 'हिन्दी', 'hi-IN-u-nu-latn'], ['mr', 'मराठी', 'mr-IN-u-nu-latn']]
const fill = (s, v) => v ? s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m) : s

// Without a provider (the admin screens) everything stays in English.
const Ctx = createContext({ lang: 'en', locale: 'en-IN', t: fill, setLang: () => {} })
export const useLang = () => useContext(Ctx)

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => { try { return localStorage.getItem('mm_lang') || 'en' } catch { return 'en' } })
  const i = Math.max(0, LANGS.findIndex((l) => l[0] === lang))
  useEffect(() => {
    try { localStorage.setItem('mm_lang', lang) } catch { /* private mode */ }
    document.documentElement.lang = lang
    return () => { document.documentElement.lang = 'en' }
  }, [lang])
  const t = (s, v) => fill((i && D[s]?.[i - 1]) || s, v)
  return <Ctx.Provider value={{ lang, locale: LANGS[i][2], t, setLang }}>{children}</Ctx.Provider>
}

export function LangSwitch() {
  const { lang, setLang } = useLang()
  return (
    <div className="lang" role="group" aria-label="Language">
      {LANGS.map(([code, name]) => <button type="button" key={code} lang={code} className={code === lang ? 'on' : ''} aria-pressed={code === lang} onClick={() => setLang(code)}>{name}</button>)}
    </div>
  )
}
