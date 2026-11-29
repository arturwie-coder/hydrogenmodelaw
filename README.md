# BIM 4D — Interaktywna Makieta Wyspy Energetycznej i Symulator Pracy

**Autor koncepcji, układu technologicznego oraz harmonogramu 4D:** Artur Wierzbicki  
**Charakter opracowania:** Interaktywny prototyp 3D (WebGL / Three.js) do prezentacji koncepcyjnych, ofertowych i promocyjnych.

---

## 1. Cel projektu
Aplikacja łączy **harmonogramowanie realizacji inwestycji (BIM 4D)** z **wizualizacją przepływów energii i mediów w fazie eksploatacji**. Została przygotowana jako narzędzie do prezentacji złożonych projektów zintegrowanej energetyki (OZE + wodór + kogeneracja + magazyny energii + odbiorcy przemysłowi) w sposób czytelny dla inwestorów, zespołów projektowych oraz działów komunikacji i promocji.

## 2. Zakres technologiczny makiety (działka 240 × 160 m)
Makieta obejmuje 6 stref funkcjonalnych (A–F) oraz komplet instalacji międzyobiektowych (elektroenergetycznych, wodorowych, wodnych i cieplno-chłodniczych):
* **Strefa F (Drogi i zaplecze):** drogi dojazdowe, niwelacja terenu, ogrodzenie, zaplecze budowy oraz oświetlenie ciągów komunikacyjnych.
* **Strefa E (Źródła OZE):** turbina wiatrowa (maszt 45 m, wirnik Ø 28 m) oraz farma fotowoltaiczna (PV).
* **Strefa C (Wyspa H2, konwersja i sieć):** studnia głębinowa, stacja uzdatniania wody (SUW), elektrolizer H2, sprężarka i osuszanie wodoru, magazyn buforowy H2, ogniwo paliwowe (CHP), węzeł ciepła/chłodu i buforów, magazyn energii BESS z energoelektroniką oraz punkt przyłączenia/eksportu do sieci.
* **Strefa D (Stacja tankowania wodoru HRS):** dystrybutor przejazdowy, magazyn wysokociśnieniowy (700 bar) oraz chłodziarka tankowania H2.
* **Strefa B i A (Odbiorcy końcowi):** hala fabryczna (odbiór energii elektrycznej, ciepła i chłodu) oraz budynek biurowy.

## 3. Kluczowe funkcjonalności aplikacji
1. **Tryb „Budowa 4D” (oś czasu od 1 marca 2027 r.):**
   * Wizualizacja narastania budowy dzień po dniu z podziałem na branże: *Budowlanka*, *Technologia*, *Elektryczne + Sygnałowe*.
   * Wydzielone **7 bloków rozruchów „na zimno”** dla poszczególnych ciągów technologicznych oraz **30-dniowy rozruch „na gorąco”** całej wyspy przed przekazaniem inwestycji Inwestorowi.
2. **Tryb „Symulacja Pracy”:**
   * Przełączanie pomiędzy trzema scenariuszami eksploatacyjnymi: **Nadwyżka OZE**, **Szczyt fabryki i HRS** oraz **Praca wyspowa**.
   * Animacja przepływu mediów w rurociągach i liniach przesyłowych oraz podgląd parametrów pracy poszczególnych węzłów.
3. **Sterowanie danymi przez plik JSON (Excel → JSON):**
   * Geometria obiektów, trasy instalacji, harmonogram 4D oraz scenariusze pracy są w pełni sterowane z poziomu pliku konfiguracyjnego JSON, co pozwala szybko dostosować makietę do konkretnego zapytania ofertowego lub nowej koncepcji.

## 4. Uruchomienie lokalne
```bash
npm install
npm run dev