// The review of tools/course/ca/candidates.json for Frequency words 1001-3000 (FREQUENCY-3000.md):
// SKIP = candidate ranks left out (names, places, nationalities, Valencian/Balearic-only forms, pieces,
// spellings without accents, forms of a word already in the list); WORD = the dictionary word written
// for a candidate whose lemma isn't the word to teach. Writes tools/course/build/ca-selection.json (the first 2000 kept): node tools/course/ca/select-3000.mjs
import { readFileSync, writeFileSync } from "node:fs";
const c = JSON.parse(readFileSync(new URL("./candidates.json", import.meta.url), "utf8"));
const SKIP = new Set(`1002 1011 1024 1025 1026 1030 1034 1038 1039 1048 1056 1057 1061 1062 1066 1069 1072 1077 1090
1109 1116 1120 1124 1130 1161 1166 1188 1191 1192 1196 1226 1227 1234 1238 1243 1244 1250 1252 1258 1259 1271 1272 1278
1287 1328 1342 1369 1386 1391 1402 1406 1431 1432 1439 1453 1458 1461 1462 1468 1470 1474 1478 1479 1489 1493 1503 1525
1533 1537 1540 1541 1548 1558 1564 1577 1582 1586 1587 1588 1596 1598 1600 1605 1620 1626 1629 1634 1644
1654 1664 1667 1668 1674 1691 1693 1695 1704 1707 1711 1725 1736 1738 1750 1753 1762 1772 1775 1778 1781 1811 1817 1819
1820 1825 1826 1832 1835 1838 1841 1846 1850 1851 1869 1871 1872 1875 1877 1878 1882 1891 1903 1905 1913 1915 1932 1933
1936 1939 1941 1944 1948 1972 1981 1988 1992 1996 2001 2017 2038 2043 2057 2059 2062 2068 2089 2096 2107 2111 2112 2121
2134 2141 2145 2149 2190 2198 2202 2208 2217 2219 2226 2227 2245 2274 2283 2290 2310 2314 2320 2323 2324 2330 2337
2350 2352 2356 2366 2378 2379 2381 2386 2395 2396 2408 2427 2440 2445 2474 2475 2476 2480 2482 2484 2508 2524 2525 2544
2559 2564 2576 2590 2593 2594 2599 2613 2622 2624 2628 2638 2644 2649 2657 2662 2663 2664 2665 2688 2690 2693 2702 2703
2722 2733 2734 2738 2753 2755 2756 2765 2776 2796 2799 2802 2805 2806 2815 2820 2830 2840 2843 2852 2866 2867 2881 2887
2892 2903 2905 2915 2916 2928 2929 2930 2942 2943 2947 2948 2954 2959 2962 2964 2966 2972 2977 2986 2987 2990 3000 3002
3004 3005 3014 3018 3019 3027 3028 3029 3030 3043 3052 3055 3056 3058 3061 3075 3076 3077 3079 3094 3095 3103 3109 3114
3123 3124 3126 3127 3133 3135 3140 3145 3151 3156 3161 3162 3167 3171 3174 3179 3202 3205 3217 3218 3221 3229 3230 3231
3235 3239 3243 3254 3255 3256 3265 3266 3277 3278 3281 3289 3293 3294 3298 3306 3313 3315 3316 3320 3324 3331 3332 3336
3356 3358 3359 3360 3361 3362 3366 3380 3381 3384 3387 3393 3397 3400 3401 3406 3410 3416 3417 3424 3425 3439 3447 3450
3451 3452 3453 3456 3458 3461 3462 3467 3494 3495 3496 3498 3500 3525 3531 3536 3537 3543 3544 3553 3556 3558 3570 3575
3580 3584 3589 1560 1777 1842 1803 2447`.split(/\s+/).filter(Boolean).map(Number));
const WORD = {1010: "de debò", 1079: "fons", 1087: "per descomptat", 1092: "divertit", 1155: "gens", 1279: "espòs",
  1319: "fum", 1345: "conte", 1363: "segrest", 1380: "complicat", 1409: "desconegut", 1480: "acudit", 1496: "suïcidi",
  1510: "ostres", 1277: "Nadal", 1583: "adequat", 1584: "vacances", 1591: "de sobte", 1607: "rescat", 1651: "soler",
  1675: "complet", 1703: "alternativa", 1720: "embarassada", 1783: "avorrit", 1789: "assalt", 1856: "embolic",
  1955: "impuls", 1970: "infermer", 1976: "insult", 2170: "ulleres", 2175: "escombraries", 2313: "nuvi", 2398: "instant",
  2619: "matemàtiques", 2645: "vidu", 2654: "gratis", 2659: "patrulla", 2680: "lingüístic", 2868: "escacs",
  2974: "Bíblia", 2988: "apropiat", 3012: "clínica", 3087: "enlaire", 3262: "filtre", 1051: "maleït", 1239: "combat",
  1233: "contracte", 1416: "os"};
const kept = [];
for (const x of c.words) {
  if (SKIP.has(x.rank)) continue;
  kept.push({ rank: x.rank, word: WORD[x.rank] || x.lemma, lemma: x.lemma, forms: x.forms });
}
const words = kept.map((k) => k.word.toLowerCase());
const dup = words.filter((w, i) => words.indexOf(w) !== i);
const old = JSON.parse(readFileSync(new URL("./words.json", import.meta.url), "utf8")).words.slice(0, 1000).map((w) => w.word.toLowerCase());
const clash = kept.slice(0, 2000).filter((k) => old.includes(k.word.toLowerCase()));
console.log("kept", kept.length, "2000th rank", kept[1999]?.rank, "dups", dup, "in 1-1000", clash.map((k) => k.word));
writeFileSync(new URL("../build/ca-selection.json", import.meta.url), JSON.stringify(kept.slice(0, 2000)));
