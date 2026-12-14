// Regresjonstester for datotolkningen i index.html.
// Laster blokken mellom [[LAER-START]] og [[LAER-END]] (regex-konstanter, tidshjelpere, normaliserDato)
// pluss datohjelperne (pad, p, sameDay, startOfDay, startOfWeek, toLocal) – ingen DOM.
// Kjør:  node laering/tester.js      Alle linjer skal bli OK.
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function laerApi(){
  const block=html.slice(html.indexOf('// [[LAER-START]]'),html.indexOf('// [[LAER-END]]'));
  const helpers=['const pad=','const p=s=>','const dKey=','const sameDay=','const startOfDay=','const startOfWeek=','const toLocal=','const MO=']
    .map(pre=>{const i=html.indexOf('\n  '+pre);if(i<0)throw new Error('fant ikke '+pre);return html.slice(i+1,html.indexOf('\n',i+1));}).join('\n');
  return new Function(helpers+'\n'+block+'\nreturn {timeFromText,timeWordFromText,daysAheadFromText,nextWeekWeekday,normaliserDato,sisteJsonObjekt,salgsrundeFraLinje,tlfFraNotat,foersteVirkedag,WDRE,WNUM,MONTH_RE,TOMORROW_RE,TODAY_RE};')();
}
const api=laerApi();
module.exports={laerApi};
if(require.main!==module)return;

let fail=0;const ok=(name,got,want)=>{const g=JSON.stringify(got),w=JSON.stringify(want);console.log((g===w?'OK  ':'FEIL')+' '+name+(g===w?'':'  fikk '+g+' ville ha '+w));if(g!==w)fail++;};
const T=(k,hh,mm)=>{const r=api.timeFromText(k);ok('tid: '+JSON.stringify(k),r?[r.hh,r.mm]:null,hh==null?null:[hh,mm]);};
// --- klokkeslett (fra ekte notater) ---
T('Ringe imorgen 1430',14,30);T('ringe mandag kl 1700',17,0);T('ring imorgen 2100',21,0);T('Ringe 1300, intressert',13,0);T('Ringe i morgen 1200',12,0);
T('KI 19',19,0);T('kl 8',20,0);T('kl 09',9,0);T('kl19',19,0);T('16.20',16,20);T('Komme tilbake 17.00 Imorgen',17,0);
T('Ring 21 om ikke svart',21,0);T('Ringe 9, Ola',21,0);T('ring 13',13,0);T('Ringe 1830, Talkmore',18,30);
T('Telenor 1000 og T-We',null);T('100 linje på ene 500 på andre',null);T('sendt 1197',null);T('Sendt 1497, bør svare ja',null);T('fiber 500',null);
T('Ringe mannen',null);T('Send melding 25. mars 2026',null);T('Ring februar 2027',null);T('binding til 31.12.2027',null);T('Cancelled 2026-08-22. Within',null);T('Følge opp tirsdag, etter 2030',20,30);T('Kontakt i 17/18 tiden tirsdag',17,0);T('i 19-tiden',19,0);T('onsdag på ettermiddag. Rundt 13-15',13,0);T('I morgen etter 18',18,0);T('etter 3 dager',null);T('ring om 2 dager',null);T('Talkmore 2 ubegrensa voksen + 1 14 år 5gig',null);
// --- 17.10.2026: semikolon = kolon; dd.mm (punktum + maaned) er dato, ikke klokkeslett ---
T('[tlf] Ice Snakka med Ola (komme tilbake 19;00',19,0);T('M1 06.10 M1 08. Kari 5 abbonomenter fra ice. Kontakt tirsdag neste uke',null);T('Binding frem til 05.12.2026 Kontaktes mandag',null);T('Kom tilbake lørdag 11.07.26 klokka 11:30.',11,30);T('19:00 08.09',19,0);T('Ring Onsdag 16 september kl 13.00',13,0);T('kl 10.10',10,10);
// --- 27.10.2026: «ring opp <dagord> N» = klokkeslett (Haakon «ring opp imorgen 15» 19.10, «ring opp mandag 15» 24.10); dag i maaneden med maanedsnavn bak er IKKE tid ---
T('Skal svare ja ring opp mandag 15',15,0);T('Skal svare ja ring opp imorgen 15',15,0);T('ring opp fredag 9',21,0);T('ringe imrg 18',18,0);
T('Ring mandag 7 juli [tlf]',null);T('ring lørdag 4 juli, [tlf]',null);T('kontakt kunden mandag 26 oktober',null);T('1197 ringe mandag 50',null);T('Kom tilbake fredag 00',null);T('ring mandag 7. om ikke',null);T('ring tirsdag 2 voksen 1 barn',null);
// --- «<ukedag> neste uke» og (fra 28.10.2026) «neste <ukedag>» = ukedagen i FOERSTKOMMENDE uke ---
const NW=(k,naa,want)=>{const d=api.nextWeekWeekday(k,new Date(naa));ok('neste uke: '+k+' @'+naa.slice(0,10),d?d.toISOString().slice(0,10):null,want);};
NW('Ring tirsdag neste uke','2026-10-15T14:14','2026-10-20');NW('Ringe fredag neste uke. Er på sjøen','2026-09-14T16:21','2026-09-25');NW('Ringe tirsdag neste uke','2026-10-12T10:00','2026-10-20');NW('ring mandag til uka','2026-10-18T12:00','2026-10-19');NW('neste uke onsdag','2026-10-13T10:00','2026-10-21');
NW('neste fredag','2026-08-26T16:18','2026-09-04');NW('Ringe neste mandag. Eier to hus hp','2026-10-22T16:06','2026-10-26');NW('neste mandag','2026-10-25T12:00','2026-10-26');NW('neste mandag','2026-10-26T12:00','2026-11-02');NW('neste tors','2026-10-22T16:06','2026-10-29');NW('Ringe neste uke','2026-09-17T14:35',null);NW('ring tirsdag. neste uke er han borte','2026-10-15T14:14',null);
// --- tidsord ---
ok('kveld',api.timeWordFromText('Ring Imrg kveld').hh,21);ok('etter jobb',api.timeWordFromText('kom etter jobb').hh,17);ok('ingen tidsord',api.timeWordFromText('ringe mannen'),null);
// --- om N dager/uker ---
ok('om en uke',api.daysAheadFromText('Ringe om en uke'),7);ok('om to dager',api.daysAheadFromText('Ringe om to dager. Må nok ringe kona'),2);ok('om 2 uker',api.daysAheadFromText('om 2 uker'),14);ok('ingen',api.daysAheadFromText('ring mannen'),null);
ok('overmorgen',api.daysAheadFromText('Ring overmorgen'),2);ok('overimorgen',api.daysAheadFromText('kom innom overimorgen kl 18'),2);ok('i overmorgen',api.daysAheadFromText('ringe i overmorgen'),2);ok('over i morgen',api.daysAheadFromText('Over i morgen'),2);ok('overimorra',api.daysAheadFromText('stikk innom overimorra'),2);ok('imorgen er ikke overmorgen',api.daysAheadFromText('ring imorgen'),null);
// --- i morgen / ukedag / måned ---
['Ring Imrg','ring i mrg','imorra kl 18','Ringe imorgen 1430','skulle svare i løpet av dagen i morgen'].forEach(k=>ok('imorgen: '+k,api.TOMORROW_RE.test(k),true));
['ringe mannen','i morges var han hjemme'].forEach(k=>ok('ikke imorgen: '+k,api.TOMORROW_RE.test(k),false));
const W=(k,d)=>{const m=api.WDRE.exec(' '+k.toLowerCase());ok('ukedag: '+k,m?api.WNUM[m[2]]:null,d);};
W('snakk fre',5);W('kom tilbake tirs',2);W('ring onsdag',3);W('neste tors',4);W('mannen jobber',null);W('Ringe søndag 20ende sep',0);
const M=(k,want)=>{const m=api.MONTH_RE.exec(k);ok('måned: '+k,m?m[2].toLowerCase():null,want);};
M('Ringe februar. Binding til mai','februar');M('før jul',null);M('ring i feb','feb');M('marked',null);M('Ringe i mars, vil over','mars');

// --- hele etterbehandlingen (normaliserDato): AI-svar + notat + «nå» → endelig dato ---
const N=(name,ai,kommentar,naa,want,lh)=>{const o=Object.assign({kommentar},ai);api.normaliserDato(o,{now:new Date(naa),learnedHour:lh==null?null:lh});ok('pipeline: '+name,o.dato,want);};
N('AI tom + imrg',{dato:null},'Ring Imrg','2026-10-12T17:34','2026-10-13T12:00');
// --- 22.10.2026 (Christian): «i morgen» rett etter midnatt (foer kl 05) = dagen som nettopp har begynt ---
N('imorgen kl 00:12 → dagen som kommer (Fredrik)',{dato:'2026-09-16T18:00',eksaktDato:false},'I morgen etter 18','2026-09-15T00:12','2026-09-15T18:00');
N('imorgen 15 kl 00:35 → samme dag kl 15',{dato:'2026-10-21T15:00',eksaktDato:false},'Skal svare ja ring opp imorgen 15','2026-10-20T00:35','2026-10-20T15:00');
N('imorgen paa dagtid → uroert',{dato:'2026-10-21T15:00',eksaktDato:false},'Skal svare ja ring opp imorgen 15','2026-10-20T16:35','2026-10-21T15:00');
N('imorgen kl 05:10 → kalenderdagen etter',{dato:'2026-10-21T15:00',eksaktDato:false},'ring opp imorgen 15','2026-10-20T05:10','2026-10-21T15:00');
N('AI tom + imrg kl 00:40 → i dag 12:00',{dato:null},'Ring Imrg','2026-10-20T00:40','2026-10-20T12:00');
N('AI tom + imrg kveld kl 00:40 → i dag 21:00',{dato:null},'Ring Imrg kveld','2026-10-20T00:40','2026-10-20T21:00');
N('AI tom + imrg kveld',{dato:null},'Ring Imrg kveld','2026-10-12T15:39','2026-10-13T21:00');
N('AI tom + KI 19 passert',{dato:null},'KI 19','2026-10-14T21:03','2026-10-15T19:00');
N('AI tom + ring 21',{dato:null},'Ring 21 om ikke svart','2026-10-09T14:37','2026-10-09T21:00');
N('AI tom + om en uke',{dato:null},'Ringe om en uke','2026-09-15T17:44','2026-09-22T12:00');
// --- 29.10.2026 (Christian): «overmorgen»/«overimorgen» = dagen ETTER i morgen, ikke i morgen ---
N('AI tom + overmorgen',{dato:null},'Ring overmorgen','2026-10-29T18:40','2026-10-31T12:00');
N('AI tom + overimorgen kl 18',{dato:null},'kom innom overimorgen kl 18','2026-10-29T18:40','2026-10-31T18:00');
N('AI sa i morgen ved overimorgen → +2',{dato:'2026-10-30T12:00',eksaktDato:false},'Ring overimorgen','2026-10-29T18:40','2026-10-31T12:00');
N('AI sa i morgen 17 ved overmorgen → +2 kl 17',{dato:'2026-10-30T17:00',eksaktDato:false},'Ring overmorgen 17','2026-10-29T18:40','2026-10-31T17:00');
N('AI riktig overmorgen → uroert',{dato:'2026-10-31T12:00',eksaktDato:false},'Ring i overmorgen','2026-10-29T18:40','2026-10-31T12:00');
N('imorgen uroert av overmorgen-vakt',{dato:'2026-10-30T12:00',eksaktDato:false},'Ring imorgen','2026-10-29T18:40','2026-10-30T12:00');
// --- 29.10.2026 (Christian): «innen <ukedag>» = den ukedagen kl 15:00 ---
ok('tidord innen torsdag',(api.timeWordFromText('Kom tilbake innen torsdag')||{}).hh,15);ok('innen uten ukedag',api.timeWordFromText('innen uka'),null);
N('innen torsdag → torsdag 15 (John)',{dato:'2026-10-29T12:00',eksaktDato:false},'Kom tilbake innen torsdag','2026-10-27T18:28','2026-10-29T15:00');
N('innen torsdag kveld → 21',{dato:'2026-10-29T12:00',eksaktDato:false},'Kom tilbake innen torsdag kveld','2026-10-27T18:28','2026-10-29T21:00');
N('AI tom + innen fredag → fredag 15',{dato:null},'Ring innen fredag','2026-10-27T18:28','2026-10-30T15:00');
N('AI tom + februar i oktober',{dato:null},'Ringe februar. Binding til mai','2026-10-09T16:20','2027-02-01T12:00');
N('AI tom + ukedag',{dato:null},'Måtte se over. Ringe onsdag','2026-09-14T18:05','2026-09-16T12:00');
N('AI feil år 2020 relativt',{dato:'2020-09-17T12:00',eksaktDato:false},'Ringe i morgen','2026-09-16T16:02','2026-09-17T12:00');
N('AI feil år 2025 relativt',{dato:'2025-09-22T12:00',eksaktDato:false},'Ringe neste uke','2026-09-17T14:35','2026-09-22T12:00');
N('AI 2020 med klokkeslett beholdes',{dato:'2020-10-12T17:00',eksaktDato:false},'ringe mandag kl 1700','2026-10-09T18:05','2026-10-12T17:00');
N('måned passert → neste år',{dato:'2026-03-01T12:00',eksaktDato:false},'Ringe i mars, vil over til oss','2026-09-17T14:08','2027-03-01T12:00');
N('eksplisitt dato uten år >60 d bakover → neste år',{dato:'2026-03-25T12:00',eksaktDato:true},'Send melding 25. mars','2026-10-12T14:28','2027-03-25T12:00');
N('eksplisitt dato med årstall beholdes',{dato:'2026-03-25T12:00',eksaktDato:true},'Send melding 25. mars 2026','2026-10-12T14:28','2026-03-25T12:00');
N('eksplisitt dato nylig passert beholdes (forfalt)',{dato:'2026-10-10T12:00',eksaktDato:true},'Ring 10. oktober','2026-10-12T14:28','2026-10-10T12:00');
N('samme ukedag → +7',{dato:'2026-09-14T12:00',eksaktDato:false},'Ringe mandag','2026-09-14T13:39','2026-09-21T12:00');
N('samme ukedag + tid ikke passert → likevel +7 (Christian 23.10)',{dato:'2026-10-13T17:00',eksaktDato:false},'Kontakt i 17/18 tiden tirsdag','2026-10-13T12:12','2026-10-20T17:00');
N('AI 12:00 men notat har 1700',{dato:'2026-10-12T12:00',eksaktDato:false},'ringe mandag kl 1700','2026-10-09T18:05','2026-10-12T17:00');
N('AI 12:00 + lært time 15',{dato:'2026-10-06T12:00',eksaktDato:false},'Ring imorgen om ikke svart','2026-10-05T16:28','2026-10-06T15:00',15);
N('AI 12:00 + lært time, men langt frem → urørt',{dato:'2027-02-01T12:00',eksaktDato:false},'Ringe i februar','2026-10-06T15:46','2027-02-01T12:00',15);
N('AI 12:00 uten lært time → urørt',{dato:'2026-10-06T12:00',eksaktDato:false},'Ring imorgen','2026-10-05T16:28','2026-10-06T12:00');
N('AI klokkeslett i dag passert → i morgen',{dato:'2026-10-14T16:20',eksaktDato:false},'Kom innom 16.20','2026-10-14T20:48','2026-10-15T16:20');
N('«ringe 21» som AI gjorde til 21. i maaneden → kl 21 i dag',{dato:'2026-09-21T12:00',eksaktDato:true},'Måtte sjekke når han var ferdig i binding ringe 21','2026-09-15T14:38','2026-09-15T21:00');
N('«ring 21. september» forblir dato',{dato:'2026-09-21T12:00',eksaktDato:true},'ring 21. september','2026-09-15T14:38','2026-09-21T12:00');
N('«ring den 21» forblir dato',{dato:'2026-09-21T12:00',eksaktDato:true},'ring den 21','2026-09-15T14:38','2026-09-21T12:00');
N('fortids-ukedag gir ikke dato',{dato:null},'Ser på fotball og strømmetjenester Teneo var innom møtte kona torsdag','2026-09-10T12:51',null);
N('ila uka (mandag) → torsdag',{dato:null},'Ring ila uka. Fotball og flere strømmetjenester','2026-09-28T16:18','2026-10-01T12:00');
N('ila uka (torsdag) → fredag',{dato:null},'Ring ila uka','2026-10-01T10:00','2026-10-02T12:00');
N('ila uka (fredag) → mandag',{dato:null},'Ring i løpet av uka','2026-10-02T10:00','2026-10-05T12:00');
N('senere i uka (tirsdag) → torsdag',{dato:null},'Komme tilbake senere i uka','2026-10-13T16:08','2026-10-15T12:00');
N('hastighet er ikke tid',{dato:null},'Telenor 1000 og T-We. Nettet hakker','2026-09-12T15:38',null);
N('rent info-notat → ingen dato',{dato:null},'Kun 75 binding','2026-10-14T21:09',null);
// 17.10.2026 (ekte kort): «<ukedag> neste uke» og dd.mm-datoer
N('ukedag neste uke (torsdag), AI tok +7',{dato:'2026-10-27T12:00',eksaktDato:false},'[tlf] Ring tirsdag neste uke','2026-10-15T14:14','2026-10-20T12:00');
N('ukedag neste uke (torsdag), AI riktig → urørt',{dato:'2026-10-13T12:00',eksaktDato:false},'Kontakt tirsdag neste uke','2026-10-08T18:15','2026-10-13T12:00');
N('ukedag neste uke (mandag) = neste kalenderuke',{dato:'2026-09-25T12:00',eksaktDato:false},'Ringe fredag neste uke. Er på sjøen','2026-09-14T16:21','2026-09-25T12:00');
N('ukedag neste uke, AI tom (mandag) → ikke i morgen',{dato:null},'Ringe tirsdag neste uke','2026-10-12T10:00','2026-10-20T12:00');
N('ukedag neste uke med klokkeslett beholdes',{dato:'2026-10-21T16:00',eksaktDato:false},'Må tenke følges opp onsdag neste uke etter 16:00','2026-10-14T12:19','2026-10-21T16:00');
N('ukedag neste uke, AI tok +7 med tid → dag rettes, tid beholdes',{dato:'2026-10-28T16:00',eksaktDato:false},'følges opp onsdag neste uke etter 16:00','2026-10-14T12:19','2026-10-21T16:00');
N('neste fredag (onsdag) = uka etter, uendret',{dato:null},'Spørre dama om hun fikk snakka med mannen om tilbudet neste fredag','2026-08-26T16:18','2026-09-04T12:00');
N('dd.mm i notatet er dato, ikke 06:10',{dato:'2026-10-13T12:00',eksaktDato:false},'M1 06.10 M1 08.[tlf]Kari 5 abbonomenter fra ice. Kontakt tirsdag neste uke','2026-10-08T18:15','2026-10-13T12:00');
N('semikolon-klokkeslett, AI tom → i dag 19:00',{dato:null},'[tlf] Ice Snakka med Ola (komme tilbake 19;00','2026-10-15T14:56','2026-10-15T19:00');
// --- 17.10.2026 (Christian): «Ring oå» = «Ring opp» uten dag/tid = ring tilbake, ingen dato ---
N('Ring oå (=opp) uten dag → ingen dato',{dato:null},'Ring oå','2026-10-15T14:10',null);N('Ring opp uten dag → ingen dato',{dato:null},'Ring opp','2026-10-15T14:10',null);N('Ring opp lørdag → lørdag',{dato:null},'Sendt 1497. Ring opp lørdag.','2026-10-15T14:49','2026-10-17T12:00');
// --- 21.10.2026 (ekte kort): dagens ukedag + klokkeslett som ikke er passert, men AI satte +7 → i dag ---
N('samme ukedag + tid ikke passert, AI tok +7 → beholdes (Jacob; Christian 23.10)',{dato:'2026-10-20T17:00',eksaktDato:false},'Kontakt i 17/18 tiden tirsdag','2026-10-13T14:12','2026-10-20T17:00');
N('samme ukedag + kl 17 rett etter midnatt, AI tok +7 → beholdes',{dato:'2026-10-27T17:00',eksaktDato:false},'Hjemme tirsdag kl 17','2026-10-20T00:58','2026-10-27T17:00');
N('samme ukedag + tid PASSERT, AI tok +7 → urørt',{dato:'2026-10-27T17:00',eksaktDato:false},'Hjemme tirsdag kl 17','2026-10-20T18:00','2026-10-27T17:00');
N('samme ukedag uten klokkeslett, AI tok +7 → urørt',{dato:'2026-10-27T12:00',eksaktDato:false},'Ring opp tirsdag','2026-10-20T10:00','2026-10-27T12:00');
N('«tirsdag neste uke kl 17» skrevet tirsdag → neste uke, ikke i dag',{dato:'2026-10-27T17:00',eksaktDato:false},'Ring tirsdag neste uke kl 17','2026-10-20T10:00','2026-10-27T17:00');
N('«neste tirsdag kl 17» skrevet tirsdag → urørt',{dato:'2026-10-27T17:00',eksaktDato:false},'Ring neste tirsdag kl 17','2026-10-20T10:00','2026-10-27T17:00');
N('fortids-ukedag + klokkeslett → urørt',{dato:'2026-10-27T17:00',eksaktDato:false},'Snakket med kona tirsdag, ring kl 17','2026-10-20T10:00','2026-10-27T17:00');
N('AI satte i dag + tid ikke passert → +7 (Christian 23.10: ukedag = aldri i dag)',{dato:'2026-10-20T17:00',eksaktDato:false},'Hjemme tirsdag kl 17','2026-10-20T00:58','2026-10-27T17:00');
// --- 21.10.2026 (ekte kort): bindings-maaned er ikke oppfoelgingsmaaned; 23.10.2026 (Christian): BARE binding, ingen oppfoelging nevnt → uken FOER bindingen gaar ut ---
N('«Binding 20. februar … sende tilbud», AI null → uken foer 20. feb 2027',{dato:null},'Binding 20. februar, kun internett i dag, sende tilbud. Mobil happybytes 10mbit ubegrenset','2026-10-20T00:54','2027-02-13T12:00');
N('«Ute av binding februar, ringe desember», AI null → desember',{dato:null},'Ute av binding februar, ringe desember når hun holder på å gå ut av binding. Riks og nexgt','2026-09-29T17:47','2026-12-01T12:00');
N('«Ringe i februar binding til mars», AI null → februar',{dato:null},'Ringe [tlf] Ringe i februar binding til mars. Banhof 500.','2026-10-06T17:46','2027-02-01T12:00');
N('«Ferdig i binding i juli» alene, AI null → uken foer 1. juli 2027',{dato:null},'Har veldig mye streaming. Ferdig i binding i juli.','2026-09-26T22:53','2027-06-24T12:00');
N('«Binding går ut april», AI null → uken foer 1. april 2027',{dato:null},'Måtte tenke. Binding går ut april','2026-09-17T16:08','2027-03-25T12:00');
N('«Ringe februar … Binding til mai», AI null → februar (som før)',{dato:null},'Ringe februar. Eier begge husene her 100 linje på ene 500 på andre nexgt. Binding til mai ca.','2026-10-09T18:20','2027-02-01T12:00');
N('«binding til mai» alene → 24. april 2027',{dato:null},'Telenor 500, binding til mai','2026-10-20T15:00','2027-04-24T12:00');
N('«Binding frem til 05.12.2026» alene → 28. nov 2026',{dato:null},'Kone og mann på mobil abb. Begge har Telia i dag. Binding frem til 05.12.2026','2026-09-15T21:27','2026-11-28T12:00');
N('«bindingstid til 31.12.2027» alene → 24. des 2027',{dato:null},'3 internett abbonomenter hos NextGenTel og RiksTV med bindingstid til 31.12.2027','2026-09-30T16:15','2027-12-24T12:00');
N('«bunnet opp paa mobil til juni 2027» alene → 25. mai 2027',{dato:null},'Kunden er bunnet opp på mobil til juni 2027','2026-10-19T15:03','2027-05-25T12:00');
N('«ute av binding i april» alene → 25. mars 2027',{dato:null},'Ute av binding i april. Vil over til oss','2026-09-17T14:47','2027-03-25T12:00');
N('binding gaar ut om 4 dager → i morgen kl 12',{dato:null},'binding til mai','2026-04-28T15:00','2026-04-29T12:00');
N('binding med aarstall i fortid → ingen dato',{dato:null},'binding til 31.12.2025','2026-10-20T15:00',null);
N('«Binding hos Banhof et år frem i tid» uten maaned → ingen dato',{dato:null},'(NY) Telenor Binding hos Banhof et år frem i tid, skal svare ja','2026-10-05T19:49',null);
N('«Er i binding» uten slutt → ingen dato',{dato:null},'Måtte regne på det og er i binding','2026-09-08T16:36',null);
N('binding + klokkeslett → klokkeslettet vinner',{dato:null},'Binding til mai, ring 18','2026-10-20T15:00','2026-10-20T18:00');
N('binding + imorgen → imorgen vinner',{dato:null},'Xx ringe imorgen hadde alt av fotball 300linje nexgt, i binding.','2026-09-24T20:26','2026-09-25T12:00');
// --- 24.10.2026 (ekte kort fra gjennomgangen, ingen kodeendring – dokumenterer dagens oppfoersel) ---
N('«Ring etter 12» kl 15:55 (passert), AI i morgen → urørt',{dato:'2026-10-22T12:00',eksaktDato:false},'[tlf] Ice [tlf] Shushan Ring etter 12','2026-10-21T15:55','2026-10-22T12:00');
N('«Ring etter 12» kl 15:55, AI tom → i morgen kl 12',{dato:null},'Ring etter 12','2026-10-21T15:55','2026-10-22T12:00');
// --- 09.11.2026: «etter kl X» lest inn INNEN en time etter X → i dag, neste hele time (Hans Petter «Kom tilbake etter kl18» kl 18:03 ble i morgen 18, han rettet selv til i dag 19) ---
N('«etter kl18» AI i dag 18, nå 18:03 → i dag 19:00',{dato:'2026-11-04T18:00',eksaktDato:false},'Kom tilbake etter kl18','2026-11-04T18:03','2026-11-04T19:00');
N('«etter kl18» AI i dag 18, nå 18:45 → i dag 19:00',{dato:'2026-11-04T18:00',eksaktDato:false},'Kom tilbake etter kl18','2026-11-04T18:45','2026-11-04T19:00');
N('«etter kl18» AI i dag 18, nå 19:10 (over en time) → i morgen 18:00',{dato:'2026-11-04T18:00',eksaktDato:false},'Kom tilbake etter kl18','2026-11-04T19:10','2026-11-05T18:00');
N('«etter kl18» AI i morgen 18, nå 18:03 → i dag 19:00',{dato:'2026-11-05T18:00',eksaktDato:false},'Kom tilbake etter kl18','2026-11-04T18:03','2026-11-04T19:00');
N('«etter kl18» AI i morgen 18, nå 17:30 (ikke passert) → i dag 18:00 (vakt 02.12: bare klokkeslett, ikke passert = i dag)',{dato:'2026-11-05T18:00',eksaktDato:false},'Kom tilbake etter kl18','2026-11-04T17:30','2026-11-04T18:00');
N('«etter kl 18» AI tom, nå 18:03 → i dag 19:00',{dato:null},'Kom tilbake etter kl 18','2026-11-04T18:03','2026-11-04T19:00');
N('«etter 19» AI i dag 19, nå 19:30 → i dag 20:00',{dato:'2026-11-04T19:00',eksaktDato:false},'ring etter 19','2026-11-04T19:30','2026-11-04T20:00');
N('«Kom innom 16.20» uten «etter», nå 16:40 → i morgen (som før)',{dato:'2026-10-14T16:20',eksaktDato:false},'Kom innom 16.20','2026-10-14T16:40','2026-10-15T16:20');
N('«etter kl 22» nå 23:05 (for sent paa kvelden) → i morgen 22:00',{dato:'2026-11-04T22:00',eksaktDato:false},'Kom etter kl 22','2026-11-04T23:05','2026-11-05T22:00');
N('«Kontakt mandag etter kl 18» ukedag, nå mandag 18:03 → neste mandag (ukedagsregel, ikke rørt)',{dato:'2026-11-09T18:00',eksaktDato:false},'Kontakt mandag etter kl 18','2026-11-09T18:03','2026-11-16T18:00');
// --- 02.12.2026: «etter X» MED dag i notatet («imrg», ukedag) → etter-regelen gjelder ikke (Joshua «Etter 16:00 imrg» kl 16:27 havnet i dag 17:00) ---
N('«Etter 16:00 imrg» AI i morgen 16, nå 16:27 → i morgen 16:00 (urørt)',{dato:'2026-12-02T16:00',eksaktDato:false},'Etter 16:00 imrg','2026-12-01T16:27','2026-12-02T16:00');
N('«etter kl 18 i morgen» AI i morgen 18, nå 18:10 → i morgen 18:00 (urørt)',{dato:'2026-11-05T18:00',eksaktDato:false},'Ring etter kl 18 i morgen','2026-11-04T18:10','2026-11-05T18:00');
N('«etter kl18» uten dag, AI i morgen 18, nå 18:03 → fortsatt i dag 19:00',{dato:'2026-11-05T18:00',eksaktDato:false},'Kom tilbake etter kl18','2026-11-04T18:03','2026-11-04T19:00');
// --- 02.12.2026: bare klokkeslett, ikke passert, men AI satte i morgen → i dag (Hans Petter «1800» kl 15:44 ble 26.11) ---
N('«1800» kl 15:44, AI i morgen 18 → i dag 18:00',{dato:'2026-11-26T18:00',eksaktDato:false},'1800','2026-11-25T15:44','2026-11-25T18:00');
N('«Klokken 1430» kl 13:28, AI i morgen → i dag 14:30',{dato:'2026-11-20T14:30',eksaktDato:false},'Klokken 1430','2026-11-19T13:28','2026-11-19T14:30');
N('«Komme tilbake 14:00» kl 15:45 (passert), AI i morgen → urørt',{dato:'2026-11-19T14:00',eksaktDato:false},'Komme tilbake 14:00','2026-11-18T15:45','2026-11-19T14:00');
N('«Ring neste uke 1400» søndag, AI mandag 14 → urørt',{dato:'2026-11-23T14:00',eksaktDato:false},'Ring neste uke 1400','2026-11-22T10:00','2026-11-23T14:00');
N('«Ringe 1100 i morgen» kl 21:16 → urørt',{dato:'2026-11-18T11:00',eksaktDato:false},'Ringe 1100 i morgen','2026-11-17T21:16','2026-11-18T11:00');
N('«1700 lørdag» fredag, AI lørdag → urørt',{dato:'2026-11-21T17:00',eksaktDato:false},'1700 lørdag','2026-11-20T10:00','2026-11-21T17:00');
N('«en annen dag kl 17» kl 10, AI i morgen 17 → urørt',{dato:'2026-11-11T17:00',eksaktDato:false},'Komme tilbake en annen dag kl 17','2026-11-10T10:00','2026-11-11T17:00');
// --- 09.11.2026: «komme tilbake en annen dag»/«en annen gang» = om 2 VIRKEDAGER kl 15 (Christian; justert fra skyjobbens PR #2 «i morgen 12»). Joshua skrev det to ganger ---
N('«Komme tilbake en annen dag» tor 20:49, AI tom → mandag 15:00',{dato:null},'Telia Komme tilbake en annen dag','2026-11-05T20:49','2026-11-09T15:00');
N('«en annen dag», AI i morgen 12 → mandag 15:00',{dato:'2026-11-06T12:00',eksaktDato:false},'Telia Komme tilbake en annen dag','2026-11-05T20:49','2026-11-09T15:00');
N('«en annen dag», AI i dag 21:15 → mandag 15:00',{dato:'2026-11-05T21:15',eksaktDato:false},'Komme tilbake en annen dag','2026-11-05T18:01','2026-11-09T15:00');
N('«en annen gang» fredag → tirsdag 15:00',{dato:null},'Prøv en annen gang','2026-11-06T17:00','2026-11-10T15:00');
N('«en annen dag» lørdag → tirsdag 15:00',{dato:null},'kom tilbake en annen dag','2026-11-07T13:00','2026-11-10T15:00');
N('«en annen dag» mandag → onsdag 15:00',{dato:null},'kom tilbake en annen dag','2026-11-09T10:00','2026-11-11T15:00');
N('«en annen dag» ons 23.12 → man 28.12 (jul = fri)',{dato:null},'kom tilbake en annen dag','2026-12-23T12:00','2026-12-28T15:00');
N('«en annen dag, helst fredag» → fredag vinner',{dato:'2026-11-06T12:00',eksaktDato:false},'kom tilbake en annen dag, helst fredag','2026-11-05T20:49','2026-11-06T12:00');
// 10.11.2026 (Christian): «en annen dag» MED klokkeslett = som «i morgen» det klokkeslettet; uten klokkeslett fortsatt om 2 virkedager kl 15
N('«en annen dag etter 18» → i morgen kl 18',{dato:null},'kom tilbake en annen dag etter 18','2026-11-05T20:49','2026-11-06T18:00');
N('«kom tilbake en annen dag kl 17» tirsdag, AI tom → onsdag 17:00',{dato:null},'kom tilbake en annen dag kl 17','2026-11-10T12:30','2026-11-11T17:00');
N('«kom tilbake en annen dag kl 17», AI om 2 dager 15 → i morgen 17:00',{dato:'2026-11-12T15:00',eksaktDato:false},'kom tilbake en annen dag kl 17','2026-11-10T12:30','2026-11-11T17:00');
N('«en annen dag 17.30» fredag → lørdag 17:30 (som «i morgen»)',{dato:null},'Telia. Komme tilbake en annen dag 17.30','2026-11-13T19:00','2026-11-14T17:30');
N('«Komme tilbake» uten «annen dag», AI i dag → urørt (som før)',{dato:'2026-11-05T21:00',eksaktDato:false},'Komme tilbake','2026-11-05T19:00','2026-11-05T21:00');
N('«Ring på fredag kl 11:00» onsdag → fredag 11:00',{dato:'2026-10-23T11:00',eksaktDato:false},'Ring på fredag kl 11:00','2026-10-21T11:40','2026-10-23T11:00');
N('«mandag 1600» torsdag, AI tom → mandag 16:00 («var ikke hjemme» etter ukedagen er ikke fortid)',{dato:null},'Komme tilbake mandag 1600. Mannen var ikke hjemme.','2026-10-22T19:28','2026-10-26T16:00');
N('«lørdag midt i brann kamp» → lørdag 12:00 (ingen tid i notatet)',{dato:null},'Ring opp lørdag midt i brann kamp','2026-10-22T19:09','2026-10-24T12:00');
N('«neste fredag» torsdag, AI tom → fredag uka etter (30.10)',{dato:null},'Skal ta kontak, ring opp neste fredag, om ikke','2026-10-22T19:21','2026-10-30T12:00');
N('«neste uke» fredag + lært time 21 → mandag kl 21 («sparer 500» er pris)',{dato:'2026-10-26T12:00',eksaktDato:false},'Komme tilbake neste uke Blr svare ja sparer 500','2026-10-23T17:58','2026-10-26T21:00',21);
N('«i januar/februar» AI tom → første virkedag i januar (Christian 28.10: 1. jan er helligdag, 2.–3. helg → 4. jan)',{dato:null},'Ring kunden opp igjen i januar/februar','2026-10-21T15:23','2027-01-04T12:00');
N('«sendt 1197. Ring opp» → ingen dato (1197 er pris, ikke 11:97)',{dato:null},'Hc, var på farta sendt 1197. Ring opp','2026-10-22T19:46',null);
N('«6 prospects ice Ringe 20:00», AI tom → i dag 20:00',{dato:null},'6 prospects ice Ringe 20:00','2026-10-22T17:57','2026-10-22T20:00');
// --- 27.10.2026 (ekte kort fra gjennomgangen): «ring opp mandag 15» i sikkerhetsnettet + dokumentasjon av dagens oppfoersel ---
N('«ring opp mandag 15» lørdag, AI tom → mandag 15:00',{dato:null},'Skal svare ja ring opp mandag 15','2026-10-24T15:03','2026-10-26T15:00');
N('«ring opp mandag 15», AI 12:00 → 15:00',{dato:'2026-10-26T12:00',eksaktDato:false},'Skal svare ja ring opp mandag 15','2026-10-24T15:03','2026-10-26T15:00');
N('«ring opp mandag 15», AI riktig → urørt',{dato:'2026-10-26T15:00',eksaktDato:false},'Skal svare ja ring opp mandag 15','2026-10-24T15:03','2026-10-26T15:00');
N('«ring opp imorgen 15» kl 19:31, AI tom → i morgen 15:00',{dato:null},'Skal svare ja ring opp imorgen 15','2026-10-19T19:31','2026-10-20T15:00');
N('«Ring mandag 7 juli», AI 12:00 → urørt (7 er dato, ikke 19:00)',{dato:'2026-07-07T12:00',eksaktDato:true},'Ring mandag 7 juli [tlf]','2026-07-01T17:58','2026-07-07T12:00');
N('«Onsdag 18:00» mandag, AI tom → onsdag 18:00',{dato:null},'Onsdag 18:00','2026-10-26T19:43','2026-10-28T18:00');
N('«Ringe torsdag» mandag, AI 12:00 + lært time 17 → 17:00 (Eskil)',{dato:'2026-10-29T12:00',eksaktDato:false},'Ringe torsdag','2026-10-26T20:01','2026-10-29T17:00',17);
N('«ringe I sept 2027», AI tom → 1. sep 2027',{dato:null},'[tlf] Akkuratt bundet seg opp ringe I sept 2027.','2026-10-26T20:51','2027-09-01T12:00');
N('«ringe I sept 2027», AI riktig + lært time 21, langt frem → urørt',{dato:'2027-09-01T12:00',eksaktDato:false},'[tlf] Akkuratt bundet seg opp ringe I sept 2027.','2026-10-26T20:51','2027-09-01T12:00',21);
N('«Send melding 1. februar» (også «i februar» i teksten), AI tom → 1. feb 2027',{dato:null},'[tlf] Mobil u 30 Julian julseth Sende melding om ubegrenset i februar når de får Netflix via huset å han slipper via ice Send melding 1. februar','2026-10-26T20:02','2027-02-01T12:00');
N('tomt notat, AI tom → ingen dato',{dato:null},'','2026-10-24T16:45',null);
// --- 28.10.2026 (Christian): «neste <ukedag>» = ukedagen i foerstkommende uke (= «<ukedag> neste uke»); maaned alene = foerste virkedag; salgsrunde fra linja ---
N('«neste mandag» torsdag, AI tom → mandag 26.10 (Haakon)',{dato:null},'[tlf] Ringe neste mandag. Eier to hus hp','2026-10-22T16:06','2026-10-26T12:00');
N('«neste mandag» torsdag, AI +7 (2.11) → 26.10',{dato:'2026-11-02T12:00',eksaktDato:false},'[tlf] Ringe neste mandag. Eier to hus hp','2026-10-22T16:06','2026-10-26T12:00');
N('«neste mandag» torsdag, AI riktig + lært time 21 → 26.10 kl 21',{dato:'2026-10-26T12:00',eksaktDato:false},'Ringe neste mandag','2026-10-22T16:06','2026-10-26T21:00',21);
N('«neste mandag» søndag → i morgen (mandag i uka som kommer)',{dato:null},'ring neste mandag','2026-10-25T12:00','2026-10-26T12:00');
N('«neste mandag» mandag → mandag om en uke',{dato:null},'ring neste mandag','2026-10-26T12:00','2026-11-02T12:00');
N('«neste fredag» torsdag → fredag i uka som kommer (30.10), uendret',{dato:null},'Skal ta kontak, ring opp neste fredag, om ikke','2026-10-22T19:21','2026-10-30T12:00');
N('«neste fredag kl 17» torsdag, AI i morgen → 30.10 kl 17',{dato:'2026-10-23T17:00',eksaktDato:false},'ring neste fredag kl 17','2026-10-22T19:21','2026-10-30T17:00');
N('«Ring Mai 2027» AI tom → mandag 3. mai (1. mai er lørdag + helligdag; Nicolai)',{dato:null},'Ring Mai 2027. Bryr seg kun om pris','2026-09-28T18:02','2027-05-03T12:00');
N('«Ring Mai 2027» AI 1. mai → 3. mai',{dato:'2027-05-01T12:00',eksaktDato:false},'Ring Mai 2027. Bryr seg kun om pris','2026-09-28T18:02','2027-05-03T12:00');
N('«Ring Mai 2027» AI 1. mai merket eksakt → likevel 3. mai (ingen dagtall i notatet)',{dato:'2027-05-01T12:00',eksaktDato:true},'Ring Mai 2027. Bryr seg kun om pris','2026-09-28T18:02','2027-05-03T12:00');
N('«i januar/februar» AI 1. jan → 4. jan (Jørgen)',{dato:'2027-01-01T12:00',eksaktDato:false},'Ring kunden opp igjen i januar/februar','2026-10-21T15:23','2027-01-04T12:00');
N('«Ringe 1 februar» AI tom → den 1. (dagtall i notatet)',{dato:null},'Ringe 1 februar','2026-10-21T15:23','2027-02-01T12:00');
N('«Ring 1. mai» AI 1. mai eksakt → beholdes (dagtall)',{dato:'2027-05-01T12:00',eksaktDato:true},'Ring 1. mai','2026-10-21T15:23','2027-05-01T12:00');
N('«ringe august» AI tom → mandag 2. aug 2027',{dato:null},'ringe august','2026-10-21T15:23','2027-08-02T12:00');
N('«ringe desember» AI tom → tirsdag 1. des 2026 (virkedag alt)',{dato:null},'ringe desember','2026-10-21T15:23','2026-12-01T12:00');
N('«mandag 1. februar» AI eksakt → beholdes (ukedag i notatet)',{dato:'2027-02-01T12:00',eksaktDato:true},'ring mandag 1. februar','2026-10-21T15:23','2027-02-01T12:00');
N('«binding til mai» alene → fortsatt uken foer den 1. (24. april)',{dato:null},'Telenor 500, binding til mai','2026-10-20T15:00','2027-04-24T12:00');
// --- 29.10.2026: pris tolket som klokkeslett («betaler 1149» → 11:49, falsk dato; Herman). Haakon har samme mønster («totalt 1700», «for 2100», «Betalte over 1000») ---
T('Interessert betaler 1149 + Viaplay og tv2',null);T('Nexgt og riks for totalt 1700 med Netflix',null);T('nexgt 30l for 2100. Ga',null);T('gitt tilbud 1097',null);
T('Ringe i morgen 1430, betaler 1149',14,30);T('Ringe 1230 fredag, måtte sjekke hva han betaler',12,30);T('Snakke mandag 1530. Intressert',15,30);
N('«betaler 1149» uten tidsord, AI tom → ingen dato (Herman)',{dato:null},'Interessert betaler 1149 + Viaplay og tv2','2026-10-29T19:03',null);
N('«totalt 1700» + lørdag, AI lørdag 12 → 12 beholdes',{dato:'2026-08-29T12:00',eksaktDato:false},'Skal svare ja. Nexgt og riks for totalt 1700 med Netflix. Må ringe lørdag','2026-08-27T18:00','2026-08-29T12:00');
const FV=(y,m,want)=>ok('første virkedag: '+y+'-'+(m+1),api.foersteVirkedag(y,m).toISOString().slice(0,10),want);
FV(2027,0,'2027-01-04');FV(2027,4,'2027-05-03');FV(2026,11,'2026-12-01');FV(2027,7,'2027-08-02');FV(2026,4,'2026-05-04');FV(2027,1,'2027-02-01');FV(2027,11,'2027-12-01');
const S=(inn,want)=>ok('salgsrunde: '+JSON.stringify(inn),api.salgsrundeFraLinje(inn),want);
S('Troms Tromsø A 2','Tromsø A2');S('Troms Tromsø A2','Tromsø A2');S('Agder Lyngdal 2','Lyngdal 2');S('FTTH Oslo Hoeybraaten 2_Juli_26','Hoeybraaten 2');S('Tromsø A2','Tromsø A2');S('Lyngdal 2','Lyngdal 2');
S('Vestland Åsane B 1','Åsane B1');S('Innlandet Hamar','Hamar');S('Troms Tromsø A 2 R2','Tromsø A2');S('A 2','');S('','');S(null,'');S('Rogaland Sandnes 12','Sandnes 12');S('Nordland Bodø C3 mai 26','Bodø C3');
// --- 21.10.2026: modellen skrev to JSON-objekter («Korrigering: …») på «Komme tilbke» i 3 av 5 kjøringer → bruk det siste ---
const J=(name,t,want)=>ok('json: '+name,api.sisteJsonObjekt(t),want);
J('to objekter → det siste',' {"dato":"2026-10-19T21:05","datoGrunn":"a"}\n\nKorrigering: Naa er 19:05 {ikke json}.\n\n{"dato":"2026-10-19T21:15","datoGrunn":"b"}',{dato:'2026-10-19T21:15',datoGrunn:'b'});
J('ett objekt',' {"a":1,"b":{"c":"}"}}',{a:1,b:{c:'}'}});
J('avkuttet svar → null','{"a":1,"b":',null);
J('streng med escapet anførselstegn','{"k":"si \\"hei\\" {"}',{k:'si "hei" {'});
J('ingen json','bare tekst',null);
// --- 13.11.2026: telefonnummer skrevet i notatet → Telefon-feltet (oppdiktede numre) ---
const TLF=(inn,want)=>ok('tlf i notat: '+JSON.stringify(inn),api.tlfFraNotat(inn),want);
TLF('91234567. Ola. Finne ut av binding. Snakket med kone. Intressert','91234567');TLF('41234567 snakke med kone. Er Intressert. Bruker ikke tv','41234567');TLF('Ring 912 34 567 i morgen','91234567');TLF('tlf 91 23 45 67','91234567');
TLF('+47 912 34 567','+4791234567');TLF('+4791234567 ring etter 17','+4791234567');TLF('0047 41234567','+4741234567');TLF('38051234 fasttelefon','38051234');TLF('91234567 2 barn','91234567');TLF('Kona: 98765432, han: 91234567','98765432');
TLF('tlf 47 91 23 45 67','91234567');TLF('4123456 ma','');TLF('Ringe imorgen 1430','');TLF('Sendt 1497, bør svare ja','');TLF('binding til 31.12.2027','');TLF('Besøksnr 10949082','');TLF('org 987654321','');TLF('Betaler 599 49 399','');
TLF('Ring opp mandag, Altibox, 3 ice en voksen Netflix, en 12 og en 14','');TLF('Telenor 1000 og T-We','');TLF('Cancelled 2026-08-22. Within','');TLF('Interessert betaler 1149 + Viaplay og tv2','');TLF('','');TLF(null,'');TLF('Telenor\n4791234567\nSend tilbud på melding','+4791234567');TLF('47123456 ring i morgen','47123456');TLF('479123456789','');
console.log(fail?('\n'+fail+' FEIL'):'\nAlle tester OK');process.exit(fail?1:0);
