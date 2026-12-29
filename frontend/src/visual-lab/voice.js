// Authored captions only. Never send learner input to a speech service.
const guides={
 python:['Assignment moves a name, not the value.','नाम बदलने से पुरानी वैल्यू नहीं बदलती।','प्लेयर नाम मीरा को दिखाता है। तीर की दिशा देखिए।','अब ओरिजिनल और प्लेयर दोनों एक ही नाम मीरा को दिखाते हैं।','प्लेयर को नोवा दिया। सिर्फ उसका तीर बदला। ओरिजिनल अभी भी मीरा है।','प्रिंट में जिस नाम को चुना है उसका तीर देखिए।','मीरा, क्योंकि ओरिजिनल का तीर नहीं बदला।','नोवा, क्योंकि प्लेयर को नई वैल्यू मिली।'],
 sql:['Join on the customer key, not the receipt number.','ऑर्डर नंबर और ग्राहक नंबर अलग हैं।','बिल पर हमें ऑर्डर नंबर और ग्राहक का नाम चाहिए।','ऑर्डर बयालीस में ग्राहक नंबर सात लिखा है।','दोनों टेबल के बीच जाती लाइन देखिए। क्या वह ग्राहक नंबर सात से शुरू हुई?','अब बिल पर नाम जाँचिए।','देव आया क्योंकि ऑर्डर नंबर बयालीस को ग्राहक नंबर समझ लिया।','मीरा सही है क्योंकि उसका ग्राहक नंबर सात है।'],
 backend:['Finding an account does not prove identity.','अकाउंट मिलना और पहचान साबित होना अलग हैं।','फोन से सर्वर को लॉगिन की रिक्वेस्ट जाती है। यह सिर्फ एक उदाहरण है।','सर्वर को अकाउंट मिला है। अभी दरवाज़ा बंद है।','अब पासवर्ड की जाँच का नतीजा देखिए।','क्या सर्वर ने सेशन बनाया?','पासवर्ड मिला इसलिए सेशन शुरू हुआ।','पासवर्ड गलत था। चार सौ एक का जवाब मिला और सेशन नहीं बना।'],
 html:['A button’s type controls its default action.','बटन का टाइप उसका काम तय करता है।','फॉर्म टिकट बुक करने के कंट्रोल एक साथ रखता है।','हेडिंग से पता चलता है कि यह नाइट शो है।','बुक बटन का टाइप देखिए। इससे तय होगा कि क्लिक करने पर क्या होगा।','अब बुक पर क्लिक करके देखिए।','साधारण बटन से फॉर्म नहीं भेजा गया।','सबमिट इवेंट चला। यह असली बुकिंग नहीं है।'],
 javascript:['A listener runs when its event matches.','सही इवेंट आने पर ही फ़ंक्शन चलता है।','सेलेक्टर से स्टार वाला बटन ढूँढा।','लाइट फ़ंक्शन तैयार है। अभी वह चला नहीं है।','लिसनर किस इवेंट का इंतज़ार कर रहा है?','अब क्लिक भेजा गया।','की डाउन का इंतज़ार था इसलिए तारा नहीं बदला।','क्लिक मिला और फ़ंक्शन ने तारा भर दिया।'],
 css:['Main axis sets spacing. Cross axis sets alignment.','दोनों दिशाओं का काम अलग है।','फ्लेक्स लगाने से तीनों साइकिल एक ही ग्रुप में आ गईं।','तीर देखिए। यहाँ मुख्य दिशा बाएँ से दाएँ है।','अब देखिए खाली जगह बीच में गई या दोनों किनारों पर।','अलाइन आइटम्स सेंटर से तीनों की ऊँचाई बीच में आ गई।','सेंटर ने साइकिलों को एक साथ रखा।','स्पेस बिटवीन ने खाली जगह साइकिलों के बीच बाँट दी।']
};
const speech=window.speechSynthesis;
let speaking=false,serial=0,utterance;
function availableVoice(){
 const lang=el('language').value;
 return speech?.getVoices().find(v=>v.localService && v.lang.toLowerCase().startsWith(lang));
}
function voiceInfo(){
 const v=availableVoice();
 el('audioStatus').textContent=v?'Device voice · '+v.name:'No local voice for this language. Captions available.';
}
function silence(){
 serial++;
 if(utterance)speech.cancel();
 utterance=null;
 el('voice').setAttribute('aria-pressed','false');
 el('voice').textContent='◖ Listen';
}
function narrate(done){
 silence();
 const v=availableVoice();
 if(!v){voiceInfo();speaking=false;return false}
 const id=serial;
 const u=utterance=new SpeechSynthesisUtterance(el('language').value==='hi'?el('caption').querySelector('p').textContent:el('caption').innerText);
 u.voice=v;u.lang=v.lang;u.rate=Number(el('speed').value);
 el('voice').textContent='■ Stop voice';
 el('voice').setAttribute('aria-pressed','true');
 u.onend=()=>{if(id===serial){silence();done()}};
 u.onerror=()=>{if(id===serial){stop();el('audioStatus').textContent='Voice unavailable. Try another voice or read the captions.'}};
 speech.speak(u);
 return true;
}

window.addEventListener('pagehide',()=>stop());
