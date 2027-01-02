# Test af læringsuniverset

Testene kører automatisk på GitHub, hver gang der pushes. Siden bliver kun
udgivet, hvis de alle består. Fejler en af dem, står der under fanen
**Actions**, hvad der er galt, og den gamle udgave bliver liggende.

| Fil | Prøver |
|---|---|
| `app/01-kode` | at filen er hel, at koden kan læses, at ingen funktion findes i to udgaver, og at intet hentes fra nettet |
| `app/02-faner` | alle faner og afsnit på to computerskærme og en telefon, at tegningerne kan finde deres farver, og at menuen virker |
| `app/03-betjening` | at alle skydere kan trækkes fra ende til ende, og at alle lister, felter og knapper virker |
| `app/04-quiz` | alle spørgsmål: facit godkendes, og et forkert svar afvises; træningsrunden viser ikke facit, før eleven har fået sit andet forsøg |
| `app/05-forloeb` | alle missioner, at et forkert svar ikke røber facit, og at elevens progression bliver gemt |
| `app/06-tal` | GWP mod lovteksten, F-gasberegneren, TEWI og opgaverne i Ellære |
| `app/07-dellink` | »Del link« i h log p |
| `app/08-nytanlaeg` | »Må kølemidlet bruges i et nyt anlæg?« — hvert svar mod lovteksten |
| `app/09-computer` | browserens Tilbage og Frem, links til et afsnit, minustegn, periodisk system, og at siden ikke regner det samme to gange |
| `app/10-byggeborde` | opgave, valg og bord i samme skærmbillede på fire computerskærme, grundstoffernes søjler, tastatur, e⁻ og pH, og solens og jordens strålingskurver |
| `app/11-reaktioner` | modellerne i reaktions-skemaerne og »Syre eller base?«: rigtige atomer, bindinger, vinkler og ladninger, intet atom skjult, og at de 14 skemaer kan være på skærmen. Animationen i »Princippet«: hvert atom flytter ét sted hen, ladningerne går op hele vejen, og tallet bliver først vist, når eleven har haft chancen for at svare |
| `app/12-komfort` | på en computer: tastaturet beholder sin plads, når en knap bygges om, quizzen kan tages med Enter, animationer uden for skærmen bliver ikke tegnet, Ellære har ingen huller, modellens forklaring står ved siden af, og tekst kan læses |
| `app/13-plads` | på en computer: svaret står på samme skærm som det, man vælger (TEWI, PFAS, flasken, Regn med hjælp), og kloden i »Se det ske« bliver regnet i en baggrundstråd, uden at billedet ændrer sig |
| `app/14-overblik` | på en computer: indledningen står kun i første afsnit, og afsnitslinjen ligger fast; skydere, billede, tal og forklaring er på skærmen samtidig (Stråling & drivhus, Flasken i praksis); knapperne følger med og hopper ikke; tallene i spektret dækker ikke hinanden; 3D-kuglernes lys |
| `app/15-arbejdssider` | på en computer, i de vinduer en skolebærbar har: topbjælken på én linje; Byg et atom, Byg molekyler, Byg et salt, Afstem reaktioner og Idealgasloven viser både det, eleven bruger, og svaret; atomerne følger musen; molekylernes form er uændret; også med bredere bogstaver |
| `app/16-tegninger` | »Fra installationerne«, »Når jern ruster« og »Syre i køleanlægget«: tegningen røber ikke svaret, før eleven har svaret; metal-ionen er anodens; forkert svar bliver forklaret; tekst, nummer og boks følges ad; ingen tekster i tegningerne dækker hinanden; det hele er på skærmen samtidig |
| `app/17-animationer` | på en computer: animationen venter, til scenen kan ses, »Afspil« fører den frem på skærmen, og siden bliver stående, når man læser forklaringen; teksten røber ikke svaret på »Gæt først«; dommen i spændingsrækken er rigtig og på skærmen; ved afstemning ses dom, tal og atom-regnskab samtidig |
| `app/18-overblik` | Computeren: »Hvad skal du gøre nu?« ved siden af progressionen, »Fortsæt hvor du slap« åbner det rigtige afsnit, temperaturfelter, nøgletal og diagram på skærmen i h log p (nøgletallene er tabellens), og Fasediagrammer |
| `app/19-svar` | Computeren: svaret er på skærmen, mens man arbejder — dommen ved siden af byg-bordet, trykket ved siden af skyderne i Flasken i praksis, spørgsmålet i PFAS-tjekket, og temperatur og enhed, der følger med ned gennem Fordampningsvarme, og cifre, formel og model side om side i R-nummeret. Også at R-nummeret og Vælg kølemiddel har samme formel og blandingsforhold for alle kølemidler, og at R1234yf og R1234ze kendes fra hinanden på byg-bordet |
| `app/20-spil-og-olie` | Computeren: Atomspillets atom, felter, periodiske system og »Tjek« er på skærmen samtidig i alle slags opgaver, og begrundelsen og »Næste« er på skærmen bagefter; Olie: skyder, billede, tal og dom på samme skærm. 3D-modellerne bliver tegnet, også når siden er den første, eleven åbner |
| `app/21-kovalent` | Kovalent binding: elektronerne bliver talt i selve tegningerne (alle i yderste skal er med, og ringen om hvert atom rammer netop en fuld skal), energikurverne mod tabelværdier, trinene i filmen, at teksten ikke røber »Gæt først«, at det hele er på skærmen, og opgaverne: hjælpen røber ikke tallet, og i »Sæt elektronerne« bliver netop én tegning godkendt |
| `app/22-ionbinding` | Ionbinding: elektroner og ladninger går op i alle tegninger, ionernes og atomernes størrelse mod tabelværdier, at filmen venter på »Gæt først« uden at røbe svaret og kan standses ved hvert trin, at det hele er på skærmen, at 3D-gitteret har formlens forhold, og opgaverne: hjælpen røber ikke tallet, og i »Flyt elektronerne« bliver netop formel-enheden godkendt |
| `app/23-byg-et-salt` | Byg et salt: de 15 opgaver mod et facit skrevet uafhængigt af appen (ioner, antal, formel og formelmasse), at opgaven ikke røber formlen, at krydsreglen forklarer først og ikke løser opgaven for eleven, at 3D-gitteret har formlens forhold og viser begge ioner fra alle sider, og at opgave, ioner, bord, dom og krystal er på skærmen sammen |
| `app/24-ellaere` | Ellæres tre værktøjer: alle seks grundstoffer med alle ladninger mod udregning i testen (elektroner i og ved siden af atomet, e, coulomb og skrivemåde), at tangen, stopuret og tælleren viser det samme som Q = I · t, at dobbelt strøm er dobbelt fart, at elektronen kryber i rigtig tid og kredsen er i skala, at svaret først vises, når den er fremme, og at hvert værktøj er på skærmen uden rulning |
| `app/25-fasediagrammer` | Fasediagrammer: at cylinderen med molekyler viser de rigtige faser i 19 punkter, at isen flyder og tørisen synker, at rumfanget passer med densiteter fra CoolProp, og at vejen uden om det kritiske punkt går uden spring, at luppen på smeltekurven kan betjenes, at pilene i »I køleteknikken« går gennem de tilstande, teksten fortæller om, og at diagram, cylinder, knapper og trin er på skærmen sammen |
| `app/26-pfas` | PFAS og HFO: at 100 molekyler, der slipper ud, giver det rigtige antal TFA for hvert kølemiddel, og at udbyttet ikke røbes før trin 4, at lækage-regnerens 100 molekyler passer med molmasser, sammensætninger og udbytter regnet ud i testen, at borekernerne, regnen over Schweiz og flaskerne til ADI passer med teksten, at den gule ramme har netop CF₃ i sig og den blå ring er om det rigtige atom, at »Se mere« åbner det afsnit, hvor svaret står, og at det, der hører sammen, er på skærmen samtidig |
| `app/27-korrosion` | Oxidation og korrosion: at spændingen på skalaen passer med en tabel over normalpotentialer i testen, og at dobbelt så mange volt er dobbelt så langt, at metalvalget over karret og spændingsrækken følges ad med de rigtige roller, at tegningen af hvert af de 16 metaller viser det, der sker med det (huller, brint, film eller ingenting), og at hver ion har lige så mange OH⁻ omkring sig, som den har plusladninger, at »Gæt først« ikke røbes i afsnittet før, at missionernes henvisninger rammer det afsnit, hvor svaret står, og at det, der hører sammen, er på skærmen samtidig |
| `app/28-lodning` | Lodning og svejsning: loddefugen, de 12 samlinger, de fire måder at bruge baggas på (også at luften er ude af røret, før flammen bliver tændt), flammen, de 12 svejsninger og fejlene i maskinrummet mod et facit skrevet i testen, at hver fejl bliver rettet på billedet, at molekylerne går op, at tegningen siger det samme som teksten, at atomerne går op i alle skemaerne, at teksten før »Gæt først« ikke røber svaret, at henvisningerne til lovteksterne står der, og at tegning og svar er på skærmen sammen |
| `app/29-vakuum` | Tæthedsprøvning og evakuering: de fire gasser, manometeret mod gasloven, de seks trykprøver med de typiske regnefejl, de to lækker (også at den store viser sig først), vandets damptryk ved tre temperaturer mod CoolProp, pumpetiden med og uden vand, varme, tyk slange og nitrogen, de seks kurver i hold-testen, rækkefølgen i arbejdet med en grund til hvert forkert trin, at tegningen siger det samme som teksten, at hverken tekst eller tegning røber svaret før »Gæt først«, at kilderne står der, og at tegning og svar er på skærmen sammen |
| `app/30-svejsning` | Svejsemetoder, strømmen i TIG og lysbuen: de fire metoder mod et facit skrevet i testen (nummer, dækgas, hvem der tåler blæst), at gassen på tegningen er den rigtige, de seks opgaver med en grund til hvert forkert svar, at strømmen ligger om tommelfingerreglen 40 A pr. mm, de seks lysbuer med varmen i nål og metal, at elektronerne løber mod plus og ionerne mod minus, at skemaet og CO venter på gættet, tastatur og pladsen på fire skærme |
| `app/31-gasser` | Farlige gasser ved lodning og svejsning: hvilken gas der opstår ved de seks arbejder mod et facit skrevet i testen, at molekylerne på tegningen er de rigtige før og efter, at skemaerne går op, grænseværdierne mod bekendtgørelse nr. 1129 af 01/12/2026 og omregningen til »1 ud af …«, at halvt rigtige svar får deres egen forklaring, CO på to af fire pladser i blodet, oxygenet i brønden, Giftlinjen, 112 og masken, at intet røber svaret for tidligt, tastatur og pladsen på fire skærme |
| `app/32-syrerogbaser` | Syrer og baser mod et facit skrevet i testen: de otte væskers pH og klodserne på skalaen, hvad de elleve stoffer gør i vand, at skemaerne går op i atomer og ladning, at de samme atomer er der før og efter, pH under titreringen af en stærk og en svag syre, fortyndingen, svovlsyre i vand, de seks opgaver om køleanlægget, antallet af syre og base til hvert af de ti salte, at intet røber svaret på forhånd, tastaturet, og at tegningerne er på skærmen uden at blive skåret af |
| `app/33-lodselv` | Lod selv mod et facit skrevet i testen: ni måder at føre flammen på og den dom, hver af dem skal give, at varmen opfører sig som varme, våd klud på ventilen, mus, tastatur, telefon og færre bevægelser, de syv opskårne samlinger, loddets smelteområde og flammen til kobber og stål |
| `app/34-lodquiz` | De 28 spørgsmål om lodning og svejsning mod et facit skrevet i testen, at quizzen og fanen siger det samme, at tippet ikke røber svaret, mini-lektionerne, og at gamle mærker og opgavekoder fra Kontrol Board er uændrede |
| `app/35-udtryk` | Det fælles udtryk: at appens egen skrift ligger i filen og bruges overalt, også i tegningerne og h log p, at stort I og lille l kan kendes fra hinanden (Cl, Al), at der ikke er emojier eller små versaler, at menuen står i siden fra 1350 px og øverst på smallere computere, at titlen følger fanen, at elevfeltet viser navn og procent, og at forsiden viser alle faner og en model. |
| `app/36-olie-og-vand` | Olie: at strukturformlerne for olier og kølemidler har rigtige bindinger, ingen atomer oven i hinanden og samme målestok. I »Vand i olien«: at ingen atomer forsvinder i reaktionen, at det er bindingen mellem O og C=O, der brydes, at ammoniak giver NH₄⁺ og syrens ion, at svaret ikke vises før gættet, og at skyderen styrer antallet af vandmolekyler. |
| `atomspil/01`–`07` | Atomspillet |

## Kør dem selv

Kræver [Node.js](https://nodejs.org):

```
cd tests
npm ci
npx playwright install chromium
npm test
```

`node alle.cjs quiz` kører kun filer med »quiz« i navnet.

## Når noget ændres med vilje

- **Nyt kølemiddel:** skriv dets GWP — og blandingens dele — ind øverst i
  `app/06-tal.cjs`. Tag tallet fra forordningen, ikke fra appen.
- **Nyt anlæg eller nye regler i »Nyt anlæg«:** ret reglerne øverst i
  `app/08-nytanlaeg.cjs` efter loven.
- **Nye tekster i Atomspillet:** kør `ASP_NYE_SNAPSHOTS=1 node alle.cjs atomspil`,
  og se ændringerne i `atomspil/tekster.json` igennem, før de gemmes.
