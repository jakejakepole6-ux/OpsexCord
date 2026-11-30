/**
 * @name OpsexCord
 * @author @geofeed on discord
 */

const NAME = "WritingAssistant";

const DEFAULTS = {
  enabled: true, harper: true, spelling: true, dictionary: true, underline: true, contractions: true, fixI: true, repeats: true, spacing: true, grammar: true, capFirst: false,
  custom: "", personal: "", snippetsOn: true,
  snippets: "shrug=\u00af\\_(\u30c4)_/\u00af || gg=good game || brb=be right back || gl=good luck, have fun"
};

const TYPOS = new Map(`teh=the;hte=the;adn=and;nad=and;taht=that;thta=that;thier=their;theri=their;thsi=this;tihs=this;wiht=with;wtih=with;whith=with;
jsut=just;juts=just;waht=what;whta=what;wnat=want;yuo=you;yoru=your;recieve=receive;recieved=received;reciever=receiver;recieving=receiving;recive=receive;recived=received;
wierd=weird;definately=definitely;definatly=definitely;definitly=definitely;defintely=definitely;definetly=definitely;definate=definite;seperate=separate;seperately=separately;
occured=occurred;occuring=occurring;occurence=occurrence;occurance=occurrence;occurrance=occurrence;untill=until;tommorow=tomorrow;tomorow=tomorrow;tommorrow=tomorrow;
becuase=because;beacuse=because;becasue=because;bacause=because;beacause=because;freind=friend;freinds=friends;firend=friend;firends=friends;beleive=believe;belive=believe;
beleived=believed;beleif=belief;acheive=achieve;acheived=achieved;wich=which;whcih=which;wihch=which;alot=a lot;infront=in front;eachother=each other;atleast=at least;
noone=no one;everytime=every time;aswell=as well;ofcourse=of course;thankyou=thank you;accomodate=accommodate;acommodate=accommodate;adress=address;agressive=aggressive;
apparantly=apparently;appearence=appearance;arguement=argument;basicly=basically;begining=beginning;buisness=business;bussiness=business;calender=calendar;camoflage=camouflage;
cemetary=cemetery;collegue=colleague;comming=coming;commited=committed;completly=completely;concious=conscious;curiousity=curiosity;decieve=deceive;dissapoint=disappoint;
dissapointed=disappointed;dissapear=disappear;embarass=embarrass;embarassed=embarrassed;enviroment=environment;existance=existence;experiance=experience;expierence=experience;
familar=familiar;finaly=finally;finnaly=finally;foriegn=foreign;fourty=forty;goverment=government;gaurd=guard;happend=happened;harrass=harass;hieght=height;heirarchy=hierarchy;
immediatly=immediately;independant=independent;interupt=interrupt;knowlege=knowledge;libary=library;lisence=license;maintainance=maintenance;millenium=millennium;mispell=misspell;
neccessary=necessary;necesary=necessary;noticable=noticeable;occassion=occasion;occassionally=occasionally;persistant=persistent;posession=possession;prefered=preferred;
privelege=privilege;publically=publicly;realy=really;reccomend=recommend;recomend=recommend;refered=referred;relevent=relevant;religous=religious;remeber=remember;
resistence=resistance;responsability=responsibility;rythm=rhythm;secretery=secretary;sieze=seize;similiar=similar;sincerly=sincerely;speach=speech;succesful=successful;
successfull=successful;sucess=success;suprise=surprise;suprised=surprised;supress=suppress;tounge=tongue;truely=truly;twelth=twelfth;tyrany=tyranny;unfortunatly=unfortunately;
usualy=usually;vaccum=vacuum;vegtable=vegetable;writting=writing;writen=written;yesturday=yesterday;ahve=have;hvae=have;gvie=give;giev=give;mkae=make;amke=make;tiem=time;
peopel=people;poeple=people;pepole=people;peice=piece;thign=thing;thigns=things;somthing=something;somethign=something;anythign=anything;everythign=everything;nothign=nothing;
togehter=together;togther=together;diffrent=different;differnt=different;diffirent=different;diffrence=difference;diference=difference;woudl=would;shoudl=should;coudl=could;
knwo=know;konw=know;liek=like;lkie=like;thnaks=thanks;thansk=thanks;wensday=Wednesday;wednsday=Wednesday;febuary=February;greatful=grateful;excersize=exercise;excercise=exercise;
excellant=excellent;accross=across;beautifull=beautiful;beutiful=beautiful;beatiful=beautiful;carreer=career;catagory=category;choosen=chosen;comunity=community;
comunication=communication;convienient=convenient;desparate=desperate;dilemna=dilemma;intresting=interesting;interesing=interesting;inteligent=intelligent;langauge=language;
lenght=length;mesage=message;messege=message;oppurtunity=opportunity;oppertunity=opportunity;paralel=parallel;particulary=particularly;personaly=personally;posible=possible;
possable=possible;pronounciation=pronunciation;reciept=receipt;reguardless=regardless;scedule=schedule;shedule=schedule;sentance=sentence;strenght=strength;stoped=stopped;
studing=studying;supose=suppose;temperture=temperature;tendancy=tendency;transfered=transferred;unneccessary=unnecessary;yeild=yield;probaly=probably;probaby=probably;
tahn=than;plese=please;pleaes=please;somtimes=sometimes;sometiems=sometimes;allready=already;alreayd=already;alraedy=already;alredy=already;absolutly=absolutely;actualy=actually;
actualyl=actually;basicaly=basically;generaly=generally;especialy=especially;especally=especially;obviosly=obviously;obvioulsy=obviously;seriosly=seriously;seriusly=seriously;
totaly=totally;atention=attention;advertisment=advertisement;agian=again;aroudn=around;arround=around;awsome=awesome;chnage=change;cheif=chief;commerical=commercial;compnay=company;
confortable=comfortable;conection=connection;describtion=description;develope=develop;developement=development`
  .split(/;\s*/).map((p) => p.trim()).filter(Boolean).map((p) => p.split("=")).filter((p) => p.length === 2));

const CONTRACTIONS = new Map(Object.entries({
  dont: "don't", cant: "can't", wont: "won't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", hasnt: "hasn't", havent: "haven't",
  hadnt: "hadn't", doesnt: "doesn't", dosnt: "doesn't", didnt: "didn't", couldnt: "couldn't", shouldnt: "shouldn't", wouldnt: "wouldn't",
  im: "I'm", ive: "I've", "i'm": "I'm", "i'll": "I'll", "i've": "I've", "i'd": "I'd", youre: "you're", theyre: "they're", thats: "that's",
  whats: "what's", hes: "he's", shes: "she's", theres: "there's", heres: "here's", wheres: "where's"
}));
const SLANG = new Set(("lol lmao lmfao lmaoo lmaooo rofl bruh bro bros fr ngl tbh idk idc imo imho btw omg omfg wtf wth smh ty thx tysm pls plz nvm brb gtg g2g gg ggs ez rn irl af ikr " +
  "yall ya yeah yea yep yup nah nope ok okay k kk lmk ig istg hbu wyd wbu sus cap lowkey highkey vibe vibes bet dw np yw gm gn ily stfu ffs tf mb gonna wanna gotta kinda sorta " +
  "dunno lemme gimme ur u r ppl rly sry pfp dm dms vc discord nitro emoji emojis gif gifs haha hahaha hehe xd uwu owo etc ok's aight ight finna tryna bruv mate rizz fyi asap " +
  "selfie wifi lmaooo prolly def defo frfr ong deadass becuz bcuz becoz yo sup hmm hmmm mhm ugh oof yikes welp meh ahh ahhh ayo ofc obv prob probs tho thru cuz cause coz bc abt w/ wym nm jk jkjk").split(" "));
const AN_SOUND = /^(hour|honest|honou?r|heir|herb)/i;
const A_SOUND = /^(uni|use|usu|uti|ure|eu|one|once|ubiq|uk\b|us\b|usb\b|url\b|ufo\b)/i;

const SAFE_REPEAT = new Set("the a an and to of in is are was it for on with at this my i you we they be as but or if me your he she".split(" "));

const EN_WORDS = new Set(("the and is are was were you that this with for have has had not but what can just it i to of in on my me be so do we they he she if at as your all from will " +
  "here there know think like get go got good yeah ok okay how when where who why now then out up about want need see one would could should been its our their them her him his " +
  "really well thanks please hello hi hey lol bro man dude sorry yes no maybe sure thing time people some more very much too also back over only still").split(" "));
const OTHER_WORDS = [
  "el la los las de que y en un una es por con para se lo me mi te pero como muy esta estoy soy yo tu si al del hola",
  "le la les des et est une pas pour dans je tu il elle nous vous ce sur avec mais ne oui suis",
  "der die das und ist nicht ich du ein eine zu mit auf für den dem von sie wir aber auch wie war im ins zum zur",
  "o os as um uma com não mas em eu você isso muito está sim já foi",
  "il lo gli di che è per con non mi ti sono io ma come anche questo molto"
].map((s) => new Set(s.split(" ")));

function englishOK(text) {
  if (/[^\u0000-\u024F\s\p{P}\p{S}\p{N}]/u.test(text)) return false;
  const toks = text.toLowerCase().match(/[\p{L}']+/gu) || [];
  const en = toks.filter((w) => EN_WORDS.has(w)).length;
  const other = Math.max(0, ...OTHER_WORDS.map((set) => toks.reduce((n, w) => n + (set.has(w) ? (w === "im" ? 0.5 : 1) : 0), 0)));
  return en > other || other === 0;
}

const PROTECT = [/```[\s\S]*?```/g, /`[^`\n]*`/g, /https?:\/\/\S+/gi, /<a?:\w+:\d+>/g, /<[@#][!&]?\d+>/g, /:[A-Za-z0-9_]{2,}:/g, /[@#][\w.-]+/g, /\b[\w.+-]+@[\w-]+\.[\w.]+\b/g];
function protectedRanges(text) {
  const out = [];
  for (const re of PROTECT) { re.lastIndex = 0; let m; while ((m = re.exec(text))) out.push([m.index, m.index + m[0].length]); }
  return out;
}
const matchCase = (orig, rep) => {
  if (orig.length > 1 && orig === orig.toUpperCase() && orig !== orig.toLowerCase()) return rep.toUpperCase();
  if (orig[0] !== orig[0].toLowerCase() && !/^[A-Z]/.test(rep)) return rep[0].toUpperCase() + rep.slice(1);
  return rep;
};

function parseMap(str, sep) {
  const m = new Map();
  for (const part of String(str || "").split(sep)) {
    const i = part.indexOf("=");
    if (i < 1) continue;
    const k = part.slice(0, i).trim().toLowerCase(), v = part.slice(i + 1).trim();
    if (k && v && !/\s/.test(k)) m.set(k, v);
  }
  return m;
}

function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}

function analyze(text, opts) {
  const o = Object.assign({ spelling: true, dictionary: true, contractions: true, fixI: true, repeats: true, spacing: true, grammar: true, capFirst: false, custom: new Map(), ignore: new Set(), spell: null }, opts);
  const prot = protectedRanges(text);
  const isProt = (a, b) => prot.some(([s, e]) => a < e && b > s);
  const en = englishOK(text);
  const fixes = [];
  const GROUP = { spelling: "spelling", dictionary: "spelling", custom: "spelling", contraction: "grammar", "capital I": "grammar", grammar: "grammar", "a / an": "grammar" };
  const add = (start, end, to, kind, extra) => {
    const from = text.slice(start, end);
    if (from === to || isProt(start, end) || o.ignore.has(from.toLowerCase())) return;
    fixes.push(Object.assign({ start, end, from, to, kind, group: GROUP[kind] || "style", sugs: to === undefined ? [] : [to], auto: true }, extra));
  };
  const unknown = [];

  const WORD = /(?<![\p{L}\p{N}_@#\/.:'-])[A-Za-z][A-Za-z']*(?![\p{L}\p{N}_@#\/-]|\.\w)/gu;
  let m;
  while ((m = WORD.exec(text))) {
    let w = m[0], lower = w.toLowerCase();
    if (w.endsWith("'")) { w = w.slice(0, -1); lower = lower.slice(0, -1); }
    const s = m.index, e = s + w.length;
    if (o.custom.has(lower)) { add(s, e, matchCase(w, o.custom.get(lower)), "custom"); continue; }
    if (en && o.contractions && CONTRACTIONS.has(lower) && !(lower.includes("'") && w === CONTRACTIONS.get(lower))) { add(s, e, CONTRACTIONS.get(lower), "contraction"); continue; }
    if (en && o.fixI && w === "i") { add(s, e, "I", "capital I"); continue; }
    if (o.spelling && TYPOS.has(lower)) { add(s, e, matchCase(w, TYPOS.get(lower)), "spelling"); continue; }
    if (en && o.dictionary && o.spell && w.length > 2 && !SLANG.has(lower) && !CONTRACTIONS.has(lower) && !o.ignore.has(lower)
      && !(w.length > 1 && w === w.toUpperCase()) && !/(.)\1\1/i.test(w) && !(/^[A-Z]/.test(w) && s > 0 && !/[.!?]\s*$/.test(text.slice(0, s))))
      unknown.push([s, e, w]);
  }
  if (unknown.length) {
    let bad = [];
    try { bad = o.spell.check([...new Set(unknown.map((u) => u[2]))]) || []; } catch {}
    const badSet = new Set(bad);
    for (const [s, e, w] of unknown) {
      if (!badSet.has(w)) continue;
      let sugs = [];
      try { sugs = (o.spell.suggest(w) || []).filter((x) => x && x !== w).slice(0, 5).map((x) => matchCase(w, x)); } catch {}
      const best = sugs[0];
      add(s, e, best || w, "dictionary", { sugs, auto: !!best && w.length >= 4 && !/^[A-Z]/.test(w) && editDistance(w.toLowerCase(), best.toLowerCase()) <= 2 && !/\s/.test(best) });
    }
  }

  if (en && o.grammar) {
    const rules = [
      [/\b(should|could|would|must|might)\s+of\b/gi, (g) => `${g[1]} have`],
      [/\byour\s+(welcome|going|doing|being|getting|gonna|not|a|an|the|so|too|very)\b/gi, (g) => `${/^Y/.test(g[0]) ? "You're" : "you're"} ${g[1]}`],
      [/\btheir\s+(is|are|was|were)\b/gi, (g) => `${/^T/.test(g[0]) ? "There" : "there"} ${g[1]}`],
      [/\byour\s+(right|wrong|welcome|sure|kidding|joking|funny|cute|crazy|insane|mad|dumb|smart|good|bad|late|early|done|here|there|back|lucky|fine|okay|ok)\b/gi, (g) => `${/^Y/.test(g[0]) ? "You're" : "you're"} ${g[1]}`],
      [/\b(their|there)\s+(going|gonna|coming|doing|not|being|getting|so|too|really|always|never|still|probably)\b/gi, (g) => `${/^T/.test(g[0]) ? "They're" : "they're"} ${g[2]}`],
      [/\bits\s+(been|not|a|an|the|so|too|very|really|just|gonna|going|fine|ok|okay|over|true|time|like|only|all)\b/gi, (g) => `${/^I/.test(g[0]) ? "It's" : "it's"} ${g[1]}`],
      [/\b(more|less|better|worse|bigger|smaller|faster|slower|higher|lower|rather|other|greater|older|younger|easier|harder)\s+then\b/gi, (g) => `${g[1]} than`],
      [/\bto\s+(much|many|late|early|bad|good|far|long|soon|big|small|hard|easy)\b/gi, (g) => `${/^T/.test(g[0]) ? "Too" : "too"} ${g[1]}`],
      [/\b(i|we|they|he|she)\s+use\s+to\b(?=\s+\w)/gi, (g) => `${g[1] === "i" ? "I" : g[1]} used to`],
      [/\b(am|is|are|was|were|'m|'re|'s)\s+suppose\s+to\b/gi, (g) => `${g[1]} supposed to`],
      [/\bcould\s+care\s+less\b/gi, () => "couldn't care less"],
      [/\bi\s+seen\b/gi, () => "I saw"],
      [/\b(alot)\b/gi, () => "a lot"],
      [/\bthere\s+(own|car|house|phone|mom|dad|friends?|account|server|name|names)\b/gi, (g) => `${/^T/.test(g[0]) ? "Their" : "their"} ${g[1]}`]
    ];
    for (const [re, build] of rules) { re.lastIndex = 0; let g; while ((g = re.exec(text))) add(g.index, g.index + g[0].length, build(g), "grammar"); }
  }
  if (en && o.grammar) {
    const re = /\b(a|an)\s+([A-Za-z][\w'-]*)/gi; let g;
    while ((g = re.exec(text))) {
      const art = g[1], next = g[2];
      if (next.length === 1 || /^[A-Z]{2,}$/.test(next)) continue;
      const vowel = (/^[aeiou]/i.test(next) && !A_SOUND.test(next)) || AN_SOUND.test(next);
      const want = vowel ? "an" : "a";
      if (art.toLowerCase() !== want) add(g.index, g.index + art.length, matchCase(art, want), "a / an");
    }
  }
  if (en && o.repeats) {
    const re = /\b([A-Za-z]+)\s+\1\b/gi; let g;
    while ((g = re.exec(text))) if (SAFE_REPEAT.has(g[1].toLowerCase())) add(g.index, g.index + g[0].length, g[1], "repeated word");
  }
  if (o.spacing) {
    let g; const dbl = /(?<=\S) {2,}(?=\S)/g;
    while ((g = dbl.exec(text))) add(g.index, g.index + g[0].length, " ", "double space");
    if (en) { const sp = /(?<=[A-Za-z0-9]) +(?=[,.!?;](?:\s|$))/g; while ((g = sp.exec(text))) add(g.index, g.index + g[0].length, "", "space before punctuation"); }
  }
  if (en && o.capFirst) {
    const re = /(^\s*|[.!?]\s+)([a-z])/g; let g;
    while ((g = re.exec(text))) { const at = g.index + g[1].length; add(at, at + 1, g[2].toUpperCase(), "capital letter"); }
  }

  fixes.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  const out = [];
  for (const f of fixes) if (!out.length || f.start >= out[out.length - 1].end) out.push(f);
  return out;
}
const HARPER_TITLES = [
  [/spell/i, "Correct your spelling"], [/agree|grammar|tense|plural/i, "Fix the grammar"], [/word ?choice|usage|eggcorn|malaprop/i, "Choose the right word"],
  [/punctu/i, "Fix the punctuation"], [/repet/i, "Remove the repetition"], [/capital/i, "Fix capitalization"], [/style|readab|enhance|redundan|wordiness/i, "Improve the wording"]
];
function mergeHarper(text, local, lints, o) {
  const prot = protectedRanges(text);
  const isProt = (a, b) => prot.some(([s, e]) => a < e && b > s);
  const skipWord = (w) => { const k = w.toLowerCase(); return o.ignore.has(k) || SLANG.has(k) || CONTRACTIONS.has(k); };
  const mine = [];
  for (const l of lints || []) {
    if (!(l.end > l.start) || isProt(l.start, l.end) || o.ignore.has(String(l.from).toLowerCase())) continue;
    const kind = String(l.kind || "");
    let group = /spell/i.test(kind) ? "spelling" : /punctu|format|style|readab|repet|enhance|redundan/i.test(kind) ? "style" : "grammar";
    if (group === "spelling" && (!o.dictionary || skipWord(l.from))) continue;
    if (/capital/i.test(kind) && !(/^i('|$)/.test(l.from) && o.fixI) && !o.capFirst) continue;
    if (group === "grammar" && !o.grammar) continue;
    const sugs = (l.sugs || []).filter((x) => typeof x === "string");
    const best = sugs[0];
    const auto = best !== undefined && (group !== "spelling" || (!/^[A-Z]/.test(l.from) && best && l.from.length >= 3 && editDistance(l.from.toLowerCase(), best.toLowerCase()) <= 2));
    mine.push({ start: l.start, end: l.end, from: l.from, to: best === undefined ? l.from : best, kind: "harper", group, sugs, auto, message: l.message,
      title: (HARPER_TITLES.find(([re]) => re.test(kind)) || [0, "Suggestion"])[1] });
  }
  const all = [...mine, ...local.filter((f) => !mine.some((h) => f.start < h.end && f.end > h.start))];
  all.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));
  const out = [];
  for (const f of all) if (!out.length || f.start >= out[out.length - 1].end) out.push(f);
  return out;
}
const applyFixes = (text, fixes) => [...fixes].sort((a, b) => b.start - a.start).reduce((t, f) => t.slice(0, f.start) + f.to + t.slice(f.end), text);

const keyHit = (e, id, def) => {
  const K = window.OPSEC_KEYS;
  let accel = def;
  try { const a = K && typeof K.accel === "function" && K.accel(id); if (typeof a === "string" && a) accel = a; } catch {}
  const parts = accel.split("+").map((x) => x.trim()).filter(Boolean);
  let key = (parts.pop() || "").toLowerCase();
  key = { space: " ", esc: "escape", up: "arrowup", down: "arrowdown", left: "arrowleft", right: "arrowright", plus: "+", return: "enter", del: "delete", ins: "insert" }[key] || key;
  const m = new Set(parts.map((x) => x.toLowerCase()));
  const ctrl = m.has("control") || m.has("ctrl") || m.has("commandorcontrol") || m.has("cmdorctrl");
  if (!!e.ctrlKey !== ctrl || !!e.altKey !== (m.has("alt") || m.has("option")) || !!e.shiftKey !== m.has("shift") || !!e.metaKey !== (m.has("meta") || m.has("super") || m.has("cmd") || m.has("command"))) return false;
  const k = String(e.key || "").toLowerCase();
  return k === key || (key.length === 1 && (e.code === "Key" + key.toUpperCase() || e.code === "Digit" + key));
};
const keyLabel = (id, def) => (window.OPSEC_KEYS && window.OPSEC_KEYS.label && window.OPSEC_KEYS.label(id)) || def;

const EDITOR = '[data-slate-editor="true"][role="textbox"]';
const COLORS = { spelling: "#f2555a", grammar: "#4c9dff", style: "#e8b53a" };
const TITLES = {
  spelling: "Correct your spelling", dictionary: "Correct your spelling", custom: "Your correction", contraction: "Add an apostrophe",
  "capital I": "Capitalize \"I\"", grammar: "Fix the wording", "a / an": "Use the right article", "repeated word": "Remove the repeated word",
  "double space": "Remove the extra space", "space before punctuation": "Remove the space", "capital letter": "Capitalize the sentence"
};
const CSS = `
::highlight(opx-wa-spell){text-decoration:underline wavy #f2555a;text-decoration-thickness:1.5px;text-underline-offset:3px;text-decoration-skip-ink:none;background-color:rgba(242,85,90,.10);}
::highlight(opx-wa-gram){text-decoration:underline wavy #4c9dff;text-decoration-thickness:1.5px;text-underline-offset:3px;text-decoration-skip-ink:none;background-color:rgba(76,157,255,.10);}
::highlight(opx-wa-style){text-decoration:underline dotted #e8b53a;text-decoration-thickness:2px;text-underline-offset:3px;text-decoration-skip-ink:none;}
#opx-wa{position:fixed;z-index:9999;display:none;align-items:center;gap:8px;padding:4px 6px 4px 10px;border-radius:99px;
  background:rgba(14,14,18,.95);border:1px solid rgba(255,255,255,.12);box-shadow:0 6px 24px rgba(0,0,0,.5);color:#f4f4f5;
  font:12.5px/1.2 "gg sans","Segoe UI",system-ui,sans-serif;}
#opx-wa.on{display:flex;}
#opx-wa .opx-count{all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;font-weight:600;}
#opx-wa .opx-dot{width:9px;height:9px;border-radius:50%;}
#opx-wa .opx-all{all:unset;cursor:pointer;padding:4px 10px;border-radius:99px;background:#15a35a;color:#fff;font-weight:700;}
#opx-wa .opx-all:hover{filter:brightness(1.12);}
#opx-wa-card{position:fixed;z-index:10000;display:none;width:300px;border-radius:12px;overflow:hidden;
  background:#17181d;border:1px solid rgba(255,255,255,.12);box-shadow:0 14px 40px rgba(0,0,0,.55);color:#e9eaf0;
  font:13px/1.35 "gg sans","Segoe UI",system-ui,sans-serif;animation:opx-wa-in .12s ease-out;}
#opx-wa-card.on{display:block;}
@keyframes opx-wa-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
#opx-wa-card .opx-head{display:flex;align-items:center;gap:8px;padding:10px 12px 4px;font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#9a9ba6;}
#opx-wa-card .opx-dot{width:8px;height:8px;border-radius:50%;}
#opx-wa-card .opx-what{padding:2px 12px 8px;color:#c9cad3;}
#opx-wa-card .opx-what s{color:#ff8d8f;text-decoration-color:#ff8d8f;}
#opx-wa-card .opx-sugs{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 10px;}
#opx-wa-card .opx-sug{all:unset;cursor:pointer;padding:6px 12px;border-radius:8px;background:#15a35a;color:#fff;font-weight:700;font-size:13.5px;}
#opx-wa-card .opx-sug.alt{background:rgba(21,163,90,.16);color:#7be0a5;}
#opx-wa-card .opx-sug:hover{filter:brightness(1.15);}
#opx-wa-card .opx-none{color:#9a9ba6;font-style:italic;padding:0 12px 10px;}
#opx-wa-card .opx-acts{display:flex;border-top:1px solid rgba(255,255,255,.08);}
#opx-wa-card .opx-act{all:unset;cursor:pointer;flex:1;text-align:center;padding:8px 6px;color:#b6b8c4;font-size:12.5px;}
#opx-wa-card .opx-act:hover{background:rgba(255,255,255,.06);color:#fff;}
#opx-wa-card .opx-act+.opx-act{border-left:1px solid rgba(255,255,255,.08);}
`;

module.exports = class WritingAssistant {
  constructor() {
    this.s = Object.assign({}, DEFAULTS, BdApi.Opsex?.newUser ? { snippetsOn: false, harper: false } : {}, BdApi.Data.load(NAME, "settings"));
    this.ignore = new Set();
    this.fixes = [];
    this.cur = null;
  }
  save() { BdApi.Data.save(NAME, "settings", this.s); }
  toast(msg, type) { BdApi.UI.showToast(msg, { type: type || "info" }); }

  start() {
    BdApi.DOM.addStyle(NAME, CSS);
    this.bar = document.createElement("div");
    this.bar.id = "opx-wa";
    this.bar.addEventListener("mousedown", (e) => e.preventDefault());
    document.body.append(this.bar);
    this.card = document.createElement("div");
    this.card.id = "opx-wa-card";
    this.card.addEventListener("mousedown", (e) => e.preventDefault());
    this.card.addEventListener("mouseenter", () => clearTimeout(this.cardT));
    this.card.addEventListener("mouseleave", () => this.closeSoon());
    document.body.append(this.card);
    this.move = (e) => {
      if (!this.fixes || !this.fixes.length || !this.cur || this.card.contains(e.target)) return;
      if (!(e.target.closest && e.target.closest(EDITOR))) { if (this.cardFix) this.closeSoon(); return; }
      const hit = this.fixAt(e.clientX, e.clientY);
      clearTimeout(this.hoverT);
      if (hit) { if (this.cardFix !== hit[0]) this.hoverT = setTimeout(() => this.openCard(hit[0], hit[1]), 280); else clearTimeout(this.cardT); }
      else if (this.cardFix) this.closeSoon();
    };
    this.click = (e) => {
      if (!(e.target.closest && e.target.closest(EDITOR))) { if (this.cardFix && !this.card.contains(e.target)) this.closeCard(); return; }
      const hit = this.fixAt(e.clientX, e.clientY);
      if (hit) this.openCard(hit[0], hit[1]);
    };
    setTimeout(async () => {
      try {
        const st = (this.s.dictionary || this.s.harper) && window.OPSEC && window.OPSEC.spell && window.OPSEC.spell.status && await window.OPSEC.spell.status();
        if (st && !st.ok) {
          console.warn("[WritingAssistant] dictionary not found, looked in:", st.looked);
          this.toast("Writing Assistant: dictionary not found. Put spell-words.js next to main.js and fully restart.", "warning");
        }
        if (st && this.s.harper) {
          this.harperOk = !!st.harper;
          if (!st.harper) {
            console.warn("[WritingAssistant] Harper not available:", st.harperError);
            this.toast(st.harperError === "not installed"
              ? "Writing Assistant: advanced grammar (Harper) isn't installed. Run  npm install harper.js  in the OpsexCord folder, then restart."
              : "Writing Assistant: Harper couldn't start (" + st.harperError + "). Using the built-in checks.", "warning");
          }
        }
      } catch {}
    }, 12000);
    document.addEventListener("mousemove", this.move, true);
    document.addEventListener("mouseup", this.click, true);

    this.schedule = (e) => {
      const ed = e.target && e.target.closest && e.target.closest(EDITOR);
      if (!ed) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.update(ed), 170);
    };
    this.keyup = (e) => {
      const ed = e.target && e.target.closest && e.target.closest(EDITOR);
      if (!ed) return;
      if (e.key === " " && this.s.enabled && this.s.snippetsOn && this.expandSnippet(ed)) return;
      this.schedule(e);
    };
    this.keydown = (e) => {
      if (keyHit(e, "fixKey", "Control+Alt+Enter") && this.bar.classList.contains("on")) { e.preventDefault(); e.stopPropagation(); this.applyAll(); return; }
      if (e.key === "Escape" && this.cardFix) { e.stopPropagation(); this.closeCard(); return; }
      if (e.key === "Enter" && !e.shiftKey) this.hide();
    };
    this.focusout = (e) => { if (e.target.closest && e.target.closest(EDITOR)) setTimeout(() => { if (!document.activeElement?.closest?.(EDITOR) && !this.card.matches(":hover")) this.hide(); }, 180); };
    this.resize = () => { if (this.cur) { this.place(this.cur); this.closeCard(); } };
    this.watchIv = setInterval(() => {
      if (!this.bar || !this.bar.classList.contains("on")) return;
      const ed = this.cur;
      const r = ed && ed.isConnected ? ed.getBoundingClientRect() : null;
      const hit = r && r.width > 20 && r.bottom > 0 && r.top < innerHeight
        ? document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.left + Math.min(r.width / 2, 200))), Math.min(innerHeight - 2, Math.max(1, r.top + Math.min(r.height / 2, 14))))
        : null;
      const form = ed && ed.closest("form");
      if (!hit || !(ed.contains(hit) || (form && form.contains(hit)) || hit.closest('[id^="opx-"]'))) this.hide();
      else this.place(ed);
    }, 500);
    document.addEventListener("keyup", this.keyup, true);
    document.addEventListener("input", this.schedule, true);
    document.addEventListener("keydown", this.keydown, true);
    document.addEventListener("focusout", this.focusout, true);
    window.addEventListener("resize", this.resize);
  }
  stop() {
    document.removeEventListener("keyup", this.keyup, true);
    document.removeEventListener("input", this.schedule, true);
    document.removeEventListener("keydown", this.keydown, true);
    document.removeEventListener("focusout", this.focusout, true);
    window.removeEventListener("resize", this.resize);
    document.removeEventListener("mousemove", this.move, true);
    document.removeEventListener("mouseup", this.click, true);
    clearTimeout(this.timer); clearTimeout(this.hoverT); clearTimeout(this.cardT); clearInterval(this.watchIv);
    this.unmark();
    this.bar?.remove();
    this.card?.remove();
    BdApi.DOM.removeStyle(NAME);
  }

  readEditor(ed) {
    const out = { t: "", rich: false, map: [] };
    const push = (str, node, idx) => { for (let k = 0; k < str.length; k++) { out.t += str[k]; out.map.push(node ? [node, idx + k] : null); } };
    const walk = (n) => {
      if (n.nodeType === 3) { for (let i = 0; i < n.data.length; i++) { const c = n.data[i]; if (c !== "​" && c !== "﻿") push(c, n, i); } return; }
      if (n.nodeType !== 1) return;
      if (n.matches('[class*="mention"],[class*="timestamp"],[data-type="mention"],[class*="codeLine"],pre')) { out.rich = true; return; }
      if (n.tagName === "IMG") { const alt = n.getAttribute("alt") || ""; if (/^:.*:$/.test(alt) || n.dataset.id) out.rich = true; else push(alt, null); return; }
      if (n.tagName === "BR") { push("\n", null); return; }
      for (const c of n.childNodes) walk(c);
    };
    const paras = ed.querySelectorAll(':scope > [data-slate-node="element"]');
    if (paras.length) paras.forEach((p, i) => { if (i) push("\n", null); walk(p); });
    else walk(ed);
    return out;
  }
  async selectRange(ed, range) {
    ed.focus();
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)));
  }
  insertAtSelection(ed, text) {
    if (text === "") {
      const ev = new InputEvent("beforeinput", { inputType: "deleteContentBackward", bubbles: true, cancelable: true });
      if (ed.dispatchEvent(ev)) document.execCommand("delete");
      return;
    }
    let handled = false;
    try {
      const dt = new DataTransfer();
      dt.setData("text/plain", text);
      handled = !ed.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    } catch {}
    if (!handled) document.execCommand("insertText", false, text);
  }
  async writeEditor(ed, text) {
    const r = document.createRange();
    r.selectNodeContents(ed);
    await this.selectRange(ed, r);
    this.insertAtSelection(ed, text);
  }
  async replaceFix(ed, f, to) {
    const want = this.text.slice(0, f.start) + to + this.text.slice(f.end);
    const range = this.rangeFor(f);
    if (range) {
      await this.selectRange(ed, range);
      this.insertAtSelection(ed, to);
      await new Promise((r) => setTimeout(r, 90));
      if (this.readEditor(ed).t.replace(/\n$/, "") === want) return;
    }
    await this.writeEditor(ed, want);
  }
  rangeFor(f) {
    const a = this.map[f.start], b = this.map[f.end - 1];
    if (!a || !b || !a[0].isConnected || !b[0].isConnected) return null;
    try { const r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1] + 1); return r; } catch { return null; }
  }

  personal() { return new Set(String(this.s.personal || "").toLowerCase().split(/[\s,|]+/).filter(Boolean)); }
  opts() {
    const s = this.s;
    const sp = window.OPSEC && window.OPSEC.spell;
    const cache = this.spellCache || (this.spellCache = new Map());
    this.pending = new Set();
    const spell = sp && typeof sp.check === "function" ? {
      check: (words) => words.filter((w) => { if (!cache.has(w)) { this.pending.add(w); return false; } return !!cache.get(w); }),
      suggest: (w) => cache.get(w) || []
    } : null;
    return { spelling: s.spelling, dictionary: s.dictionary, contractions: s.contractions, fixI: s.fixI, repeats: s.repeats, spacing: s.spacing, grammar: s.grammar,
      capFirst: s.capFirst, custom: parseMap(s.custom, "||"), ignore: new Set([...this.ignore, ...this.personal()]), spell };
  }
  update(ed) {
    if (this.applying) return;
    if (!this.s.enabled || !ed.isConnected) return this.hide();
    const { t, rich, map } = this.readEditor(ed);
    const text = t.replace(/\n$/, "");
    if (rich || !text.trim()) return this.hide();
    if (this.s.dictionary && ed.getAttribute("spellcheck") !== "false") ed.setAttribute("spellcheck", "false");
    const o = this.opts();
    let fixes = analyze(text, o);
    if (this.pending.size) this.lookUp([...this.pending], ed, text);
    const hc = this.harperCache || (this.harperCache = new Map());
    if (this.s.harper && this.harperOk !== false && englishOK(text)) {
      if (hc.has(text)) fixes = mergeHarper(text, fixes, hc.get(text), Object.assign({}, o, { dictionary: this.s.dictionary }));
      else this.askHarper(ed, text);
    }
    this.fixes = fixes;
    this.text = text;
    this.map = map;
    this.cur = ed;
    if (!this.fixes.length) return this.hide();
    this.mark();
    this.show(ed);
  }
  async askHarper(ed, text) {
    const sp = window.OPSEC && window.OPSEC.spell;
    if (!sp || typeof sp.lint !== "function" || this.harperAsking === text) return;
    this.harperAsking = text;
    let res = null;
    try { res = await sp.lint(text); } catch {}
    if (this.harperAsking === text) this.harperAsking = null;
    if (!res || !res.ok) { if (res && res.reason) this.harperOk = false; return; }
    this.harperOk = true;
    const hc = this.harperCache;
    hc.set(text, res.lints || []);
    if (hc.size > 60) hc.delete(hc.keys().next().value);
    if (this.cur === ed && this.text === text) this.update(ed);
  }
  async lookUp(words, ed, text) {
    const cache = this.spellCache;
    for (const w of words) cache.set(w, null);
    let res = {};
    try { res = (await window.OPSEC.spell.check(words)) || {}; } catch { return; }
    for (const w of words) cache.set(w, Array.isArray(res[w]) ? res[w] : null);
    if (cache.size > 5000) for (const k of [...cache.keys()].slice(0, 1000)) cache.delete(k);
    if (this.cur === ed && this.text === text && words.some((w) => Array.isArray(res[w]))) this.update(ed);
  }
  mark() {
    this.unmark();
    const groups = { spelling: [], grammar: [], style: [] };
    for (const f of this.fixes) { const r = this.rangeFor(f); f.range = r; if (r) groups[f.group].push(r); }
    if (!this.s.underline || typeof Highlight !== "function" || !window.CSS || !window.CSS.highlights) return;
    if (groups.spelling.length) window.CSS.highlights.set("opx-wa-spell", new Highlight(...groups.spelling));
    if (groups.grammar.length) window.CSS.highlights.set("opx-wa-gram", new Highlight(...groups.grammar));
    if (groups.style.length) window.CSS.highlights.set("opx-wa-style", new Highlight(...groups.style));
  }
  unmark() { try { for (const k of ["opx-wa-spell", "opx-wa-gram", "opx-wa-style"]) window.CSS.highlights.delete(k); } catch {} }
  show(ed) {
    const bar = this.bar;
    bar.textContent = "";
    const worst = this.fixes.some((f) => f.group === "spelling") ? "spelling" : this.fixes.some((f) => f.group === "grammar") ? "grammar" : "style";
    const count = document.createElement("button");
    count.className = "opx-count";
    count.title = "Show the first suggestion";
    const dot = document.createElement("span");
    dot.className = "opx-dot";
    dot.style.background = COLORS[worst];
    count.append(dot, this.fixes.length + (this.fixes.length === 1 ? " suggestion" : " suggestions"));
    count.addEventListener("click", () => { const f = this.fixes[0]; if (f) this.openCard(f, f.range ? f.range.getBoundingClientRect() : bar.getBoundingClientRect()); });
    bar.append(count);
    if (this.fixes.some((f) => f.auto)) {
      const all = document.createElement("button");
      all.className = "opx-all";
      all.title = "Apply every confident suggestion (" + keyLabel("fixKey", "Ctrl+Alt+Enter") + ")";
      all.textContent = "Fix all";
      all.addEventListener("click", () => this.applyAll());
      bar.append(all);
    }
    bar.classList.add("on");
    this.place(ed);
  }
  place(ed) {
    const r = ed.getBoundingClientRect();
    this.bar.style.left = "auto";
    this.bar.style.right = Math.max(8, innerWidth - r.right) + "px";
    this.bar.style.bottom = Math.max(8, innerHeight - r.top + 8) + "px";
  }
  hide() { this.bar?.classList.remove("on"); this.closeCard(); this.unmark(); }

  fixAt(x, y) {
    for (const f of this.fixes || []) {
      if (!f.range) continue;
      for (const r of f.range.getClientRects()) if (x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 3 && y <= r.bottom + 4) return [f, r];
    }
    return null;
  }
  openCard(f, rect) {
    const card = this.card;
    clearTimeout(this.cardT);
    this.cardFix = f;
    card.textContent = "";
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const head = el("div", "opx-head");
    const dot = el("span", "opx-dot"); dot.style.background = COLORS[f.group];
    head.append(dot, f.title || TITLES[f.kind] || "Suggestion");
    const what = el("div", "opx-what");
    const from = el("s", null, f.from.replace(/ /g, "·"));
    if (f.message && f.kind === "harper") what.append(f.message);
    else what.append(f.kind === "dictionary" ? "Not in the dictionary: " : f.kind === "double space" ? "Extra space: " : "Instead of ", from);
    card.append(head, what);
    const sugs = f.sugs && f.sugs.length ? f.sugs : (f.to !== f.from ? [f.to] : []);
    if (sugs.length) {
      const box = el("div", "opx-sugs");
      sugs.forEach((sug, k) => {
        const b = el("button", "opx-sug" + (k ? " alt" : ""), sug === "" ? "(remove)" : sug === " " ? "(one space)" : sug);
        b.addEventListener("click", () => { this.closeCard(); this.applyOne(Object.assign({}, f, { to: sug })); });
        box.append(b);
      });
      card.append(box);
    } else card.append(el("div", "opx-none", "No suggestions found."));
    const acts = el("div", "opx-acts");
    const ign = el("button", "opx-act", "Ignore");
    ign.addEventListener("click", () => { this.ignore.add(f.from.toLowerCase()); this.closeCard(); this.update(this.cur); });
    acts.append(ign);
    if (f.group === "spelling" && /^[\w'-]+$/.test(f.from)) {
      const dict = el("button", "opx-act", "Add to dictionary");
      dict.addEventListener("click", () => {
        this.s.personal = (String(this.s.personal || "") + " " + f.from.toLowerCase()).trim().slice(0, 8000);
        this.save(); this.closeCard(); this.update(this.cur); this.toast(`Added "${f.from}" to your dictionary`);
      });
      acts.append(dict);
    }
    card.append(acts);
    card.classList.add("on");
    const h = card.offsetHeight || 150, w = 300;
    const left = Math.min(Math.max(8, rect.left - 10), innerWidth - w - 8);
    const top = rect.top - h - 8 > 8 ? rect.top - h - 8 : Math.min(rect.bottom + 8, innerHeight - h - 8);
    card.style.left = left + "px";
    card.style.top = top + "px";
  }
  closeCard() { clearTimeout(this.cardT); this.cardFix = null; this.card?.classList.remove("on"); }
  closeSoon() { clearTimeout(this.cardT); this.cardT = setTimeout(() => this.closeCard(), 350); }

  async applyOne(f) {
    const ed = this.cur;
    if (!ed || !ed.isConnected || this.applying) return;
    this.applying = true;
    this.unmark();
    try { await this.replaceFix(ed, f, f.to); } finally { this.applying = false; }
    setTimeout(() => this.update(ed), 80);
  }
  async applyAll() {
    const ed = this.cur;
    if (!ed || !ed.isConnected || !this.fixes.length || this.applying) return;
    const sure = this.fixes.filter((f) => f.auto);
    if (!sure.length) return;
    this.applying = true;
    this.unmark();
    try { await this.writeEditor(ed, applyFixes(this.text, sure)); } finally { this.applying = false; }
    setTimeout(() => this.update(ed), 80);
  }

  expandSnippet(ed) {
    const { t, rich } = this.readEditor(ed);
    if (rich) return false;
    const text = t.replace(/\n$/, "");
    const m = /(^|\s);([\w-]{1,24})[ \u00a0]$/.exec(text);
    if (!m) return false;
    const snip = parseMap(this.s.snippets, "||").get(m[2].toLowerCase());
    if (!snip) return false;
    this.writeEditor(ed, text.slice(0, m.index + m[1].length) + snip + " ");
    return true;
  }

  getSettingsPanel() {
    return BdApi.UI.buildSettingsPanel({
      settings: [
        {
          type: "category", id: "fix", name: "Corrections", collapsible: true, shown: true,
          settings: [
            { type: "switch", id: "enabled", name: "Check my writing while I type", note: "Mistakes get underlined (red: spelling, blue: grammar, yellow: spacing). Hover or click one for suggestions, or use \"Fix all\" (" + keyLabel("fixKey", "Ctrl+Alt+Enter") + "). Works offline, nothing is sent anywhere.", value: this.s.enabled },
            { type: "switch", id: "underline", name: "Underline mistakes in the message box", value: this.s.underline },
            { type: "switch", id: "harper", name: "Advanced grammar (Harper)", note: "Hundreds of grammar, word-choice and punctuation rules from Harper, an open-source offline grammar checker. Needs the harper.js package (npm install harper.js in the OpsexCord folder). Without it, the built-in checks below are used.", value: this.s.harper },
            { type: "switch", id: "dictionary", name: "Full dictionary spell check (English)", note: "Uses the app's built-in spellchecker (on Windows, Windows' own dictionary). Chat slang like lol, ngl, fr is never flagged. Only obvious fixes are included in Fix all.", value: this.s.dictionary },
            { type: "switch", id: "spelling", name: "Common misspellings", note: "teh \u2192 the, recieve \u2192 receive, definately \u2192 definitely ...", value: this.s.spelling },
            { type: "switch", id: "contractions", name: "Missing apostrophes (English)", note: "dont \u2192 don't, im \u2192 I'm, thats \u2192 that's", value: this.s.contractions },
            { type: "switch", id: "fixI", name: "Lowercase \"i\" \u2192 \"I\" (English)", value: this.s.fixI },
            { type: "switch", id: "grammar", name: "Grammar (English)", note: "should of \u2192 should have, your right \u2192 you're right, its been \u2192 it's been, better then \u2192 better than, to much \u2192 too much, a apple \u2192 an apple ...", value: this.s.grammar },
            { type: "switch", id: "repeats", name: "Repeated words", note: "the the \u2192 the", value: this.s.repeats },
            { type: "switch", id: "spacing", name: "Spacing", note: "Double spaces, and a space before , . ! ?", value: this.s.spacing },
            { type: "switch", id: "capFirst", name: "Capitalize sentences", note: "Off by default, since lowercase is normal in chat.", value: this.s.capFirst },
            { type: "text", id: "custom", name: "My own corrections", note: "Format: wrong=right, separated by ||  (example: gonna=going to || ty=thank you)", value: this.s.custom },
            { type: "text", id: "personal", name: "My dictionary", note: "Words that are never marked as misspelled (names, slang). \"Add to dictionary\" on a suggestion puts words here. Separate with spaces.", value: this.s.personal },
            { type: "button", id: "clearIgnore", name: "Forget the words I ignored", label: "Clear", onClick: () => { this.ignore.clear(); this.toast("Ignored words cleared"); } }
          ]
        },
        {
          type: "category", id: "snip", name: "Snippets", collapsible: true, shown: false,
          settings: [
            { type: "switch", id: "snippetsOn", name: "Expand snippets", note: "Type ;name and press space to swap it for the full text.", value: this.s.snippetsOn },
            { type: "text", id: "snippets", name: "My snippets", note: "Format: name=text, separated by ||", value: this.s.snippets }
          ]
        }
      ],
      onChange: (cat, id, value) => {
        if (!(id in DEFAULTS)) return;
        if (id === "custom" || id === "snippets") value = String(value).slice(0, 4000);
        if (id === "personal") value = String(value).slice(0, 8000);
        this.s[id] = value;
        this.save();
        if ((id === "enabled" && !value) || id === "underline") this.hide();
        if (id === "harper") { this.harperOk = undefined; this.harperCache = new Map(); }
      }
    });
  }
};
module.exports.displayName = "Writing Assistant";
module.exports.__t = { analyze, applyFixes, englishOK, parseMap, TYPOS, editDistance, mergeHarper };