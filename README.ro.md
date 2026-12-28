![DMX Master](docs/banner.svg)

[English](README.md) · [Русский](README.ru.md) · **Română**

### [Deschide aplicația](https://agressiveruiner.github.io/)

Un ajutor de buzunar pentru tehnicienii de lumini. Introduceți câte aparate de fiecare fel aveți, iar aplicația atribuie adresele DMX, calculează consumul și vă conduce prin adresare, aparat cu aparat.

| Aparate | Adresare | Consum |
| :---: | :---: | :---: |
| ![Lista aparatelor cu cantități](docs/main.ro.png) | ![Adresa DMX mare și butonul pentru următorul aparat](docs/address.ro.png) | ![Puterea totală și curentul pe trei faze](docs/power.ro.png) |

Interfața este în română, engleză și rusă. Folosește limba telefonului; alta se poate alege în setări.

## Funcții

- **Patch automat.** Adresele sunt consecutive, iar un aparat nu este împărțit niciodată între două universuri.
- **Adresare la fața locului.** Adresă mare pe ecran, pozițiile comutatoarelor DIP, progres și anularea ultimului pas.
- **Adrese blocate.** Aparatele deja adresate rămân pe loc când altele sunt adăugate sau scoase.
- **Consum pe faze.** Puterea, curentul pe L1, L2 și L3 și câți conectori CEE sunt necesari.
- **Biblioteca dvs.** Adăugați și modificați aparate, puteri și moduri de canale.
- **Profiluri.** Până la 12 seturi pentru locații diferite, transmise prin cod sau QR.
- **Lista de patch.** Export CSV și tipărire.
- **Funcționează offline.** După prima vizită, aplicația pornește fără conexiune.

> Consumul este calculat la 230 V, fără factorul de putere și curenții de pornire. Este o estimare, nu înlocuiește calculul unui electrician.

## Primii pași

1. Deschideți [agressiveruiner.github.io](https://agressiveruiner.github.io/) și adăugați pagina pe ecranul principal al telefonului.
2. Setați cantitățile cu „+” și „−”.
3. **ADDR** parcurge adresele, **POWER** arată consumul.

Universul de început, adresa de început și ordinea patch-ului sunt în setări. Datele rămân pe dispozitivul dvs.; în Telegram se pot sincroniza prin cloudul Telegram.

## Structura proiectului

HTML, CSS și JavaScript simple, fără compilare și fără dependențe de instalat.

| Fișier | Rol |
| --- | --- |
| `index.html` | toată aplicația |
| `sw.js` | funcționarea offline |
| `fonts/` | fontul Onest, SIL Open Font License |
| `manifest.webmanifest` | instalarea pe ecranul principal |
| `qrcode.js` | generator de coduri QR de Kazuhiko Arase, licență MIT |
| `tests/` | teste în browser (Playwright), nu sunt necesare pentru a rula aplicația |

Rulare locală: `python -m http.server`, apoi deschideți `http://localhost:8000`.

Rularea testelor: `npm install`, `npx playwright install chromium`, apoi `npm test`.

Creat de [AgressiveRuiner](https://agressiveruiner.github.io/me/).
