// أضف الكلمات السيئة التي تريد منعها
const bad = [
  'كلب','حمار','غبي','حقير','تافه','وسخ','زبالة','خرا','قذر','احمق','حيوان','شرموطة','عرص','منيوك','كس','طيز','زب',
  'fuck','fucking','fucker','shit','bitch','asshole','ass','dick','pussy','bastard','whore','slut','stupid','idiot'
];
const goodAr = ['يا ورد','يا طيب','يا غالي','سكر','ما شاء الله'];
const goodEn = ['sunshine','flower','friend','cupcake','rainbow'];
const variants = { 'ا':'[اأإآٱ]', 'ة':'[ةه]', 'ي':'[يى]', 'a':'[a@4]', 'i':'[i1!*]', 's':'[s$5]', 'o':'[o0]', 'u':'[u*v]', 'e':'[e3]' };

// يلتقط الحروف المكررة (كللللب) والمنفصلة (ك ل ب ، f.u.c.k)
const rules = [...bad].sort((a, b) => b.length - a.length).map(w => ({
  re: new RegExp(
    '(?<![\\p{L}\\p{M}])((?:يا\\s*)?(?:و)?(?:ال)?)' +
    [...w].map(ch => (variants[ch] || ch) + '+').join('[^\\p{L}]*') +
    '(?![\\p{L}])', 'giu'),
  good: /[a-z]/.test(w) ? goodEn : goodAr
}));

module.exports = text => {
  let t = text.normalize('NFKC').replace(/[\u0640\u200B-\u200F\u064B-\u065F]/g, '');
  for (const { re, good } of rules)
    t = t.replace(re, () => good[Math.floor(Math.random() * good.length)]);
  return t;
};
