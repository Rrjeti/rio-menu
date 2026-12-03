# Open items — Rio menu

## Please confirm
1. **Spellings kept exactly as on the printed menu.** These look like typos. Say the word and I'll fix them:
   - Pizza shtëpie: "**pershutë**" (proshutë?)
   - Pizza vegjitariana: "domate e **fresket**" (freskëta?)
   - Pizza bolognese: "**salce** bolognese" (salcë?)
   - Pizza / Risotto fruta di mare: "fruta **te** detit" (të?)
   - Extra: "Djath **shtepie** 100gr" (shtëpie? Elsewhere it's "Sos shtëpie")
   - Sosrat: "Sos i **hudhres**" (hudhrës?)
2. **Second phone number.** The printed menu says "049/046 505-303", so the info block lists +383 49 505 303 and +383 46 505 303. The locked footer keeps only 49. Is 046 correct?
3. **Opening days.** Hours are 07:00–23:00. Search engines are told this is *every day*. Correct?
4. **Category order** on the site: Pizza, Special Pizza, Makaroni-Spaghetti, Risotto, Sallata, Sandwich, Extra, Sosrat (sauces moved to the end). Easy to change in `menu.json`.

## To do
5. **Turn on GitHub Pages** (Settings → Pages → Source: GitHub Actions) and add the DNS record. See README.
6. **Exact map pin.** The embedded map searches "Restaurant Pizzeria Rio, Rruga Beteja e Koshares, Pejë". Check the pin, and if it's off, paste Google's embed URL into `info.mapEmbedUrl` (README → Map).
7. **Dish photos** go in `img/dishes/<slug>.png` (picked up automatically).
