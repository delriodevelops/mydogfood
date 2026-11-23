# Notas de contenido

Veredictos de `web/data/foods.json` que no coinciden con los de la guía original (`src/app/list.js`, en el historial de git: `git show HEAD:src/app/list.js`). Para que los revises.

- La guía original tenía 97 alimentos con tres etiquetas: «Beneficioso», «No recomendable» y «Tóxico». La nueva tiene 155 con tres veredictos: «Sí», «Con cuidado» y «No».
- Equivalencia usada para comparar: Beneficioso → Sí, No recomendable → Con cuidado, Tóxico → No. Con ella, 66 de los 97 conservan su veredicto y **31 cambian**; son los de abajo.
- Criterio: cuando la guía original y las fuentes veterinarias (ASPCA Animal Poison Control, American Kennel Club, Merck Veterinary Manual) no coinciden, mandan las fuentes. Cada ficha enlaza las suyas.
- Los 61 alimentos nuevos no aparecen aquí: no tenían veredicto anterior.
- Las URL antiguas (`/alimento/<número>`) redirigen a la ficha nueva. Tres pares de fichas antiguas se han unido en una: Caqui (30 y 77), Col (37 y 86), Pasta (43 y 92).

## De «Beneficioso» a «No» (3)

Los tres cambios que más importan: la guía antigua los recomendaba y el consenso veterinario los considera tóxicos.

| Alimento | Antes | Ahora | Por qué |
|---|---|---|---|
| **Ajo** `ajo` | Beneficioso | No: el efecto se acumula | Allium: tóxico para perros según ASPCA, AKC y Merck. Se retira la dosis semanal que daba la guía original. |
| **Aloe vera** `aloe-vera` | Beneficioso | No: la planta es tóxica | Planta tóxica para perros según la ASPCA (saponinas y antraquinonas). Se retira la dosis por kilo. |
| **Sal** `sal` | Beneficioso | No: ni añadida ni de remedio | No hay que añadir sal a la dieta y en exceso es tóxica (ASPCA). De beneficioso a no. |

## De «Beneficioso» a «Con cuidado» (21)

No son tóxicos, pero tampoco se pueden dar sin condiciones: cantidad, preparación o tipo de perro.

| Alimento | Antes | Ahora | Por qué |
|---|---|---|---|
| **Aguacate** `aguacate` | Beneficioso | Con cuidado: solo la pulpa, poca | Persina, hueso y grasa: la pulpa no es tóxica en poca cantidad, pero no es «beneficioso» sin más. |
| **Algas** `algas` | Beneficioso | Con cuidado: de bote; de la playa no | Suplemento con riesgo de exceso de yodo y algas de playa peligrosas: de beneficioso a con cuidado. |
| **Almendras** `almendras` | Beneficioso | Con cuidado: mejor ninguna | Atragantamiento, grasa y malestar digestivo: no son un alimento beneficioso. Se retira la equivalencia con el aceite de pescado. |
| **Atún** `atun` | Beneficioso | Con cuidado: poco, y al natural | Mercurio y sal: ocasional. Se retira el consejo de darlo crudo y con espinas. |
| **Avellanas** `avellanas` | Beneficioso | Con cuidado: una, y partida | Riesgo de atragantamiento y mucha grasa: ocasional, no beneficioso. |
| **Berros** `berros` | Beneficioso | Con cuidado: cuatro hojas, no más | La ASPCA lista el berro como irritante gastrointestinal: de beneficioso a con cuidado. |
| **Calamares** `calamares` | Beneficioso | Con cuidado: cocidos y sin rebozar | Seguro solo cocinado, sin rebozo y en poca cantidad; se retira el consejo de darlos crudos. |
| **Coco** `coco` | Beneficioso | Con cuidado: un trocito; el agua no | La ASPCA advierte de la grasa de la pulpa y del potasio del agua de coco. |
| **Dátiles** `datiles` | Beneficioso | Con cuidado: uno, y sin hueso | Azúcar concentrado: de beneficioso a con cuidado. |
| **Espirulina** `espirulina` | Beneficioso | Con cuidado: suplemento: pregunta antes | Suplemento con evidencia limitada y riesgo de contaminación: de beneficioso a con cuidado. Se retiran las dosis diarias. |
| **Fitoplancton** `fitoplancton` | Beneficioso | Con cuidado: suplemento: pregunta antes | Evidencia limitada: de beneficioso a con cuidado. |
| **Higos** `higos` | Beneficioso | Con cuidado: uno, y a ver qué tal | La planta figura como tóxica en la ASPCA y el fruto da reacciones en algunos perros. |
| **Jengibre** `jengibre` | Beneficioso | Con cuidado: una pizca rallada | Seguro solo en cantidades mínimas y con contraindicaciones: de beneficioso a con cuidado. |
| **Levadura de cerveza** `levadura-de-cerveza` | Beneficioso | Con cuidado: la seca, y con pauta | Suplemento con contraindicaciones: de beneficioso a con cuidado. Se retiran las cucharadas diarias. |
| **Miel** `miel` | Beneficioso | Con cuidado: una puntita; cachorros no | Azúcar y esporas en la miel cruda: de beneficioso a con cuidado. Se retira la pauta semanal. |
| **Nueces** `nueces` | Beneficioso | Con cuidado: frescas; con moho jamás | Moho con toxinas que dan temblores y mucha grasa: de beneficioso a con cuidado. |
| **Orejones** `orejones` | Beneficioso | Con cuidado: uno, no un puñado | Fruta seca: azúcar concentrado y riesgo de mezclas con pasas. |
| **Patata** `patata` | Beneficioso | Con cuidado: cocida; nunca cruda | Solanina en crudo y en lo verde; cocida es solo ocasional. De beneficioso a con cuidado. |
| **Pistachos** `pistachos` | Beneficioso | Con cuidado: pelados, sin sal, pocos | Grasa, sal, cáscaras y posibles aflatoxinas: de beneficioso a con cuidado. |
| **Pulpo** `pulpo` | Beneficioso | Con cuidado: cocido y sin sal | Marisco: solo cocinado, sin sal y ocasional. De beneficioso a con cuidado. |
| **Queso** `queso` | Beneficioso | Con cuidado: un dado, no una cuña | Grasa, sal y lactosa: premio ocasional, no alimento beneficioso. |

## De «Tóxico» a «Con cuidado» (3)

La guía antigua los prohibía; las fuentes dicen que el riesgo depende de la parte, la dosis o la preparación.

| Alimento | Antes | Ahora | Por qué |
|---|---|---|---|
| **Bayas de açaí** `bayas-de-acai` | Tóxico | Con cuidado: mejor que no | Sin evidencia sólida de toxicidad: de tóxico a con cuidado, con la duda explicada. |
| **Berenjena** `berenjena` | Tóxico | Con cuidado: cocinada y sin el verde | El fruto cocinado no es tóxico; lo son las partes verdes de la planta. De tóxico a con cuidado. |
| **Canela** `canela` | Tóxico | Con cuidado: una pizca no es nada | La ASPCA la clasifica como no tóxica; irrita en cantidad. De tóxico a con cuidado. |

## De «No recomendable» a «Sí» (4)

La guía antigua los desaconsejaba; bien preparados son seguros.

| Alimento | Antes | Ahora | Por qué |
|---|---|---|---|
| **Arroz** `arroz` | No recomendable | Sí: cocido y sin sal | El arroz cocido es seguro y de uso veterinario habitual (AKC): de no recomendable a sí. |
| **Avena** `avena` | No recomendable | Sí: cocida y sin azúcar | La avena cocida y sin azúcar es segura (AKC): de no recomendable a sí. |
| **Guisantes** `guisantes` | No recomendable | Sí: frescos o congelados | Como verdura ocasional son seguros (AKC): de no recomendable a sí, con el debate sobre legumbres y corazón explicado. |
| **Quinoa** `quinoa` | No recomendable | Sí: lavada y cocida | Cocida y lavada es segura (AKC): de no recomendable a sí. |

## Qué revisar

- Si no estás de acuerdo con alguno, cambia `verdict` (y `nuance`, `summary`, `why`) en `web/data/foods.json`; la web y el Worker leen de ahí y no hay nada más que tocar.
- La nota de cada cambio está también en el campo `changed` del alimento.
- La guía no da teléfonos de urgencias y mantiene visible el aviso «Guía informativa. No sustituye a tu veterinario.» en todas las páginas.
