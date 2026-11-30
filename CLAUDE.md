# Candy Fitness – demo strony

Demo sprzedażowe dla studia **Candy Fitness Paulina Szymko** (Gorzów Wielkopolski). Cel: pokazać właścicielce na telefonie, że zapisy na zajęcia, karnety i trening personalny mogą działać online, bez publicznego arkusza Google i Messengera.

Strona jest statyczna (Astro, bez backendu). Wszystkie formularze działają tylko w przeglądarce (`localStorage` / `sessionStorage`), nic nie jest wysyłane.

Adres demo: https://hubbit005.github.io/candy-fitness-demo-Paulina-/

## Komendy

```bash
npm install        # instalacja
npm run dev        # podgląd lokalny: http://localhost:4321/candy-fitness-demo-Paulina-/
npm run build      # build do dist/
npm run preview    # podgląd zbudowanej wersji
```

Deploy: push na `main` (lub gałąź `ccr-dfaaee5a-5ynode`) uruchamia `.github/workflows/deploy.yml`, który buduje stronę i publikuje ją na GitHub Pages. Ręcznie: zakładka Actions → „Deploy to GitHub Pages” → Run workflow.

## Struktura

```
src/
  data/                  # JEDYNE miejsce na treści, które się zmieniają
    site.json            # kontakt, linki, statystyki z Facebooka, tekst paska demo
    schedule.json        # grafik: dni, godziny, zajęcia, prowadząca, limit miejsc
    classes.json         # rodzaje zajęć: nazwa, opis, intensywność (1–3), czas trwania
    pricing.json         # karnety, pakiety PT, dostępność treningów personalnych
  layouts/Base.astro     # <head>: SEO, noindex, OG, JSON-LD HealthClub, fonty (preload)
  components/            # sekcje strony (Header, Hero, Schedule, Classes, FirstTime, Pricing,
                         # Personal, About, Reviews, Join, Contact, Footer, MobileBar, Modals)
                         # + Photo.astro (zdjęcie albo placeholder), CandyIcon, CandyShapes
  scripts/               # logika w przeglądarce
    schedule.ts          # grafik, liczniki miejsc, zapis, lista rezerwowa, .ics
    payment.ts           # płatność demo (BLIK / karta / P24) – miejsce na Stripe Checkout
    personal.ts          # widżet rezerwacji PT w stylu Cal.com – miejsce na embed Cal.com
    ui.ts                # menu, animacje, formularz rekrutacyjny
    modal.ts, validate.ts, ics.ts, store.ts, dates.ts, data.ts
  styles/global.css      # tokeny kolorów, typografia, przyciski, formularze, modale
  pages/index.astro      # składa stronę i przekazuje dane JSON do skryptów
public/
  img/                   # zdjęcia (patrz niżej)
  favicon.svg, og.png (1200×630), robots.txt (Disallow: /)
```

Konfiguracja: `astro.config.mjs` ma `site: 'https://hubbit005.github.io'` i `base: '/candy-fitness-demo-Paulina-/'`. Linki wewnętrzne, obrazy i favicon buduj przez `url()` z `src/lib/utils.ts` (oparte o `import.meta.env.BASE_URL`).

## Jak zmienić grafik lub cenę

- Grafik: edytuj tylko `src/data/schedule.json` (godzina, `classId`, `instructor`). Licznik „17 zajęć w tygodniu” w hero liczy się sam.
- Nowy rodzaj zajęć: dopisz go w `src/data/classes.json`, a w grafiku użyj jego `id`.
- Ceny karnetów i pakietów: `src/data/pricing.json`.
- Godziny treningów personalnych: `pricing.json` → `personal.availability` (klucz = dzień tygodnia, 1 = poniedziałek, 6 = sobota).

## Jak podmienić zdjęcia

Wgraj pliki WebP do `public/img/` dokładnie pod tymi nazwami i zrób push (GitHub przebuduje stronę). Kod nie wymaga zmian: komponent `Photo.astro` przy buildzie sprawdza, czy plik istnieje, i wtedy pokazuje zdjęcie zamiast placeholdera.

| Plik | Sekcja | Zalecany format |
|---|---|---|
| `hero.webp` | Hero (na dole jest różowy gradient pod tekst) | pion, ok. 900×1100 |
| `group-class.webp` | Pierwszy raz w Candy | ok. 900×1000 |
| `pilates.webp` | Rodzaje zajęć | poziom, ok. 1200×750 |
| `personal.webp` | Trening personalny | poziom, ok. 1200×750 |
| `paulina.webp` (opcjonalnie) | O mnie | pion, ok. 800×1000 |

Zdjęcia tylko za zgodą właścicielki i osób na zdjęciach. Kompresja: WebP, jakość ok. 75, do ok. 200 KB.

## Zasady

- Nie wymyślaj faktów o firmie. Brakujące dane oznaczaj w kodzie `TODO: [DO UZUPEŁNIENIA]`, a w widoku delikatnym placeholderem (klasa `.todo-box`).
- Nie kopiuj grafik, logo ani zdjęć z profili Pauliny (Facebook, Instagram).
- Żadne dane z formularzy nie opuszczają przeglądarki: brak backendu, brak wysyłki, brak zewnętrznych skryptów analitycznych.
- Strona nieindeksowana: `noindex, nofollow` w `Base.astro` i `robots.txt` z `Disallow: /`. Usunąć dopiero przy wersji produkcyjnej.
- Nie wymyślaj opinii, cytatów ani imion klientek.
- Nie obiecuj efektów zdrowotnych ani liczby spalonych kalorii.
- Teksty po polsku, do klientki na „Ty”, krótko, ciepło, z lekkim humorem. Bez frazesów („odkryj”, „przenieś na wyższy poziom”, „kompleksowo”, „Twoja podróż”). Emoji najwyżej w 2–3 miejscach.
- Kolory i kontrast: przyciski `--pink-dark` (#D6337F) z białym tekstem, różowy tekst na jasnym tle `--pink-ink` (#B8236A); `--pink` (#FF4D9D) tylko do akcentów i dużych elementów. Cel WCAG AA.
- Animacje wyłączone przy `prefers-reduced-motion`.
- Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95.

## [DO UZUPEŁNIENIA]

- Certyfikaty i doświadczenie Pauliny (`About.astro`).
- Prowadzące poszczególnych zajęć poza Moniką (pon. 18:15) – założenie: Paulina (`schedule.json`).
- Czas trwania zajęć – założenie 55 min (`classes.json`, `durationMin`), używany w plikach .ics.
- Opisy i intensywność zajęć – ogólne, oparte na nazwach (`classes.json`).
- Ceny karnetów i pakietów PT oraz ważność karnetów – przykładowe (`pricing.json`).
- Kod pocztowy, godziny otwarcia (w JSON-LD wyliczone z grafiku), wskazówki dojazdu i parking (`Base.astro`, `Contact.astro`).
- Zdjęcia (`public/img/`) i zdjęcie Pauliny.
- Wybrane opinie klientek (`Reviews.astro`, za ich zgodą).
- Treść zgód RODO i polityka prywatności.
