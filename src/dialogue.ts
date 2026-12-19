export type Pair = [string, string]
export type Translate = (te: string, en: string) => string
export const characters: Pair[] = [
  ['ప్రేమగా', 'Loving'],
  ['కాస్త గట్టిగా', 'Strict'],
  ['సరదాగా', 'Funny'],
]
export const styles: Pair[] = [
  ['సంప్రదాయం', 'Traditional'],
  ['నిమ్మకాయ, మిరపకాయలు', 'Lemon & chilli'],
  ['ఉప్పు, మిరపకాయలు', 'Salt & chilli'],
  ['హారతి', 'Harathi'],
]
export const phases: Pair[] = [
  ['పలకరింపు', 'Welcome'],
  ['సన్నాహాలు', 'Getting ready'],
  ['దిష్టి', 'Dishti'],
  ['ముగింపు', 'Final touches'],
  ['దీవెనలు', 'Blessing'],
]
export const phase = (i: number) => (i < 1 ? 0 : i < 3 ? 1 : i < 12 ? 2 : i < 14 ? 3 : 4)
export const words: Record<string, Pair> = {
  hello: [
    'రా కన్నా, ఫోటో బాగుంది. నీ దిష్టి తీసేస్తాను.',
    'Come here, dear. Lovely photo! Let me take the evil eye off you.',
  ],
  tray: ['అంతా సిద్ధం చేసుకున్నాను. ఇప్పుడు మొదలుపెడదాం.', 'Everything’s ready. Let’s begin.'],
  traditional: ['ఉప్పు, మిరపకాయలు, నిమ్మకాయ… అన్నీ ఉన్నాయిగా!', 'Salt, chillies, a lemon… we have it all!'],
  lemon: ['నిమ్మకాయ, మిరపకాయలు తెచ్చాను చూడు.', 'Look, I brought a lemon and chillies.'],
  salt: ['ఇదిగో, గుప్పెడు ఉప్పు, ఎర్ర మిరపకాయలు.', 'Here’s a handful of salt and red chillies.'],
  lamp: ['నీ కోసం హారతి పళ్ళెం తెచ్చాను కన్నా.', 'I brought the harathi plate for you, dear.'],
  love1: ['అమ్మో! ఎంత బాగున్నావ్ కన్నా!', 'Oh my! Look how lovely you are!'],
  love2: ['నా బంగారానికి ఎవరి కన్ను పడిందో!', 'Who’s been casting a glance at my precious one?'],
  strict1: ['కదలకుండా కూర్చో. ఒక్క నిమిషం నా మాట విను!', 'Sit still. Listen to me for one minute!'],
  strict2: ['ఆ ఫోను కాసేపు పక్కన పెట్టు కన్నా!', 'Put that phone aside for a moment, dear!'],
  funny1: ['అందంగా ఉన్నావని ఊరంతా చూపించకు!', 'Don’t show the whole town how good you look!'],
  funny2: ['అబ్బో! సినిమా హీరోలూ పనికిరారే నీ ముందు!', 'Oh ho! Even movie stars can’t compete with you!'],
  left: ['ఇటు నుంచి చూసిన వాళ్ళ దిష్టి…', 'From all the eyes on this side…'],
  right: ['అటు నుంచి చూసిన వాళ్ళ దిష్టి…', 'And all the eyes on that side…'],
  one: ['ఒకటి… ఊరి వాళ్ళ దిష్టి పోవాలి!', 'One… away with the glances of the village!'],
  two: ['రెండు… ఇరుగుపొరుగు దిష్టి పోవాలి!', 'Two… away with the neighbours’ glances!'],
  three: ['మూడు… నా దిష్టి కూడా పోవాలి!', 'Three… even my own gaze goes away!'],
  puff1: ['తూ తూ… చెడు దృష్టి పో!', 'Shoo, shoo… away you go!'],
  puff2: ['తూ తూ… కంటి దిష్టి పో!', 'Shoo, shoo… off with the evil eye!'],
  puff3: ['తూ తూ… దిష్టి అంతా పో!', 'Shoo, shoo… away with it all!'],
  light: ['దీపంలా నీ ముఖం ఎప్పుడూ వెలిగిపోవాలి.', 'May your face always shine like this lamp.'],
  smile: ['అదీ! ఇప్పుడొకసారి నవ్వు చూద్దాం.', 'There! Now let me see that smile.'],
  rule: ['వేళకి తినాలి, వేళకి పడుకోవాలి. సరేనా?', 'Eat on time and sleep on time. Deal?'],
  joke: ['ఇక సెల్ఫీలు చాలు, వచ్చి అన్నం తిను!', 'Enough selfies now, come eat!'],
  bye: ['అయిపోయింది కన్నా. దిష్టి అంతా పోయింది. సంతోషంగా ఉండు!', 'All done, dear. The evil eye is gone. Be happy!'],
}
const lastChoice = [-1, -1, -1, -1]
function choose(group: number, from: string[]) {
  const next =
    (lastChoice[group] +
      1 +
      Math.floor(Math.random() * (lastChoice[group] === -1 ? from.length : from.length - 1))) %
    from.length
  lastChoice[group] = next
  return from[next]
}
export function script(personality: number, style: number) {
  return [
    'hello',
    'tray',
    ['traditional', 'lemon', 'salt', 'lamp'][style],
    choose(
      personality,
      [
        ['love1', 'love2'],
        ['strict1', 'strict2'],
        ['funny1', 'funny2'],
      ][personality],
    ),
    'left',
    'right',
    'one',
    'two',
    'three',
    'puff1',
    'puff2',
    'puff3',
    'light',
    ['smile', 'rule', 'joke'][personality],
    'bye',
  ]
}
export function blessing(): Pair {
  const blessings: Record<string, Pair> = {
    a: ['నిండు నూరేళ్లు చల్లగా ఉండు కన్నా!', 'May you live a hundred happy years, dear!'],
    b: ['నీ నవ్వు ఎప్పుడూ ఇలాగే ఉండాలి!', 'May that smile never leave your face!'],
    c: ['నువ్వు అనుకున్నవన్నీ జరగాలి బంగారం!', 'May all your dreams come true, my dear!'],
    d: ['సుఖసంతోషాలతో వర్ధిల్లు కన్నా!', 'May you flourish in joy and good health!'],
  }
  return blessings[choose(3, Object.keys(blessings))]
}
