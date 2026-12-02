/* Texts per service for service.html?dienst=... The page itself holds the conversion texts (no or unknown ?dienst).
   Loaded before site.js and the page script, so SplitText and ScrollTrigger see the final text. In Webflow these become CMS items. */
(() => {
  const DIENSTEN = {
    'online-marketing': {
      title: 'Online marketing', big: ['Online', 'Marketing'],
      hero: ['Vaker van je laten horen, ook als het druk is.', 'Ik help kiezen waar je tijd het meest oplevert en pak de uitvoering op.'],
      intro: 'Je weet dat je meer aan marketing wilt doen, maar je gewone werk gaat voor. Ik help je kiezen waar je begint en zorg dat het ook gebeurt.',
      steps: [
        ['Kiezen', 'Waar zitten je klanten?', 'We beginnen met wat je al doet en wat dat oplevert. Zoeken mensen je op Google, volgen ze je op social media of openen ze je nieuwsbrief? Daarna kiezen we de kanalen die bij je klanten passen. De rest laten we voorlopig liggen.'],
        ['Plannen', 'Een planning die je volhoudt.', 'Ik zet op een rij wat er wanneer uitgaat: je acties, je seizoenen, de nieuwsbrief en de campagnes. Jij ziet vooraf wat eraan komt en geeft akkoord. Zo hoef je niet elke week opnieuw te bedenken wat je gaat plaatsen.'],
        ['Uitvoeren', 'Ik zet het klaar en zet het live.', 'Social posts, nieuwsbrieven, advertenties en teksten waarmee je beter gevonden wordt. Ik maak het, plan het in en houd het bij. Jij hoeft alleen nog te kijken of het klopt.'],
        ['Bijsturen', 'Meer van wat werkt.', 'We kijken regelmatig naar de cijfers: waar komen bezoekers vandaan, wie bestelt er en wat kost dat? Loopt iets goed, dan doen we er meer van. Levert het niets op, dan steken we je tijd en budget ergens anders in.'],
      ],
      result: 'Je klanten horen weer van je, ook in drukke weken.',
      faq: [
        ['Wat valt er onder online marketing?', 'Alles waarmee klanten je online vinden en onthouden: social media, nieuwsbrieven, advertenties en vindbaarheid in Google. We doen alleen wat bij jou past. Soms is dat één kanaal, soms een paar tegelijk.'],
        ['Moet ik op elk social kanaal zitten?', 'Nee. Liever één kanaal dat je goed bijhoudt dan vier die stilvallen. We kiezen op basis van waar je klanten zitten en wat je zelf prettig vindt om te laten zien.'],
        ['Hoeveel advertentiebudget heb ik nodig?', 'Dat hangt af van je markt en je doel. Je kunt klein beginnen, kijken wat het oplevert en dan pas meer uitgeven. Er is ook genoeg mogelijk zonder advertenties, zoals een goede nieuwsbrief.'],
        ['Hoeveel tijd kost het mij?', 'Aan het begin wat meer, omdat ik je bedrijf moet leren kennen. Daarna gaat het om input en akkoord geven. We spreken samen af hoe je dat het liefst doet.'],
      ],
    },
    'e-commerce': {
      title: 'E-commerce', big: ['Webshop', 'Geregeld'],
      hero: ['Er is altijd iets te doen in een webshop.', 'Producten, categorieën en acties: ik neem het webshopwerk van je over.'],
      intro: 'Een webshop is nooit af. Ik zet je producten online, houd alles netjes en zorg dat je acties op tijd klaarstaan, zodat jij aan ondernemen toekomt.',
      steps: [
        ['Opruimen', 'Wat ligt er en wat moet eerst?', 'Ik loop je webshop door en maak een lijst: producten zonder foto, teksten die niet meer kloppen, categorieën waar niemand iets in vindt. Samen bepalen we de volgorde. Wat je klanten het meest in de weg zit, pak ik als eerste op.'],
        ['Invoeren', 'Nieuwe producten goed online.', 'Ik voer je producten in met duidelijke titels, kloppende eigenschappen, goede foto’s en teksten die vragen beantwoorden. Alles volgens dezelfde opzet, zodat klanten kunnen vergelijken en je filters blijven werken.'],
        ['Voorbereiden', 'De actie staat klaar voordat hij begint.', 'Banners, kortingen, actiepagina’s en de nieuwsbrief: ik bereid ze voor en controleer of alles klopt. Loopt de actie af, dan haal ik hem ook weer weg. Zo blijft er geen kortingsbanner van vorige maand op je homepage staan.'],
        ['Bijhouden', 'Je webshop blijft op orde.', 'Voorraad, prijzen, uitverkochte producten en vragen die steeds terugkomen: ik houd bij wat aandacht nodig heeft. Je ziet wat ik heb gedaan en wat er nog ligt, zodat je altijd weet hoe je ervoor staat.'],
      ],
      result: 'Een webshop die op orde is en klaarstaat voor je volgende actie.',
      faq: [
        ['Welk webshopwerk kun je overnemen?', 'Producten invoeren en bijwerken, categorieën en filters opschonen, acties voorbereiden, teksten en foto’s plaatsen. Ligt er iets anders? Vraag het gerust, dan kijken we samen of het bij me past.'],
        ['Met welke webshopsystemen werk je?', 'Vertel me welk systeem je gebruikt, dan zeg ik je eerlijk of ik ermee uit de voeten kan. Voor technische aanpassingen werk ik samen met je webbouwer.'],
        ['Kan het ook tijdelijk, voor een drukke periode?', 'Ja. Je kunt me vragen voor één project, zoals een nieuwe collectie of een actieperiode, of voor langere tijd als vast extra paar handen.'],
        ['Hoe houd ik overzicht over wat je doet?', 'We spreken vooraf af wat ik zelf mag aanpassen en wat eerst langs jou gaat. Je krijgt van mij een overzicht van wat klaar is en wat nog openstaat.'],
      ],
    },
    'contentcreatie': {
      title: 'Contentcreatie', big: ['Content', 'Creatie'],
      hero: ['Jij kent je product. Ik vertel het verhaal.', 'Producttekst, webtekst of nieuwsbrief, in de toon die je zelf gebruikt.'],
      intro: 'Je vertelt klanten elke dag waarom je product goed is. Ik schrijf het op zoals jij het zegt, voor je webshop, je website en je nieuwsbrief.',
      steps: [
        ['Luisteren', 'Hoe praat jij met je klanten?', 'Ik vraag je naar je product, je klanten en de vragen die je steeds krijgt. Ook lees ik wat je al hebt staan. Zo leer ik welke woorden bij je passen en welke je zelf nooit zou gebruiken.'],
        ['Schrijven', 'Teksten die klinken als jij.', 'Productteksten, webpagina’s, blogs, social posts en nieuwsbrieven. Ik schrijf voor de klant die nog twijfelt: wat is het, past het bij mij en wat moet ik weten voordat ik bestel? In gewone taal, zonder vaktermen die niemand zoekt.'],
        ['Schaven', 'Jij leest mee, ik pas aan.', 'Je krijgt de tekst te zien voordat hij online gaat. Klopt er iets niet of klinkt een zin te deftig, dan pas ik hem aan. Wat ik daarvan leer, neem ik mee naar de volgende tekst.'],
        ['Plaatsen', 'Van document naar online.', 'Ik zet de tekst op de goede plek, met een titel, tussenkoppen en een beschrijving waarmee Google en je bezoekers uit de voeten kunnen. Een goede tekst kun je vaker gebruiken: een blog wordt ook een nieuwsbrief of een paar posts.'],
      ],
      result: 'Teksten waarin je klanten jou herkennen.',
      faq: [
        ['Welke content maak je?', 'Productteksten, webteksten, blogs, nieuwsbrieven en social posts. Heb je ook beeld nodig, vertel me dan wat je zoekt. We kijken samen wat ik kan oppakken.'],
        ['Hoe zorg je dat het als mij klinkt?', 'Door te luisteren hoe je over je werk praat en te lezen wat je al hebt geschreven. Van jouw opmerkingen bij de eerste teksten leer ik het meest.'],
        ['Ik heb honderden producten. Waar begin je?', 'Bij de producten die je het meest verkoopt of juist meer wilt verkopen. Daar maakt een goede tekst het eerst verschil. Daarna werken we de rest in delen bij.'],
        ['Word ik met deze teksten beter gevonden in Google?', 'Duidelijke teksten die antwoord geven op wat mensen zoeken, helpen daarbij. Een plek bovenaan kan niemand beloven. Ik kijk wel vooraf welke woorden je klanten gebruiken en schrijf daarmee.'],
      ],
    },
  };
  const key = new URLSearchParams(location.search).get('dienst');
  if (!Object.hasOwn(DIENSTEN, key)) return;
  const d = DIENSTEN[key], set = (sel, ...texts) => {
    const els = document.querySelectorAll(sel);
    console.assert(els.length === texts.length, 'service-content: ' + sel + ' ' + els.length + ' / ' + texts.length);
    els.forEach((el, i) => { if (texts[i] !== undefined) el.textContent = texts[i]; });
  };
  document.title = document.title.replace('Dees service', d.title + ' | Dees');
  // visible first word; screen readers get the second one from the sr-only span
  const h1 = document.querySelector('h1.v3-hero_big');
  h1.firstChild.data = d.big[0] + ' ';
  h1.querySelector('.sr-only').textContent = d.big[1].toLowerCase();
  set('.v3-hero_big.is-right', d.big[1]);
  set('.v3-hero_text', ...d.hero);
  set('.v3-intro .v3-statement', d.intro);
  set('.sv-kicker', ...d.steps.map((s, i) => '0' + (i + 1) + '. ' + s[0]));
  set('.sv-title', ...d.steps.map(s => s[1]));
  set('.sv-lead', ...d.steps.map(s => s[2]));
  set('.v3-result_lead', d.result);
  set('.sv-q', ...d.faq.map(f => f[0]));
  set('.sv-a p', ...d.faq.map(f => f[1]));
})();
