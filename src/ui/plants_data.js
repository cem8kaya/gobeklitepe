// The plants of the hillside: names, what to look for, which ones harm. Pure data and logic, host-testable.
const T = (tr, en) => ({ tr, en });
export const PLANTS = {
  einkorn: { name: T('Yabani siyez', 'Wild einkorn'), fact: T('yassı, dar başak; kılçıkları dimdik', 'flat, narrow ear with upright awns') },
  barley: { name: T('Yabani arpa', 'Wild barley'), fact: T('eğik başak; uzun kılçıkları yelpaze gibi', 'nodding ear with long awns spread like a fan') },
  lentil: { name: T('Yabani mercimek', 'Wild lentil'), fact: T('yerde, minik yapraklı; baklası yassı', 'low, with tiny leaflets and flat little pods') },
  pistachio: { name: T('Menengiç', 'Wild pistachio'), fact: T('karşılıklı yapraklar, salkım salkım ufak yemiş', 'paired leaflets and clusters of small round fruit') },
  hawthorn: { name: T('Alıç', 'Hawthorn'), fact: T('dikenli dal, dilimli yaprak, turuncu yemiş', 'thorny twigs, lobed leaves, orange fruit') },
  herbs: { name: T('Ebegümeci', 'Mallow'), fact: T('yuvarlak, kıvrımlı yaprak; yenen bir ot', 'round, pleated leaves; a herb you can eat') },
  bitter: { name: T('Acı badem', 'Bitter almond'), harm: true, fact: T('ince yaprak, tüylü kabuk; çiğ yenirse zehirler', 'narrow leaves, furry husk; poisonous when raw') },
  spurge: { name: T('Sütleğen', 'Spurge'), harm: true, fact: T('sapı süt gibi akar; deriyi ve gözü yakar', 'its milky sap burns skin and eyes') },
};
export const PLANT_IDS = Object.keys(PLANTS), HARMFUL = PLANT_IDS.filter((p) => PLANTS[p].harm);
const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** one hillside with seven plants (exactly one harmful), five to find by name, then the one to leave alone */
export function plantRounds(rnd = Math.random) {
  const bad = HARMFUL[Math.floor(rnd() * HARMFUL.length)], good = mix(PLANT_IDS.filter((p) => !PLANTS[p].harm), rnd), slots = mix([...good, bad], rnd), easy = good.filter((p) => p !== 'einkorn' && p !== 'barley'), cereal = good.find((p) => p === 'einkorn' || p === 'barley');
  const asks = [...easy.slice(0, 2), cereal, ...easy.slice(2)].slice(0, 5); return { slots, bad, rounds: [...asks.map((id) => ({ id })), { id: bad, avoid: true }] };
}
