# Changelog

## 0.17.10-plus.1 — fork effendieffendi (na bazie 0.17.10)

- **Cena prądu w zł:** `price_entity` z jednostką zł/PLN (i inne waluty poza £/€) pokazuje „1,10 zł/kWh”; `price_cheap` i `price_expensive` podaje się w tej samej walucie (domyślnie 0,6 i 1).
- **Skrypty i automatyzacje w `scenes`:** `script.*` uruchamia `script.turn_on`, `automation.*` – `automation.trigger`; podświetlenie wg `last_triggered`.
- **Strefy alarmu:** `security_page.alarms` – lista central z blokiem „Strefy alarmu” (Dom / Poza domem / Noc / Wakacje wg `supported_features`, rozbrojenie po drugim stuknięciu). Strefa z kodem otwiera okno HA z klawiaturą – karta nie przyjmuje kodów. Baner Ochrony i licznik „bez odczytu” biorą pod uwagę wszystkie strefy.
- **Kosze z sensorów:** `bins.entities` – sensory z datą najbliższego odbioru (stan `RRRR-MM-DD` albo liczba dni), z `color`, `type` i `name` jak w `bins.schedule`.

## Następna wersja (w przygotowaniu)

- Powitanie na Domu wyświetla pełną nazwę z konta HA albo pełną nazwę ustawioną w konfiguracji karty.

- Opcja „Ukryj szczegóły wydarzeń” jest teraz w **Ustawienia → Kalendarz**. Zapisany wybór pozostaje aktywny. ([#7](https://github.com/krystianokris/aura-domu/issues/7))

## 0.17.10 — ustawienia Kalendarza i pełna nazwa w powitaniu

**Kalendarz**
- Opcję **Ukryj szczegóły wydarzeń** znajdziesz teraz w **Ustawienia → Kalendarz**. Przeglądarka zachowuje poprzedni wybór. Po ukryciu szczegółów nadal widać nazwę wydarzenia, datę i godziny. ([#7](https://github.com/krystianokris/aura-domu/issues/7))

**Dom**
- Powitanie pokazuje pełną nazwę z profilu Home Assistant, również gdy składa się z kilku słów. Ręczna nazwa w konfiguracji nadal ma pierwszeństwo.

**Calendar (EN)**
- **Hide event details** is now under **Settings → Calendar**. Your browser keeps your previous choice. With details hidden, the calendar shows the event name, date and time. ([#7](https://github.com/krystianokris/aura-domu/issues/7))

**Home (EN)**
- The greeting shows the full Home Assistant profile name, including multi-part names. A manually configured name still takes precedence.

## 0.17.9 — ukrywanie szczegółów w Kalendarzu

**Kalendarz**

- W Kalendarzu można teraz włączyć **Ukryj szczegóły wydarzeń**. Na liście zostają nazwa wydarzenia, data i godziny. Aura ukrywa lokalizację oraz nazwę kalendarza, która w niektórych integracjach jest adresem e-mail.
- Przeglądarka zapamiętuje wybór. Domyślnie nadal widać pełne szczegóły. ([#7](https://github.com/krystianokris/aura-domu/issues/7))

**Calendar (EN)**

- Turn on **Hide event details** in Calendar to show only the event name, date and time. Aura hides the location and calendar name, which some integrations display as an email address.
- Your browser remembers the choice. Full details are still shown by default. ([#7](https://github.com/krystianokris/aura-domu/issues/7))

## 0.17.8 — wygodniejsze Ustawienia

**Ustawienia**

- W zakładce **Ustawienia** karta „Ten ekran” ma więcej miejsca. Na szerokim ekranie krótsze karty „Pulpit” i „Home Assistant” są jedna pod drugą, po jej prawej stronie.
- Skróty na górze prowadzą bezpośrednio do wyglądu ekranu, kart na Domu, zakładek w menu i gotowej konfiguracji.
- Ikona koła zębatego obok przełącznika motywu otwiera Ustawienia z każdej zakładki. Dotychczasowe preferencje pozostają zapisane.

**Settings (EN)**

- **Settings** gives the “This screen” card more room. On wider screens, the shorter “Dashboard” and “Home Assistant” cards stack next to it.
- Shortcuts at the top jump directly to screen preferences, Home screen cards, menu tabs, and the ready-made configuration.
- The gear next to the theme switch opens Settings from any tab. Your existing preferences are kept.

## 0.17.7 — poprawka nazw encji

**Poprawka**

- Aura domu używa indywidualnej nazwy encji z rejestru Home Assistant. Lampy wyświetlają się jako „Garage Light” i „Parking Light” bez fragmentu nazwy przełącznika.
- Nazwy ustawione w YAML mają pierwszeństwo. Poprawka działa automatycznie po aktualizacji.

**Fix (EN)**

- Aura domu uses the individual entity name from the Home Assistant registry. Lights appear as “Garage Light” and “Parking Light” without part of the switch name.
- Names set in YAML still take priority. The fix applies automatically after updating.

## 0.17.6 — opcjonalny kafelek Kosze na Domu

**Kosze na Domu**
- W **Ustawienia → Karty na Domu** włącz kafelek Kosze i ustaw jego pozycję w sekcji „Teraz”. Pokazuje najbliższy odbiór z istniejącego harmonogramu i otwiera zakładkę Kosze.

**Bins on Home (EN)**
- Go to **Settings → Home screen cards** to enable and reorder the Bins card in Now. It shows the next collection from your existing schedule and opens the Bins tab.

## 0.17.5 — poprawka: wykrycia kamery z dzwonkiem

**Poprawka**
- Wykrycia kamery z dzwonkiem, takie jak pojazd, osoba, ruch, zwierzę, paczka czy dźwięk, nie pokazują już komunikatu „Naciśnięto dzwonek” (#4). Dzwonek jest rozpoznawany po typie `doorbell` albo zdarzeniu `ring` z Home Assistant, np. w UniFi Protect, Ring, Nest, DoorBird i HomeKit. Nazwa z „doorbell”, „dzwonek” lub „visitor” wystarcza tylko wtedy, gdy w HA nie ma żadnej encji z typem `doorbell`. Dzięki temu w UniFi Protect jedno naciśnięcie nie pokazuje się już dwa razy.

**Po aktualizacji sprawdź:** jeśli Twój dzwonek nie ma typu `doorbell`, a inna encja w HA go ma, ustaw go w `event_entities`.

**Fix (EN)**
- Doorbell camera detections, such as a vehicle, person, motion, animal, package or sound, no longer show "The doorbell was pressed" (#4). Aura now recognises a doorbell press by the `doorbell` device class or the `ring` event type from Home Assistant, for example in UniFi Protect, Ring, Nest, DoorBird and HomeKit. A name with "doorbell", "dzwonek" or "visitor" is only used if no entity in HA has the `doorbell` device class. This also stops one UniFi Protect press from showing twice.

**Check after updating:** if your doorbell has no `doorbell` device class but another entity in HA does, add it to `event_entities`.

## 0.17.4 — ważna poprawka bezpieczeństwa: bramy, zamki, światła i alarmy

**Poprawki bezpieczeństwa**
- **Bramy:** brama, garaż lub drzwi bez klasy w Home Assistancie mogły zostać uznane za roletę, także w trybie automatycznym. Mogły wtedy ruszyć przez „Otwórz wszystkie” lub „50%” albo otworzyć się po jednym stuknięciu. Teraz każdy wiarygodny znak bramy ma pierwszeństwo: klasa w HA, lista `locks`, `type: gate`, `garage` lub `door` albo nazwa. Nazwa taka jak „Brama wjazdowa” chroni też wtedy, gdy integracja podaje klasę rolety. Otwarcie bramy wymaga drugiego stuknięcia, a polecenia dla wszystkich rolet i suwak jej nie obejmują. **Urządzenia, których karta nie jest pewna, są chronione tak samo.** Okna, markizy i przepustnice nie ruszają już razem z roletami.
- **Widoczne potwierdzenie:** podczas animacji strony napis „Stuknij ponownie” mógł pojawić się z opóźnieniem, choć karta już czekała na drugie stuknięcie. Dotyczyło to bram i zamków. Teraz pojawia się od razu.
- **Światła:** w trybie automatycznym przełączniki funkcji urządzeń, np. mikrofonu, dźwięku, wyświetlacza, dzwonka lub wykrywania ruchu, nie są już uznawane za światła tylko dlatego, że mają w nazwie „LED”, „light” lub „lampa”. Dotyczy to też przełączników należących np. do klimatyzacji, kamery lub telewizora.
- **Alarmy:** dym, czad, gaz i zalanie zawsze włączają stały alarm na Domu i w Ochronie, nawet jeśli czujnika nie ma w sekcji Ochrona. Nie dotyczy to encji ukrytych w Home Assistancie, chyba że sam dodasz je do Ochrony. Alarm pokazuje nazwę czujnika i przywraca ukrytą górną część Domu.

**Po aktualizacji sprawdź**
- **Rolety:** nierozpoznana roleta bez klasy może zniknąć z zakładki Rolety i poleceń dla wszystkich rolet. Zostanie w swoim pokoju, a jej otwarcie będzie wymagało dwóch stuknięć. Okna, markizy i przepustnice też znikną z tej zakładki, ale w pokoju nadal otworzysz je jednym stuknięciem. **Tylko jeśli to na pewno roleta**, otwórz jej ustawienia w Home Assistancie i w „Pokaż jako” wybierz typ rolety. Przy własnej liście `rooms` możesz zamiast tego dopisać `type: shade`. **Nie używaj tego dla bramy, garażu ani drzwi.**
- **Światła:** jeśli prawdziwa lampa zniknie ze świateł, dodaj ją do `light_switches`. Jeśli masz własną listę `rooms`, filtr jej nie zmienia, więc usuń z `lights` wszystko, co nie jest światłem. `exclude_lights` zawsze ma pierwszeństwo.

Żaden filtr nazw nie daje pełnej pewności. Upewnij się, że bramy, garaże i drzwi mają w Home Assistancie właściwą klasę albo są na liście `locks`.

**Inne**
- Język wybiera się w okienku dopasowanym do wyglądu Aury.
- Na niskich ekranach długie powitanie nie wypycha już kart „Teraz” poza ekran, jeśli mieszczą się w ciaśniejszym układzie.

**Safety fixes (EN)**
- **Gates:** a gate, garage or door without a device class in Home Assistant could be treated as a blind, even in automatic mode. It could then move with "Open all" or "50%", or open with a single tap. Any reliable sign of a gate now takes priority: its HA device class, the `locks` list, `type: gate`, `garage` or `door`, or its name. A name such as "Front gate" also protects it if the integration reports a blind class. Opening a gate needs a second tap, and the commands for all blinds and the position slider never include it. **Devices the card is unsure about are protected in the same way.** Windows, awnings and dampers no longer move with the blinds.
- **Visible confirmation:** during a page animation, "Tap again" could appear late even though the card was already waiting for a second tap. This affected gates and locks. It now appears immediately.
- **Lights:** in automatic mode, switches for device functions, such as a microphone, sound, display, doorbell or motion detection, are no longer treated as lights just because their name contains "LED", "light" or "lamp". This also applies to switches that belong to devices such as an air conditioner, camera or TV.
- **Alarms:** smoke, carbon monoxide, gas and water leaks always show a persistent alarm on Home and in Security, even if the sensor is not in your Security section. Entities hidden in Home Assistant are not included, unless you add them to your Security section. The alarm shows the sensor name and brings back a hidden top section on Home.

**Check after updating**
- **Blinds:** an unrecognised blind without a device class may disappear from the Blinds tab and the commands for all blinds. It stays in its room, and opening it needs two taps. Windows, awnings and dampers also leave this tab, but you can still open them from their room with one tap. **Only if you are sure it is a blind**, open its settings in Home Assistant and choose a blind type under "Show as". If you use your own `rooms`, you can add `type: shade` instead. **Do not do this for a gate, garage or door.**
- **Lights:** if a real lamp disappears from the lights, add it to `light_switches`. If you use your own `rooms`, the filter does not change them, so remove anything that is not a light from `lights`. `exclude_lights` always takes priority.

No name filter is fully reliable. Make sure your gates, garages and doors have the correct device class in Home Assistant or are in the `locks` list.

**Other**
- Choose the language in a pop-up that matches the Aura style.
- On low screens, a long greeting no longer pushes the *Now* cards off the screen if they fit in a tighter layout.

## 0.17.3 — bezpieczniejsze światła, Dom na tablecie i rumuński

**Poprawka bezpieczeństwa**
- W trybie automatycznym przełącznik z „LED”, „lampa” albo „sufit” w nazwie mógł zostać uznany za światło, nawet jeśli był to np. „Czajnik LED”, „Gniazdko LED” lub „Wentylator sufitowy”. „Zgaś wszystkie” mogło go wyłączyć, a przycisk świateł w pokoju wyłączyć **albo włączyć**. Karta nie uznaje już sama za światło przełącznika, który Home Assistant oznacza jako gniazdko (`device_class: outlet`) albo którego nazwa wskazuje inne urządzenie. Filtr nie rozpozna każdej mylącej nazwy, więc sprawdź listę świateł w pokojach i dodaj do `exclude_lights` wszystko, co nie jest światłem.
- **Po aktualizacji:** lampa podłączona do takiego gniazdka może zniknąć ze świateł. Dodaj ją do `light_switches`.
- **Jeśli masz własną listę `rooms`** (np. skopiowaną z „Gotowej konfiguracji”), filtr jej nie zmienia. Usuń z `lights` wszystko, co nie jest światłem.

**Nowości**
- **Dom na tablecie (#2):** na niskim, szerokim ekranie górna część (zegar i kula) zmniejsza się, żeby karty „Teraz” zmieściły się bez przewijania, jeśli jest na to miejsce. W **Ustawienia → Ten ekran** możesz wybrać dla niej: Dopasuj do ekranu, Duża, Mała albo Ukryta (ukryta wraca przy zdarzeniu lub alarmie). Możesz też zmienić wielkość wszystkiego od 80% do 120%. W **Karty na Domu** wybierzesz karty „Teraz” i ich kolejność. Każde urządzenie ma własne ustawienia. Nowe opcje YAML: `home_header` i `scale`.
- **Rumuński i kolejne języki (#2):** karta działa też po rumuńsku, a teksty bez tłumaczenia są po angielsku. Język wybiera się z jednej listy. Jeśli Twój profil HA jest po rumuńsku i nie ustawiono innego języka karty, przełączy się ona automatycznie. Każdy język to plik `i18n/<kod>.json`. Dla tłumaczy są `i18n/TEMPLATE.json` i przewodnik `i18n/README.md`. Plik z błędem zatrzymuje budowanie karty.

**Safety fix (EN)**
- In automatic mode, a switch with "LED", "lamp" or "ceiling" in its name could be treated as a light even if it was, for example, a "Kettle LED", "Socket LED" or "Ceiling fan". "Turn all off" could switch it off, and the room light button could switch it off **or on**. The card no longer treats a switch as a light on its own if Home Assistant marks it as an outlet (`device_class: outlet`) or its name points to another device. The filter cannot catch every misleading name, so check the lights in your rooms and add anything that is not a light to `exclude_lights`.
- **After updating:** a lamp connected to such an outlet may disappear from the lights. Add it to `light_switches`.
- **If you use your own `rooms`** (for example, copied from the ready-made configuration), the filter does not change them. Remove anything that is not a light from `lights`.

**New (EN)**
- **Home on a tablet (#2):** on a low, wide screen, the top section (clock and orb) shrinks so the *Now* cards fit without scrolling if there is enough room. In **Settings → This screen**, choose Fit to screen, Large, Compact or Hidden for the top section (when hidden, it still appears for an event or an alarm). You can also set the size of everything from 80% to 120%. Under **Home screen cards**, choose the *Now* cards and their order. Each device has its own settings. New YAML options: `home_header` and `scale`.
- **Romanian and more languages (#2):** the card is now also available in Romanian, with untranslated texts shown in English. Choose a language from a single list. If your HA profile is in Romanian and no other card language is set, the card switches automatically. Each language is an `i18n/<code>.json` file. Translators can use `i18n/TEMPLATE.json` and the guide in `i18n/README.md`. A file with errors stops the card build.

## 0.17.2 — przełączniki jako światła (`light_switches`)

**Poprawka**
- Opcja `light_switches` działa teraz w trybie automatycznym. Wcześniej była pomijana, gdy karta miała pokoje, więc przełącznik ścienny lub przekaźnik bez „światło / lampa / LED” w nazwie nie mógł być światłem. Przykład: `light_switches: [switch.sonoff_1]`. Przełącznik musi mieć przypisany obszar. Rozpoznawanie po nazwie działa jak dotąd. Przy własnej liście `rooms` dopisz przełącznik do `lights` w danym pokoju.

**Fix (EN)**
- The `light_switches` option now works in automatic mode. It was ignored whenever the card had rooms, so a wall switch or relay without "light / lamp / LED" in its name could not be used as a light. Example: `light_switches: [switch.sonoff_1]`. The switch must be assigned to an area. Detection by name works as before. With your own `rooms`, add the switch to that room's `lights` instead.

## 0.17.1 — poprawka: wyłączone animacje ukrywały zakładki

**Poprawka**
- Przy animacjach ustawionych na **Wyłączone** pulpit pokazywał tylko ekran Dom, a pozostałe zakładki były niewidoczne. Animacja wejścia zakładki zatrzymywała się na pierwszej, przezroczystej klatce. To samo działo się po 2 minutach bezczynności i przy systemowym „ogranicz ruch”, a dotyczyło też komunikatów i tekstu zdarzeń. Teraz w tym trybie te animacje są wyłączane, a nie wstrzymywane. Dziękuję za zgłoszenie (#2).

**Fix (EN)**
- With animations set to **Off**, only the Home view was visible: every other view's entry fade-in was frozen on its first, transparent frame. The same happened after the idle pause and with the system “reduce motion” setting, and also affected toasts and event text. These one-shot entry animations are now skipped instead of paused. Thanks for the report (#2).

## 0.17.0 — menu boczne i dolne, jakość powietrza

**Nowości**
- **Boczne menu** (tablet poziomo, komputer): wąski pasek po lewej z ikonami i podpisami zakładek, aktywna zakładka w „dołku”; mieści 12 zakładek od 720 px wysokości i nie przeskakuje przy zmianie zakładki. Na wąskim ekranie wraca górny pasek.
- **Dolne menu** (telefon): pływający pasek z 4 zakładkami (domyślnie Dom, Pokoje, Klimat, Ochrona, własne w `nav_bottom`) i przyciskiem **Więcej**, który rozwija siatkę ze wszystkimi zakładkami. Zakładka spoza czwórki pokazuje się w miejscu „Więcej”.
- Wybór menu na każdym urządzeniu: **Ustawienia → Ten ekran → Menu: Górne / Boczne / Dolne** (zapamiętany jak motyw) albo `nav: top | side | bottom` dla całego pulpitu.
- **Jakość powietrza** na zakładce Pogoda: ocena w skali indeksu GIOŚ (od bardzo dobrej do bardzo złej) i paski PM2.5, PM10, NO₂, O₃, SO₂. Karta sama rozpoznaje stacje z integracji GIOŚ, Airly, Nettigo Air Monitor, Sensor.Community, Syngeos, LookO2, WAQI, AirVisual, OpenWeatherMap i innych; pomija czujniki oczyszczaczy w domu. Na ekranie Dom w linii pogody: „jakość powietrza: dobra”. Ręcznie: `air_quality: {entities: [...]}`, wyłączenie: `air_quality: false`.

**Poprawki (z audytu)**
- Jakość powietrza: dane zawsze z jednej stacji (dwie lokalizacje Airly się nie mieszają), wybór stacji z działającymi czujnikami, ogólny indeks GIOŚ ma pierwszeństwo przed indeksami pojedynczych zanieczyszczeń.
- Ochrona: przycisk Wstecz / Dalej kasuje rozpoczęte potwierdzenie otwarcia bramy albo zamka.
- Dolne menu: stuknięcie obok otwartej siatki tylko ją zamyka (nie uruchamia przycisku pod spodem); Escape zamyka siatkę, fokus wraca na pasek; siatka mieści się na niskich ekranach.

**What's new (EN)**
- **Side menu** for landscape tablets and desktop, **bottom tab bar** with *More* for phones; choose per device in Settings → Menu or with `nav: top | side | bottom` (`nav_bottom` picks the four bottom tabs).
- **Air quality** on the Weather tab using the GIOŚ index scale, auto-detected from outdoor air-quality integrations (GIOŚ, Airly, Nettigo Air Monitor, Sensor.Community, WAQI, AirVisual, OpenWeatherMap…) or set with `air_quality`.
- Fixes: one station at a time and the overall GIOŚ index wins; Back/Forward resets gate and lock confirmations; tapping outside the open *More* grid only closes it; Escape and keyboard focus handling.

## 0.16.1 — poprawki z audytu 0.16

- Ochrona: otwarcie bramy i drzwi garażowych dopiero po drugim stuknięciu (jak zamek); potwierdzenie kasuje się przy zmianie zakładki; kafelek Ochrona na ekranie Dom pokazuje też otwartą bramę i zamek albo bramę bez odczytu.
- Rolety: „Otwórz / Zamknij wszystkie” wysyła polecenie tylko do rolet, które je obsługują; niedostępna roleta jest wyszarzona, a „otwarta” bez procentu rysowana jako pozycja nieznana.
- Klimatyzacja: włącznik używa `turn_on` / `turn_off` tylko wtedy, gdy encja je obsługuje; w przeciwnym razie przełącza tryb na „off” i z powrotem na ostatni tryb pracy.
- Kalendarz: zmiana `days` od razu pobiera wydarzenia od nowa.
- Demo ładuje plik karty z numerem wersji (bez starej kopii z pamięci przeglądarki).
- Gate/garage open needs a second tap; Home security card counts open gates and offline entrances; group blind commands respect supported features; unavailable/unknown-position blinds drawn honestly; AC power follows turn_on/turn_off support; calendar refetches when `days` changes; demo loads a versioned card file.

## 0.16.0 — zakładka Rolety i panel klimatyzacji

- **Rolety**: osobna zakładka z rysowanymi oknami (roleta opuszczona do prawdziwej pozycji), suwakiem pozycji i ▲ ■ ▼, pogrupowana po pokojach i piętrach; Otwórz wszystkie / 50% / Zamknij wszystkie (bez bram i drzwi garażowych).
- **Kafelek Rolety** na ekranie Dom; przy 5–6 kafelkach układ 3 w rzędzie. Nowa opcja `overview` wybiera kafelki i ich kolejność.
- **Klimatyzacja**: panel z trybami, nawiewem, kierunkiem góra–dół i lewo–prawo, presetami i włącznikiem — przyciski tylko dla tego, co urządzenie podaje w HA (długie listy jako ‹ wybór ›).
- Blinds tab with drawn windows, position slider and group actions; Blinds card on Home and the `overview` option; air-conditioner panel built from the entity's own modes, fan, swing, presets.

## 0.15.0 — rolety, zamki, domownicy, piętra

- **Rolety i bramy** (`covers` w pokoju): pozycja i ▲ ■ ▼ według możliwości encji; zakładka Pokoje z „Rolety · 49%” i przyciskami Otwórz / Zamknij wszystkie; chip na ekranie Dom.
- **Zamki** (`security_page.locks`, także bramy i drzwi garażowe): zamknięcie jednym stuknięciem, otwarcie dopiero po drugim; „Odryglowane: …” na kafelku Ochrona i w banerze.
- **Domownicy** (`people`, domyślnie wszystkie `person.*`): chip „W domu 3/4” na ekranie Dom i sekcja na zakładce Ochrona (zdjęcie z profilu HA albo inicjał, strefa).
- **Piętra**: zakładka Pokoje grupuje pokoje według pięter HA (albo `floor:` w pokoju) z liczbą świateł i zakresem temperatur.
- Tryb automatyczny dobiera rolety do pokoi, a zamki, bramy i drzwi garażowe do Ochrony.
- Blinds and gates with position controls, locks with two-tap unlock, household presence, and rooms grouped by HA floors — all picked up automatically in zero-config mode.

## 0.14.0 — spoczynek animacji i rysunek toru F1

- **Spoczynek animacji**: po 2 minutach bez dotyku animacje w pętli (kula, pogoda, kocioł, F1…) zatrzymują się — tablet na ścianie nie liczy klatek całą dobę. Dotyk, dzwonek, alarm albo inne zdarzenie budzi je od razu; ukryta karta nic nie animuje; systemowe „ogranicz ruch” jest respektowane. Opcja `idle_animations` (sekundy, `0`, `false`) i wybór na urządzeniu w **Ustawienia → Animacje**. Animacje wejścia na zakładkę zostają.
- **Tor F1**: zamiast rozciągniętego obrazka (ok. 120 px) karta odczytuje przebieg toru i rysuje go gładką linią w stylu pulpitu; w trakcie sesji na żywo po torze jeździ punkt. Gdy obrazka nie da się odczytać, zostaje dotychczasowy.
- Idle mode for looping animations (`idle_animations`, Settings → Animations; touch or events wake them) and a crisp vector drawing of the F1 track traced from the F1 outline image.

## 0.13.1 — kalendarz bez niedostępnych encji

- Tryb automatyczny zakładki Kalendarz pomija kalendarze niedostępne w HA (dla nich HA zwraca błąd, więc pojawiał się fałszywy „brak odczytu”). Kalendarze wpisane w `calendar.entities` dalej zgłaszają brak odczytu.
- Zero-config Calendar skips unavailable calendar entities instead of reporting them as "no reading".

## 0.13.0 — kalendarz i AGD

- **Kalendarz**: nowa zakładka z wydarzeniami z kalendarzy HA na 14 dni (`calendar: {entities, days}`), wydarzenia całodniowe i kilkudniowe, kolor kalendarza, znacznik „teraz”, stan „brak odczytu”; najbliższe dzisiejsze wydarzenie na ekranie Dom. Dni i godziny w strefie czasowej HA.
- **Robot sprzątający** (`type: vacuum`): stan, bateria, moc ssania, przyciski Sprzątaj / Wstrzymaj / Do stacji według możliwości encji.
- **Zmywarka** (`type: dishwasher`) ze stanem, czasem do końca i postępem; zdarzenie „Zmywanie zakończone”.
- Tryb automatyczny wykrywa w obszarach roboty sprzątające oraz pralki, suszarki i zmywarki z czujnikiem stanu.
- Termostat sprawdza swój stan tuż przed wysłaniem nastawy; pompa pokazuje „—”, gdy kocioł nie ma odczytu.
- `labels` z 0.12.4 obejmuje też nazwy kalendarzy i nowych urządzeń.
- Calendar tab (HA calendars, all-day and multi-day events, HA time zone, no-reading state), robot vacuum with buttons matching the entity's features, dishwasher, appliance auto-detection in zero-config mode.

## 0.12.4 — język, animacja i menu

- Opcjonalne `labels` tłumaczy własne etykiety pokoi, urządzeń i ogrzewania po zmianie języka karty.
- Odświeżenie encji podczas animacji wejścia nie uruchamia jej ponownie. Szybka zmiana zakładki kończy poprzednią animację.
- Pasek zakładek zachowuje ręczne przewinięcie przy aktualizacji danych.
- Optional `labels` localises custom room, device and heating labels. Live state updates no longer restart the entrance animation or move the tab bar.

## 0.12.3 — poprawki z drugiego audytu

- Kliknięcie w trakcie animacji nie może już nacisnąć wyszarzonego przycisku; „+/−” nic nie wysyła do wyłączonego albo niedostępnego termostatu.
- Ochrona: tytuł i podpis banera wynikają z jednego stanu (bez „Alarm!” nad „nie ma alarmów”); niedostępna centrala liczy się jako brak odczytu („Niepełne dane”).
- Ogrzewanie: podsumowanie kuli i jej nastrój reagują na główny termostat, nie na każdą głowicę („Pokoje proszą o ciepło”); niedostępna encja kotła pokazuje „Brak odczytu” zamiast „Czuwa”.
- F1: „1 dzień” w odliczaniu.
- Clicks during the enter animation can no longer hit disabled buttons; +/− never sends to an off or unavailable thermostat. Security banner title and subtitle come from one state; an unavailable alarm panel counts as no reading. Orb summary follows the main thermostat; an unavailable boiler shows "No reading".

## 0.12.2 — poprawki z audytu

- Ochrona: uruchomiony alarm centrali ma pierwszeństwo w głównym banerze; przy czujnikach bez odczytu baner pokazuje „Niepełne dane” (pomarańczowy), a nie „Wszystko w porządku”.
- Termostaty: każdy ma własne odliczanie wysyłki — szybka zmiana dwóch termostatów nie gubi już pierwszej nastawy.
- Dom: „grzeje” tylko wtedy, gdy grzeje termostat z kafelka; gdy ciepła chcą inne pokoje (głowice), napis „pokoje proszą o ciepło”.
- Ogrzewanie: wiersz „Pokoje proszą o ciepło”, informacja, z czego wynika stan kotła (bez encji `boiler`), nowa opcja `heating_page.pump` (encja pompy obiegowej).
- Kafelki są klikalne od razu po wejściu na zakładkę, także w trakcie animacji wyłaniania.
- Security: a triggered alarm panel now wins in the main banner; offline sensors show "Incomplete data". Thermostats: quick changes on two thermostats no longer drop the first one. Home: "heating" only when the main thermostat heats, otherwise "rooms calling for heat". Tiles are clickable during the enter animation.

## 0.12.1 — poprawka menu zakładek

- Naprawione „zawieszanie się” menu: bez kiosk-mode, po pierwszej zmianie zakładki karta przewijała się pod pasek Home Assistanta i nie dało się kliknąć kolejnej zakładki. Teraz karta zatrzymuje się pod paskiem HA.
- Fixed tabs getting "stuck": without kiosk-mode, switching tabs scrolled the card under the Home Assistant header, so the next tab could not be clicked.

## 0.12.0 — kamery w pokojach

- Kamery w pokojach: podgląd z kamery (odświeżany co 30 s), stuknięcie otwiera obraz na żywo w HA. W trybie automatycznym kamery z obszarów pojawiają się same, w pokoju i na zakładce Ochrona; we własnej konfiguracji lista `cameras` w pokoju albo `entity` w `security_page.cameras`.
- Cameras in rooms: live snapshot tiles (refreshed every 30 s), tap for the live view. In zero-config mode cameras from your areas show up automatically in their room and on Security; in your own config use `cameras` in a room or `entity` in `security_page.cameras`.
- Demo: dwie przykładowe kamery.

## 0.11.0 — kosze bez integracji

- Własny harmonogram odbioru odpadów: `bins.schedule` z kolorem, rodzajem, pierwszym odbiorem i co ile dni (`every` / `weeks`) albo listą dat. Działa bez Waste Collection Schedule i bez API gminy; można łączyć z integracją. Przykład: `examples/bins.yaml`.
- Own bin schedule without any integration or council API: `bins.schedule` with colour, type, first date and `every` N days / `weeks`, or one-off `dates`.
- Kolory koszy także po polsku (czarny, żółty, niebieski…) i nowy kolor żółty (metale i tworzywa).

## 0.10.1 — przełącznik języka

- **Ustawienia → Język**: jak w Home Assistant, polski albo angielski. Wybór zapamiętuje urządzenie (jak motyw) i ma pierwszeństwo przed `language` z konfiguracji.
- **Settings → Language**: same as Home Assistant, Polski or English, remembered per device like the theme.
- Demo w całości po angielsku: wymyślony dom (pokoje, urządzenia, sceny, ochrona) zmienia język razem z kartą.

## 0.10.0 — English / po angielsku

- Interfejs po angielsku i po polsku. Karta bierze język z profilu użytkownika Home Assistanta (polski → polski, każdy inny → angielski); opcja `language: en` albo `pl` wymusza język. Daty, godziny i liczby w formacie wybranego języka.
- The card is now available in English. It follows the language of your Home Assistant profile (Polish → Polish, anything else → English); set `language: en` or `pl` to force one.
- Demo: `?lang=en` albo `?lang=pl` w adresie.
- Poprawne liczby mnogie („1 słaba bateria”, „22 światła”).

## 0.9.3 — poprawki z przeglądu HACS

- Karta nie zapisuje już konfiguracji pulpitu: zniknął przycisk „Zapisz w pulpicie”. Gotową konfigurację kopiujesz przyciskiem **Kopiuj** i wklejasz w edytorze pulpitu.
- Widoczność zakładek zapamiętuje przeglądarka na danym urządzeniu (jak motyw), dla każdego użytkownika. `hidden_tabs` w konfiguracji karty ustawia domyślne ukrycie dla wszystkich urządzeń.
- Jednostki i wartości z encji są zawsze bezpiecznie wstawiane do HTML (moc, temperatura podłogi, opady).

## 0.9.2 — dokumentacja i demo

- README po polsku i angielsku ze zrzutami każdej zakładki, opisem wszystkich opcji i FAQ.
- Demo w przeglądarce: https://krystianokris.github.io/aura-domu/demo/
- Nowe przykłady: `minimal.yaml`, `rooms-and-devices.yaml`, `tabs.yaml`.
- Walidacja HACS i sprawdzanie karty w GitHub Actions.

## 0.9.1 — start bez konfiguracji

- Tryb automatyczny: bez listy `rooms` karta buduje pokoje z obszarów HA (światła, wentylatory, termostaty, multimedia, okna, wycieki, ruch, czad, oczyszczacze, temperatura i wilgotność z czujnika pokojowego); pomija encje diagnostyczne i ukryte.
- Automatyczna Ochrona (z bateriami czujników) i Ogrzewanie (termostaty grzewcze bez klimatyzatorów, jeden obieg na pokój, podłogówka osobno, główny termostat rozpoznany po integracji).
- Ustawienia → Gotowa konfiguracja: podgląd YAML, Kopiuj, Zapisz w pulpicie (administrator, potwierdzenie drugim stuknięciem).
- Temperatura pokoju nie jest brana z czujników drukarek, lodówek, podłogówek itp.

## 0.9.0 — pierwsze publiczne wydanie (beta)

- Zakładki: Dom, Pokoje, Klimat, Ogrzewanie, Pogoda, Energia, Ochrona, Kosze, F1, Ustawienia.
- Pokoje tylko z encji wpisanych w konfiguracji (`rooms`), z sekcjami Światła, Klimat, Multimedia, Czujniki, Urządzenia; tryb zapasowy z obszarów HA.
- Ogrzewanie: kocioł, obiegi, podłogówka, tryby Auto / Komfort / Eco / Boost z potwierdzeniem, czas pracy kotła z historii.
- Pogoda: animowana rysowana scena, prognoza godzinowa i dzienna; opady z prognozy na bieżącą godzinę, gdy stan główny ich nie pokazuje.
- Kosze: Waste Collection Schedule, kolory koszy, przypomnienie dzień przed odbiorem.
- F1: F1 Sensor, odliczanie, plan weekendu, podium, klasyfikacje, tor, pogoda, tryb na żywo, tryb bez spoilerów.
- Ustawienia: motyw, włączanie i wyłączanie zakładek (`hidden_tabs`), wyjście do ustawień HA (działa z kiosk-mode).
- Efekt wejścia: kafelki wyłaniają się z wklęsłych dołków; wyłączony przy „ogranicz animacje” w systemie.
- Pasek zakładek przewija się na wąskich ekranach.
