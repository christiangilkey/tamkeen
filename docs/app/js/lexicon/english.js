import{EDGE_PUNCT as s}from"../wordlookup.js";export function englishWord(e){let o=String(e||"").normalize("NFC").replace(/[’ʼ`´]/g,"'").toLowerCase().replace(s,"");const n={"won't":"will","can't":"can",cannot:"can","shan't":"shall","ain't":"be","y'all":"you"};return n[o]?n[o]:(o=o.replace(/n't$/,"").replace(/'(s|ll|re|ve|d|m)$/,"").replace(/s'$/,"s"),o)}const f=new Set(`
ask out|back down|back off|back up|beat up|blow up|break down|break in|break into|break off|break out|break up|bring about|
bring back|bring down|bring in|bring out|bring up|brush up|build up|burn down|burn out|call back|call in|call off|call on|
call up|calm down|carry on|carry out|catch on|catch up|check in|check out|cheer up|chill out|clean up|clear up|close down|
come about|come across|come along|come apart|come back|come by|come down|come forward|come in|come off|come on|come out|
come over|come round|come through|come up|count on|cover up|cross out|cut back|cut down|cut off|cut out|deal with|die out|
do over|do up|do without|drag on|draw up|dress up|drop by|drop in|drop off|drop out|eat out|end up|fall apart|fall behind|
fall down|fall for|fall off|fall out|fall through|figure out|fill in|fill out|fill up|find out|fit in|freak out|get across|
get ahead|get along|get around|get away|get back|get by|get down|get in|get into|get off|get on|get out|get over|get through|
get together|get up|give away|give back|give in|give out|give up|go about|go after|go ahead|go along|go away|go back|go by|
go down|go for|go in|go off|go on|go out|go over|go through|go up|go with|go without|grow up|hand in|hand out|hang on|
hang out|hang up|head back|head out|hear from|help out|hold back|hold on|hold up|hurry up|join in|keep away|keep on|keep up|
kick off|knock down|knock out|lay off|lay out|leave out|let down|let in|let out|lie down|light up|line up|live up|lock up|
log in|log out|look after|look around|look back|look down|look for|look forward|look into|look out|look over|look up|
make out|make up|mess up|mix up|move in|move on|move out|open up|pass away|pass by|pass out|pay back|pay off|pick on|
pick out|pick up|play down|plug in|point out|pull off|pull out|pull over|pull through|pull up|put away|put back|put down|
put off|put on|put out|put through|put together|put up|run across|run away|run into|run out|run over|screw up|see off|
sell out|send back|set off|set out|set up|settle down|shop around|show off|show up|shut down|shut up|sign in|sign out|
sign up|sit down|slow down|sort out|speak up|stand by|stand for|stand out|stand up|start over|stay up|step down|stick out|
stick to|switch off|switch on|take after|take apart|take away|take back|take down|take in|take off|take on|take out|
take over|take up|talk over|tear down|tear up|think about|think over|throw away|throw out|throw up|tidy up|try on|
try out|turn around|turn away|turn back|turn down|turn in|turn into|turn off|turn on|turn out|turn over|turn up|use up|
wake up|warm up|wash up|watch out|wear off|wear out|work out|wrap up|write down|write up`.trim().split(/\|\s*/)),g=new Set(["it","them","him","her","me","us","you","this","that","these","those"]),h=[[/ies$/,"y"],[/ied$/,"y"],[/(\w)\1(ing|ed)$/,"$1"],[/(ing|ed)$/,"e"],[/(ing|ed)$/,""],[/(?<=[sxz]|ch|sh)es$/,""],[/s$/,""]];function k(e,o){for(const[n,u]of h){if(!n.test(e))continue;const a=e.replace(n,u);if(a.length>=3&&o.isLemma.has(a))return a}return null}const d=(e,o)=>o&&(o.lookup(e)||k(e,o))||e;export function analyzeEnglish(e,o=null){const n=e.map(englishWord),u=n.map(t=>/\p{L}/u.test(t)?d(t,o):null),a=u.map(t=>t?{key:`en|${t}|x`,lemma:t,pos:"",root:""}:null),l=e.map(t=>/[.!?,;:)\]]["'”’]*$/u.test(String(t||"")));for(let t=0;t<u.length;t++)if(!(!u[t]||l[t]))for(const i of[1,2]){const r=t+i;if(r>=u.length||!u[r]||i===2&&(!g.has(n[t+1])||l[t+1]))break;const p=`${u[t]} ${n[r]}`;if(f.has(p)){const c={key:`en|${p}|x`,lemma:p,pos:"phrasal verb",root:""};a[t]=c,a[r]=c;break}}return a}export function pronunciation(e,o){if(!o||!o.ipa)return"";const n=String(e||"").normalize("NFC").replace(/[’ʼ`´]/g,"'").toLowerCase().replace(s,""),u=o.ipa[n]||o.ipa[englishWord(e)];return u?`/${u}/`:""}
//# sourceMappingURL=english.js.map
