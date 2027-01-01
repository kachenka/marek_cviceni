'use strict';
// Kresby cviků (obsah SVG) a knihovna cviků.
// v = ID videa na YouTube, t = video na výšku, a/b = od/do které sekundy hrát
const FIG = {
 "row": "<polyline points=\"105,105 132,142 112,182 130,182\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"105,105 185,80\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"22\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"214\" cy=\"64\" r=\"15\" fill=\"#14213D\"></circle><path d=\"M163 131 L165 117 Q172 110 179 117 L181 131\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><circle cx=\"172\" cy=\"141\" r=\"16\" fill=\"#FF7A33\"></circle><polyline points=\"183,82 150,92 172,114\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline>",
 "press": "<circle cx=\"66\" cy=\"160\" r=\"15\" fill=\"#14213D\"></circle><polyline points=\"96,164 175,166\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"22\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"175,166 212,118 236,176 252,176\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><path d=\"M95 62 L97 48 Q104 41 111 48 L113 62\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><circle cx=\"104\" cy=\"72\" r=\"16\" fill=\"#FF7A33\"></circle><polyline points=\"98,160 104,92\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline>",
 "halo": "<polyline points=\"138,126 132,182\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"162,126 168,182\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"150,98 150,122\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"34\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"150\" cy=\"64\" r=\"15\" fill=\"#14213D\"></circle><ellipse cx=\"150\" cy=\"56\" rx=\"62\" ry=\"17\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"3\" stroke-dasharray=\"7 7\"></ellipse><path d=\"M83 48 L85 34 Q92 27 99 34 L101 48\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><circle cx=\"92\" cy=\"58\" r=\"16\" fill=\"#FF7A33\"></circle><polyline points=\"136,94 112,88 98,64\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"164,94 186,74 150,34 106,52\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline>",
 "curl": "<polyline points=\"150,122 154,152 148,182 166,182\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"150,82 150,120\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"24\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"152\" cy=\"48\" r=\"15\" fill=\"#14213D\"></circle><path d=\"M191 78 L193 64 Q200 57 207 64 L209 78\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><circle cx=\"200\" cy=\"88\" r=\"16\" fill=\"#FF7A33\"></circle><polyline points=\"150,84 146,116 184,96\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline>",
 "swing": "<polyline points=\"138,118 146,150 138,182 156,182\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"142,80 138,118\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"24\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"146\" cy=\"46\" r=\"15\" fill=\"#14213D\"></circle><path d=\"M150 150 Q218 152 236 112\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"3\" stroke-dasharray=\"7 7\"></path><g transform=\"rotate(-90 232 86)\"><path d=\"M223 76 L225 62 Q232 55 239 62 L241 76\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><circle cx=\"232\" cy=\"86\" r=\"16\" fill=\"#FF7A33\"></circle></g><polyline points=\"144,84 202,86\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline>",
 "bug": "<circle cx=\"66\" cy=\"160\" r=\"15\" fill=\"#14213D\"></circle><polyline points=\"96,164 165,166\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"22\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"165,166 172,118 216,118\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"165,166 256,144\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><path d=\"M93 66 L95 52 Q102 45 109 52 L111 66\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><circle cx=\"102\" cy=\"76\" r=\"16\" fill=\"#FF7A33\"></circle><polyline points=\"98,160 102,96\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline>",
 "press2": "<polyline points=\"138,130 132,182\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"162,130 168,182\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"150,104 150,126\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"34\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"150\" cy=\"72\" r=\"15\" fill=\"#14213D\"></circle><polyline points=\"136,100 118,66 142,38\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"164,100 182,66 158,38\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><path d=\"M141 26 L143 12 Q150 5 157 12 L159 26\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><circle cx=\"150\" cy=\"36\" r=\"16\" fill=\"#FF7A33\"></circle>",
 "twist": "<polyline points=\"140,166 190,128 222,176\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"140,166 112,104\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"22\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"104\" cy=\"76\" r=\"15\" fill=\"#14213D\"></circle><polyline points=\"114,110 140,132 168,118\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><path d=\"M163 102 L165 88 Q172 81 179 88 L181 102\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><circle cx=\"172\" cy=\"112\" r=\"16\" fill=\"#FF7A33\"></circle>",
 "squat": "<polyline points=\"118,136 170,130 150,182 168,182\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"150,86 118,136\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"22\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"158\" cy=\"58\" r=\"15\" fill=\"#14213D\"></circle><polyline points=\"150,90 164,118 182,98\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><path d=\"M181 82 L183 68 Q190 61 197 68 L199 82\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><circle cx=\"190\" cy=\"92\" r=\"16\" fill=\"#FF7A33\"></circle>",
 "dead": "<polyline points=\"108,104 140,140 128,182 146,182\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"15\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><polyline points=\"172,72 108,104\" fill=\"none\" stroke=\"#14213D\" stroke-width=\"22\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><circle cx=\"198\" cy=\"54\" r=\"15\" fill=\"#14213D\"></circle><polyline points=\"170,76 172,128\" fill=\"none\" stroke=\"#5A6B8F\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-linejoin=\"round\"></polyline><path d=\"M163 150 L165 136 Q172 129 179 136 L181 150\" fill=\"none\" stroke=\"#FF7A33\" stroke-width=\"6\" stroke-linejoin=\"round\"></path><circle cx=\"172\" cy=\"160\" r=\"16\" fill=\"#FF7A33\"></circle>"
};
const LIB = [
 {
  "id": "row",
  "n": "Přítah v předklonu",
  "m": "záda, biceps",
  "cue": "Rovná záda, kettlebell táhni k břichu.",
  "v": "vjM-TVScoao",
  "f": "row"
 },
 {
  "id": "press",
  "n": "Tlak vleže na zemi",
  "m": "hrudník, triceps",
  "cue": "Lopatky drž na zemi a tlač přímo vzhůru.",
  "v": "bcLoDQuB_KI",
  "f": "press"
 },
 {
  "id": "halo",
  "n": "Kroužení kolem hlavy",
  "m": "ramena, střed těla",
  "cue": "Chvíli kruž doprava, chvíli doleva. Zpevni břicho a hlavu drž v klidu.",
  "v": "JWUpKNoYOjU",
  "f": "halo"
 },
 {
  "id": "curl",
  "n": "Bicepsový zdvih",
  "m": "ruce, předloktí",
  "cue": "Lokty drž u těla a nehoupej se.",
  "v": "XfwEuk8I33k",
  "f": "curl"
 },
 {
  "id": "bug",
  "n": "Dead bug s kettlebellem",
  "m": "core, střed těla",
  "cue": "Bedra tiskni k zemi a nohy střídej pomalu.",
  "v": "7gR42h6zvIc",
  "t": 1,
  "f": "bug"
 },
 {
  "id": "swing",
  "n": "Kettlebell swing",
  "m": "hýždě, záda, střed těla",
  "cue": "Pohyb vychází z boků, záda zůstávají rovná.",
  "v": "wXZiKhhTNrA",
  "t": 1,
  "f": "swing"
 },
 {
  "id": "press2",
  "n": "Tlak nad hlavu",
  "m": "ramena, triceps",
  "cue": "Zpevni břicho a neprohýbej se v bedrech.",
  "v": "MbBDsXTDPXc",
  "f": "press2"
 },
 {
  "id": "twist",
  "n": "Ruský twist",
  "m": "šikmé břišní svaly",
  "cue": "Otáčej celý trup, nejen ruce.",
  "v": "PkGPokybYaU",
  "f": "twist"
 },
 {
  "id": "squat",
  "n": "Dřep s kettlebellem",
  "m": "nohy, střed těla",
  "cue": "Kettlebell drž u hrudníku, paty na zemi.",
  "v": "C3qmbAFXCZo",
  "f": "squat"
 },
 {
  "id": "dead",
  "n": "Mrtvý tah",
  "m": "záda, hýždě",
  "cue": "Zadek posuň dozadu, záda drž rovná.",
  "v": "OdCTnBKwVaw",
  "f": "dead"
 }
];
// Vyměněná videa: staré ID → nové (t = na výšku). Opraví i seznam cviků, který už má někdo uložený v telefonu.
const VIDEO_SWAP = { Sci3lijQBmk: { v: 'JWUpKNoYOjU', t: 0 }, iY5ys5BqzH8: { v: '7gR42h6zvIc', t: 1 } };
