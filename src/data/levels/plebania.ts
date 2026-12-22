import { tx } from '../../i18n.ts';
import type { LevelDef } from '../types.ts';

export const plebania: LevelDef = {
  id: 'plebania',
  name: tx('Plebania w Świętej Woli', 'Święta Wola Parish House'),
  place: tx('Obok kościoła, brama na pilota', 'Next to the church, remote-controlled gate'),
  brief: [
    tx('Ekonom z kurii sprawdza, skąd parafia ma nowe auto. Na strychu figury z szopki co noc stoją inaczej i to nie nasza robota.', 'The diocese has sent its bursar to find out how the parish can afford a new car. In the attic, the nativity figures move every night, and it isn’t us.'),
    tx('Uważaj na wikarego. Idzie tam, gdzie demon hałasuje, i go wyprasza. Przenoś demony albo wystrasz go w trakcie obrzędu.', 'Watch out for the curate. He follows the noise and shows demons the door. Keep them moving, or give him a fright halfway through the ritual.'),
  ],
  outro: tx('Raport dla kurii: duchy są, auto jest, faktury brak.', 'Report to the diocese: ghosts, yes. Car, yes. Receipt, no.'),
  ground: 1, floors: 4, roof: 'wlasny', facade: '#c9b98f',
  rooms: [
    { id: 'winiarnia', name: tx('Piwnica na wino mszalne', 'Altar wine cellar'), floor: 0, x: 120, w: 340, wall: 'mur', pattern: 'cegla', props: [{ kind: 'beczka', x: 45 }, { kind: 'beczka', x: 105 }, { kind: 'regal', x: 270 }], unlit: true },
    { id: 'kotlownia', name: tx('Kotłownia', 'Boiler room'), floor: 0, x: 460, w: 300, wall: 'glina', pattern: 'cegla', props: [{ kind: 'worki', x: 55 }, { kind: 'pralka', x: 135 }, { kind: 'trumna', x: 228, label: tx('Trumna na zapas', 'Spare coffin') }] },
    { id: 'kancelaria', name: tx('Kancelaria', 'Parish office'), floor: 1, x: 0, w: 300, wall: 'orzech', pattern: 'boazeria', props: [{ kind: 'biurko', x: 62 }, { kind: 'kartoteka', x: 178 }, { kind: 'okno', x: 262 }] },
    { id: 'jadalnia', name: tx('Jadalnia', 'Dining room'), floor: 1, x: 300, w: 400, wall: 'buraczek', pattern: 'gwiazda', props: [{ kind: 'kredens', x: 58 }, { kind: 'stol', x: 178 }, { kind: 'piec', x: 280 }, { kind: 'telewizor', x: 356 }] },
    { id: 'kuchnia', name: tx('Kuchnia gosposi', 'Housekeeper\'s kitchen'), floor: 1, x: 700, w: 260, wall: 'mieta', pattern: 'kafle', props: [{ kind: 'kuchenka', x: 40 }, { kind: 'zlew', x: 120 }, { kind: 'lodowka', x: 215 }] },
    { id: 'sypialnia', name: tx('Sypialnia proboszcza', 'Parish priest\'s bedroom'), floor: 2, x: 0, w: 330, wall: 'chaber', pattern: 'listek', props: [{ kind: 'lozko', x: 72 }, { kind: 'oltarzyk', x: 190 }, { kind: 'okno', x: 285 }] },
    { id: 'wikary', name: tx('Pokój wikarego', 'Curate\'s room'), floor: 2, x: 330, w: 300, wall: 'szafran', pattern: 'pasiak', props: [{ kind: 'komputer', x: 52 }, { kind: 'kanapa', x: 165 }, { kind: 'lustro', x: 265 }] },
    { id: 'kaplica', name: tx('Kaplica domowa', 'House chapel'), floor: 2, x: 630, w: 330, wall: 'mleko', pattern: 'gwiazda', props: [{ kind: 'swiece', x: 35 }, { kind: 'konfesjonal', x: 125 }, { kind: 'fisharmonia', x: 255 }] },
    { id: 'strych', name: tx('Strych z szopką', 'Attic with the nativity set'), floor: 3, x: 240, w: 480, wall: 'glina', pattern: 'deski', props: [{ kind: 'dzwon', x: 55 }, { kind: 'manekin', x: 135, label: tx('Figura z szopki', 'Nativity figure') }, { kind: 'manekin', x: 185, label: tx('Trzeci król', 'Third Wise Man') }, { kind: 'skrzynia', x: 330 }, { kind: 'portret', x: 420 }] },
  ],
  stairs: [
    { from: 'winiarnia', to: 'kancelaria', x0: 214, x1: 134 },
    { from: 'kotlownia', to: 'kuchnia', x0: 640, x1: 750 },
    { from: 'jadalnia', to: 'wikary', x0: 420, x1: 520 },
    { from: 'kuchnia', to: 'kaplica', x0: 900, x1: 800 },
    { from: 'wikary', to: 'strych', x0: 480, x1: 380 },
    { from: 'kaplica', to: 'strych', x0: 700, x1: 600 },
  ],
  exits: ['L'],
  people: [
    { id: 'proboszcz', name: tx('Proboszcz Zdzisław', 'Father Zdzisław'), bio: tx('Uznaje jednego Ducha. I nie jest to żaden z was.', 'Believes in exactly one Ghost, and it isn’t any of you.'), nerve: 0.2, traits: ['sceptyk'], phobias: ['ciasnota'], start: 'jadalnia', haunts: ['jadalnia', 'kancelaria', 'sypialnia', 'winiarnia'], look: { skin: '#ecb594', hair: '#b9bcc9', hairStyle: 'krotkie', top: '#1d1c22', bottom: '#1d1c22', build: 'gruby' } },
    { id: 'wikary', name: tx('Wikary Tomasz', 'Tomasz the Curate'), bio: tx('Skończył internetowy kurs egzorcysty. Praktyki ma dzisiaj, na was.', 'Took an online course in exorcism. You are his work placement.'), nerve: 0.25, traits: ['egzorcysta'], phobias: ['dotyk'], start: 'wikary', haunts: ['wikary', 'kaplica', 'strych', 'jadalnia'], look: { skin: '#f3cfae', hair: '#6b4a2e', hairStyle: 'krotkie', top: '#22212a', bottom: '#22212a', build: 'chudy', extra: 'okulary' } },
    { id: 'gosposia', name: tx('Gosposia Genowefa', 'Genowefa the Housekeeper'), bio: tx('Wie, co proboszcz je w piątki. Milczenie ma wliczone w pensję.', 'Knows what Father eats on Fridays. Her silence is reflected in her wages.'), nerve: 0.25, traits: ['twardziel'], phobias: ['zwierzeta'], start: 'kuchnia', haunts: ['kuchnia', 'jadalnia', 'kotlownia', 'strych'], look: { skin: '#eebf97', hair: '#a9a4a0', hairStyle: 'kok', top: '#5f6f66', bottom: '#3f3a44', dress: true, build: 'gruby' } },
    { id: 'organista', name: tx('Organista Rafał', 'Rafał the Organist'), bio: tx('W soboty gra na weselach, w niedziele na mszy. Raz pomylił repertuar.', 'Plays weddings on Saturday and Mass on Sunday. Once mixed up the set lists.'), nerve: 0.1, traits: [], phobias: ['halas'], start: 'kaplica', haunts: ['kaplica', 'strych', 'wikary', 'kuchnia'], look: { skin: '#f0c39b', hair: '#3a2a20', hairStyle: 'krotkie', top: '#6b4a3a', bottom: '#2f3342', extra: 'wasy' } },
    { id: 'koscielny', name: tx('Kościelny Bolesław', 'Bolesław the Sexton'), bio: tx('Drzemie w trumnie na zapas. Mówi, że się przymierza.', 'Naps in the spare coffin. Says he’s trying it on for size.'), nerve: 0.1, traits: ['spioch'], phobias: ['burza'], start: 'kotlownia', haunts: ['kotlownia', 'winiarnia', 'strych'], look: { skin: '#d9a27c', hair: '#d5d7df', hairStyle: 'lysy', top: '#54503f', bottom: '#3a3630', build: 'maly', extra: 'broda' } },
    { id: 'halina', name: tx('Pani Halina', 'Mrs Halina'), bio: tx('Kółko różańcowe. Nie plotkuje, tylko modli się na głos, z nazwiskami i adresami.', 'Rosary circle. Never gossips, just prays out loud, with surnames and house numbers.'), nerve: 0.1, traits: ['ciekawski'], phobias: ['ciemnosc'], start: 'kancelaria', haunts: ['kancelaria', 'kaplica', 'strych', 'jadalnia'], look: { skin: '#f0cdb0', hair: '#8f8a94', hairStyle: 'czapka', top: '#6d4358', bottom: '#4a3b46', dress: true } },
    { id: 'ekonom', name: tx('Ekonom z kurii', 'Father Bursar'), bio: tx('Przyjechał policzyć wiernych. Wyszło mu w złotówkach.', 'Sent by the diocese to count the faithful. The total came out in cash.'), nerve: 0.15, traits: [], phobias: ['burza', 'woda'], start: 'kancelaria', haunts: ['kancelaria', 'winiarnia', 'jadalnia', 'strych'], look: { skin: '#f3cfae', hair: '#4a4038', hairStyle: 'krotkie', top: '#26282f', bottom: '#26282f', extra: 'okulary' } },
  ],
  seal: {
    room: 'strych', x: 255, need: 90,
    hint: tx('Na strychu stoi relikwiarz z zębem świętego. Którego, nie ustalono. Od stu lat wsiąka w niego groza całej parafii. Gdy pęknie, będzie wasza.', 'In the attic stands a reliquary with a saint’s tooth. Which saint was never established. It has soaked up a hundred years of parish dread. Crack it and it’s all yours.'),
    broke: tx('Relikwiarz pękł, ząb zgrzytnął. Groza całej parafii z ostatnich stu lat jest wasza!', 'The reliquary cracked and the tooth gnashed. A hundred years of parish dread is yours!'),
    held: tx('Relikwiarz cały, ząb dalej bez nazwiska', 'Reliquary intact, tooth still unidentified'),
  },
  slots: 4, night: 560, parHour: 5, startDread: 50, grit: 0.62,
};
