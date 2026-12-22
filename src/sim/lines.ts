import type { ChapterId, Tag } from '../data/types.ts';
import { tx, type Txt } from '../i18n.ts';

/** Dymki wspólne i te, które padają tylko w jednym rozdziale. */
export interface Dymki { wspolne: Txt[]; lokalne: Record<ChapterId, Txt[]> }
const zbior = (wspolne: Txt[], lokalne: Record<ChapterId, Txt[]>): Dymki => ({ wspolne, lokalne });

// Każdy dymek pasuje do każdej osoby, więc bez rodzaju („zapłaciłem”) i bez nazw miejsc. Do ok. 44 znaków.

/** Co ludzie mówią, kiedy jeszcze szukają wytłumaczenia. */
export const EXCUSE: Record<Tag, Dymki> = {
  woda: zbior([tx('To tylko rury.', 'It’s just the pipes.'), tx('Uszczelka. Na pewno uszczelka.', 'It’s the washer. Definitely the washer.'), tx('Ktoś nie dokręcił kranu.', 'Someone left the tap running.')], {
    wies: [tx('U babci na wsi też tak kapało.', 'My gran’s cottage dripped like this too.'), tx('Grunt tu podmokły i tyle.', 'It’s boggy ground, that’s all.')],
    plyta: [tx('Hydraulik był umówiony na marzec.', 'The plumber did say March.'), tx('Ktoś z góry znowu się kąpie.', 'Someone upstairs is in the bath again.')],
    ziemia: [tx('W ogłoszeniu pisali: blisko wody.', 'The listing did say “close to water”.'), tx('To rosa. Ściany mają rosę.', 'It’s dew. Indoor dew.')],
  }),
  ciemnosc: zbior([tx('Oszczędzają na prądzie.', 'They’re cutting back on electricity.'), tx('Żarówka. Zwykła żarówka.', 'It’s the bulb. Just the bulb.'), tx('Pewnie chmura. W środku. No tak.', 'Must be a cloud. Indoors. Right.')], {
    wies: [tx('Wiatr znowu położył słup.', 'The wind’s had the power line down again.'), tx('Przynajmniej nie widać kurzu.', 'At least you can’t see the dust.')],
    plyta: [tx('Planowa przerwa. Nikt jej nie planował.', 'A scheduled outage. Nobody scheduled it.'), tx('Kartka o wyłączeniu pewnie wisiała.', 'There was probably a notice about it.')],
    ziemia: [tx('To na czujnik. Trzeba pomachać.', 'It’s a motion sensor. Wave your arms.'), tx('Światło pewnie jest dodatkowo płatne.', 'I expect lighting costs extra.')],
  }),
  halas: zbior([tx('Sąsiedzi. Zawsze sąsiedzi.', 'Neighbours. It’s always the neighbours.'), tx('Stary dom pracuje.', 'Old houses creak.'), tx('To wiatr. Wiatr tak umie.', 'It’s the wind. The wind can do that.')], {
    wies: [tx('Ktoś wraca z wesela.', 'Someone’s walking home from a wedding.'), tx('To drewno. Drewno gada po nocy.', 'It’s the timber. Timber talks at night.')],
    plyta: [tx('Remont. O tej porze. No tak.', 'Someone’s renovating. At this hour. Sure.'), tx('Ktoś przesuwa szafę. Od godziny.', 'Someone’s moving a wardrobe. Still.')],
    ziemia: [tx('Ściany z kartonu, wszystko słychać.', 'Cardboard walls. You hear everything.'), tx('To lodówka. Ma taki tryb.', 'It’s the fridge. It has a setting for that.')],
  }),
  dotyk: zbior([tx('To musiał być kot.', 'Must have been the cat.'), tx('Skurcz. Za mało magnezu.', 'Just cramp. I need more magnesium.'), tx('To chyba tylko próg.', 'I just caught my foot on the step.')], {
    wies: [tx('Rzep. Przyczepił się i trzyma.', 'It’s a burr. Clingy little thing.'), tx('Gwóźdź. Wszędzie tu gwoździe.', 'A nail. This place is all nails.')],
    plyta: [tx('Dywan się podwinął.', 'The rug’s rucked up again.'), tx('Prąd kopnął. Normalna rzecz.', 'Static shock. Perfectly normal.')],
    ziemia: [tx('Masaż w cenie. No proszę.', 'Massage included. How nice.'), tx('Fizjoterapeuta mówił, że tak będzie.', 'My physio said this would happen.')],
  }),
  lustra: zbior([tx('Słabo dziś wyglądam.', 'I look rough today.'), tx('Złe światło.', 'Bad lighting.'), tx('Brudne lustro, i tyle.', 'Dirty mirror, that’s all.')], {
    wies: [tx('W rodzinie wszyscy mamy takie oczy.', 'Everyone in my family has those eyes.'), tx('Stare szkło. Krzywi ludzi.', 'Old glass. It bends people.')],
    plyta: [tx('Na zdjęciu w dowodzie jest gorzej.', 'My ID photo’s worse.'), tx('To zmęczenie. Przejdzie na emeryturze.', 'I’m just tired. It’ll pass when I retire.')],
    ziemia: [tx('Lustro z promocji, odbicie też.', 'Bargain mirror, bargain reflection.'), tx('To jakiś filtr. W lustrze. Aha.', 'It’s some kind of filter. In a mirror. OK.')],
  }),
  ciasnota: zbior([tx('Trzeba by tu wywietrzyć.', 'This room needs airing.'), tx('Duszno. To ta pogoda.', 'Stuffy, isn’t it? It’s the weather.'), tx('Gdzie są moje klucze?', 'Where are my keys?')], {
    wies: [tx('Lepszy zaduch niż przeciąg.', 'Better stuffy than draughty.'), tx('Dawniej tu spało dziesięć osób.', 'Ten people used to sleep in here.')],
    plyta: [tx('W windzie bywało gorzej.', 'I’ve been in worse lifts.'), tx('Te meble zawsze tak stały. Chyba.', 'The furniture was always like that. I think.')],
    ziemia: [tx('Na planie było więcej metrów.', 'It looked bigger on the floor plan.'), tx('Przytulnie. Tak się teraz mówi.', '“Cosy”. That’s the word they use.')],
  }),
  burza: zbior([tx('Ktoś zostawił okno.', 'Someone left a window open.'), tx('Zapowiadali przelotne.', 'They did say scattered showers.'), tx('Przeciąg, a nie żadne duchy.', 'It’s a draught, not a ghost.')], {
    wies: [tx('Kolano od rana mówiło, że lunie.', 'My knee’s been saying rain all day.'), tx('Przymrozek. W maju też bywa.', 'Bit of ground frost. You get it in May too.')],
    plyta: [tx('Okna nowe, przeciąg stary.', 'New windows, same old draught.'), tx('Grzać zaczną w październiku.', 'The heating comes on in October.')],
    ziemia: [tx('Klimatyzacja. Nikt nie ma pilota.', 'It’s the air con. Nobody has the remote.'), tx('W aplikacji jest słońce.', 'My app says sunny.')],
  }),
  zwierzeta: zbior([tx('Mysz. Duża mysz.', 'A mouse. A big mouse.'), tx('Gołębie. Wszędzie te gołębie.', 'Pigeons. It’s always pigeons.'), tx('Kuna na strychu.', 'There’s a marten in the attic.')], {
    wies: [tx('To kury. Kury też mają złe noce.', 'It’s the hens. Hens have bad nights too.'), tx('Jeż. One potrafią hałasować.', 'A hedgehog. They’re louder than you’d think.')],
    plyta: [tx('Sąsiadka dokarmia. No i są.', 'Her next door feeds them. So here they are.'), tx('Pies sąsiada znowu tęskni.', 'Next door’s dog is lonely again.')],
    ziemia: [tx('Dzik. Przyszedł do śmietnika.', 'Wild boar. They come for the bins.'), tx('W regulaminie jest zakaz zwierząt.', 'But there’s a no-pets policy.')],
  }),
};

/** Co mówią, kiedy wytłumaczenia się kończą. */
export const UNEASY: Record<Tag, Dymki> = {
  woda: zbior([tx('Skąd tu tyle wody?', 'Where’s all this water coming from?'), tx('Te ślady… są bose.', 'Those footprints… they’re barefoot.'), tx('Kran jest zakręcony!', 'The tap is off!'), tx('Te ślady kończą się przy mnie.', 'The footprints stop right next to me.')], {
    wies: [tx('Ta woda pachnie stawem.', 'This water smells of pond.')],
    plyta: [tx('Tu od lat nie ma podłączonej wody.', 'The water’s been cut off here for years.')],
    ziemia: [tx('Ta woda płynie pod górę.', 'The water’s running uphill.')],
  }),
  ciemnosc: zbior([tx('Kto zgasił światło?!', 'Who turned off the lights?!'), tx('Tam w kącie coś stoi.', 'There’s something standing in the corner.'), tx('Nie zostawiajcie mnie tu po ciemku.', 'Don’t leave me here in the dark.'), tx('Ta ciemność podeszła bliżej.', 'The dark just moved closer.')], {
    wies: [tx('Babcia kazała wracać przed zmrokiem.', 'Gran always said be home by dark.')],
    plyta: [tx('Wyłącznik jest ciepły. Ktoś go trzyma.', 'The switch is warm. Someone’s holding it.')],
    ziemia: [tx('Latarka świeci, a nic nie widać.', 'My torch is on and I still can’t see.')],
  }),
  halas: zbior([tx('Słyszeliście to?', 'Did you hear that?'), tx('To było w środku ściany.', 'That came from inside the wall.'), tx('Tu nikt nie mieszka za ścianą.', 'But nobody lives next door.'), tx('To mówi moim głosem.', 'It’s using my voice.')], {
    wies: [tx('Psy przestały szczekać. Wszystkie.', 'The dogs have stopped barking. All of them.')],
    plyta: [tx('Stuka i czeka, aż odpukam.', 'It knocks, then waits for me to knock back.')],
    ziemia: [tx('To nagranie, prawda? Powiedzcie, że tak.', 'That’s a recording, right? Tell me it is.')],
  }),
  dotyk: zbior([tx('Coś mnie złapało!', 'Something grabbed me!'), tx('To miało palce.', 'It had fingers.'), tx('Kto to był?!', 'Who was that?!'), tx('Zimne. I nie puszcza.', 'It’s cold. And it won’t let go.')], {
    wies: [tx('Coś trzyma mnie za but.', 'Something’s got hold of my shoe.')],
    plyta: [tx('Ręce na widoku! Wszyscy!', 'Hands where I can see them! Everyone!')],
    ziemia: [tx('Tu nie ma nikogo. A ręka jest.', 'There’s nobody here. There’s a hand, though.')],
  }),
  lustra: zbior([tx('To nie było moje odbicie.', 'That wasn’t my reflection.'), tx('Ono mrugnęło. Ja nie.', 'It blinked. I didn’t.'), tx('Zasłońcie to lustro.', 'Cover that mirror.'), tx('W szybie ktoś stoi za mną.', 'There’s someone behind me in the glass.')], {
    wies: [tx('Po to się zasłania lustra na noc.', 'So that’s why you cover mirrors at night.')],
    plyta: [tx('Moje odbicie się spóźnia.', 'My reflection is running late.')],
    ziemia: [tx('Na moim zdjęciu jest ktoś jeszcze.', 'There’s someone else in my selfie.')],
  }),
  ciasnota: zbior([tx('Nie mogę oddychać.', 'I can’t breathe.'), tx('Te ściany są bliżej.', 'The walls are closer.'), tx('Otwórzcie drzwi!', 'Open the door!'), tx('Przed chwilą były tu drzwi.', 'There was a door here a minute ago.')], {
    wies: [tx('Coś siedzi mi na piersi.', 'Something’s sitting on my chest.')],
    plyta: [tx('To stało pod drugą ścianą!', 'That was against the other wall!')],
    ziemia: [tx('Ten pokój miał więcej metrów.', 'This room used to be bigger.')],
  }),
  burza: zbior([tx('Pada. W pokoju.', 'It’s raining. Indoors.'), tx('Ten piorun był w środku!', 'That lightning was inside!'), tx('To nie jest normalna pogoda.', 'This isn’t normal weather.'), tx('Okna zamknięte, a wieje!', 'The windows are shut and it’s still blowing!')], {
    wies: [tx('Gromnicę! Kto ma gromnicę?', 'A blessed candle! Who’s got one?')],
    plyta: [tx('Szron na ścianie. Od środka.', 'Frost. On the inside of the wall.')],
    ziemia: [tx('Ubezpieczenie tego nie obejmuje.', 'My insurance doesn’t cover this.')],
  }),
  zwierzeta: zbior([tx('To nie była mysz.', 'That was no mouse.'), tx('Ma pióra. I zęby.', 'It has feathers. And teeth.'), tx('Coś siedzi na oknie.', 'There’s something on the windowsill.'), tx('Syczy. Meble nie syczą.', 'It hissed. Furniture doesn’t hiss.')], {
    wies: [tx('Kury tak nie patrzą.', 'Hens don’t look at you like that.')],
    plyta: [tx('Za dużo nóg jak na gołębia.', 'That’s too many legs for a pigeon.')],
    ziemia: [tx('Słyszę kopyta. Na tym piętrze.', 'I can hear hooves. On this floor.')],
  }),
};

export const PANIC = zbior([tx('Ja stąd idę!', 'I’m out of here!'), tx('Mamo!', 'Mum!'), tx('Bierzcie wszystko, tylko nie mnie!', 'Take everything, just not me!'), tx('Uciekajcie!', 'Run!'), tx('Nigdy więcej!', 'Never again!'), tx('Zostawiam kaucję!', 'Keep the deposit!'), tx('Gdzie tu jest wyjście?!', 'Where’s the way out?!'), tx('Ja tu tylko na chwilę!', 'I was only popping in!'), tx('Aaaaa!', 'Aaaargh!')], {
  wies: [tx('Do domu! Pieszo! Boso!', 'Home! On foot! Barefoot!'), tx('Krowy same się wydoją!', 'The cows can milk themselves!'), tx('Wszyscy święci, i to biegiem!', 'All the saints, and make it quick!')],
  plyta: [tx('Oddaję miejsce w kolejce!', 'You can have my place in the queue!'), tx('Wypiszcie mnie z listy!', 'Take my name off the list!'), tx('Nie czekam na windę!', 'Forget the lift!'), tx('Proszę to uznać za wypowiedzenie!', 'Consider this my notice!')],
  ziemia: [tx('Jeszcze dwadzieścia osiem lat rat!', 'Twenty-eight more years of payments!'), tx('Sprzedaję! Za pół ceny!', 'I’m selling! Half price!'), tx('Żądam zwrotu pieniędzy!', 'I want a refund!'), tx('Jedna gwiazdka! Jedna!', 'One star! One!')],
});
export const INVESTIGATE = zbior([tx('Sprawdzę, co to.', 'I’ll go and check.'), tx('Halo? Jest tam kto?', 'Hello? Anyone there?'), tx('Pójdę zobaczyć.', 'I’ll have a look.'), tx('Zaraz wracam.', 'Back in a minute.')], {
  wies: [tx('Kto tam łazi po nocy?', 'Who’s creeping about at this hour?')],
  plyta: [tx('Kto tam? Administracja?', 'Who’s there? Maintenance?')],
  ziemia: [tx('Jak to kurier, to do mnie.', 'If that’s a delivery, it’s mine.')],
});
export const SEARCH = zbior([tx('Gdzie mój telefon?', 'Where’s my phone?'), tx('Przed chwilą tu leżało.', 'It was right here a second ago.'), tx('Kto ruszał moje klucze?', 'Who’s been at my keys?')], {
  wies: [tx('Święty Antoni, gdzie są klucze?', 'Saint Anthony, where are my keys?')],
  plyta: [tx('Dowód jest, a gdzie portfel?', 'Got my ID. So where’s my wallet?')],
  ziemia: [tx('Niech ktoś zadzwoni na mój telefon.', 'Can somebody ring my phone?')],
});
export const COMFORT = zbior([tx('Spokojnie, nic się nie dzieje.', 'It’s all right, nothing’s happening.'), tx('Napijmy się herbaty.', 'Let’s have a cup of tea.'), tx('Jesteśmy tu razem.', 'We’re in this together.')], {
  wies: [tx('Siadaj, zjesz coś ciepłego.', 'Sit down and eat something warm.')],
  plyta: [tx('Gorsze rzeczy się przeżyło.', 'We’ve lived through worse.')],
  ziemia: [tx('Oddychaj. Do świtu niedaleko.', 'Just breathe. It’ll be light soon.')],
});
export const LIGHT = zbior([tx('No, od razu lepiej.', 'There, that’s better.'), tx('Naprawione.', 'Fixed it.'), tx('Zapalę światło.', 'Let’s have some light.')], {
  wies: [tx('Jasno. I nikogo w kącie. Uff.', 'Light’s on. Nobody in the corner. Phew.')],
  plyta: [tx('Trzeba było walnąć w skrzynkę.', 'It just needed a good thump.')],
  ziemia: [tx('Działa. Proszę nie pytać jak.', 'It works. Please don’t ask how.')],
});
export const RITUAL = zbior([tx('Wynocha!', 'Get out!'), tx('Znam twoje imię!', 'I know your name!'), tx('Sól, kadzidło, jazda stąd!', 'Salt, incense, off you go!')], {
  wies: [tx('Na suche lasy, na puste pola!', 'Off to dry woods and empty fields!')],
  plyta: [tx('Nie ma cię na liście lokatorów!', 'You’re not on the list of tenants!')],
  ziemia: [tx('Bez umowy się nie straszy!', 'No lease, no haunting!')],
});
export const LOCKED = zbior([tx('Zamknięte!', 'It’s locked!'), tx('Klamka nie działa!', 'The handle won’t budge!'), tx('Wypuśćcie nas!', 'Let us out!')], {
  wies: [tx('Drzwi spuchły od wilgoci!', 'The damp’s swollen the door shut!')],
  plyta: [tx('Nieczynne? Jak to nieczynne?!', 'Closed? What do you mean, closed?!')],
  ziemia: [tx('Kto zna kod? Jaki jest kod?!', 'What’s the code? Who knows the code?!')],
});
export const CALLED = zbior([tx('Ktoś mnie wołał?', 'Did someone call me?'), tx('Idę, idę!', 'Coming, coming!'), tx('Mama?', 'Mum?')], {
  wies: [tx('Już, już, tylko buty założę.', 'Hang on, just getting my shoes on.')],
  plyta: [tx('To mój numerek?', 'Is that my number?')],
  ziemia: [tx('Tak, to ja. A w jakiej sprawie?', 'Speaking. What’s this about?')],
});
