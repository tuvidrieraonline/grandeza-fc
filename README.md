# GRANDEZA FC

Comparador de clubes con globo 3D, fichas de solo lectura, catálogo, ranking y duelos ponderados. GitHub Pages publica la raíz de la rama main.

La base mantiene los 511 registros originales y las nóminas 2027 incorporadas. Sus 543 registros tienen una ficha de resultados de temporada con partidos, victorias, empates, derrotas y goles. La competencia, fase, fuente y fecha de captura aparecen en cada ficha. Los registros de Albion y Wanderers conservan sus alias anteriores para mantener las referencias del catálogo.

club-profiles.js contiene los datos locales y los cálculos derivados. data/club-profiles.json conserva la captura utilizada. data/statistics-audit.json registra la cobertura y las verificaciones. El índice de temporada utiliza 40% de porcentaje de victorias, 30% de ataque normalizado y 30% de solidez defensiva. El índice es un cálculo de GRANDEZA FC. La clasificación FIFA se presenta en una vista específica para el Mundial de Clubes 2025 y mantiene las posiciones por confederación.

Los datos de temporada proceden de ESPN, tablas de temporadas de Wikipedia y una ficha publicada de JSK en Cote Claire. Las tablas de Wikipedia se atribuyen por URL en cada registro y están sujetas a CC BY-SA 4.0. El palmarés histórico conserva únicamente los valores documentados. Los datos desconocidos se muestran sin dato. La captura se realizó el 17/12/2026 y cada ficha identifica el período deportivo de su fuente. Las nóminas 2027 disponibles para ocho países sudamericanos conservan sus avisos de plazas o licencias pendientes.

Los escudos locales están en crests/ y sus fuentes en crests.js. crest-audit.json enumera los pendientes de la revisión anterior. Las marcas pertenecen a sus titulares. Los SVG proceden de [Football Logos](https://github.com/JoseArroyave/football-logos). El mapa usa [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/), de dominio público. Las Islas Malvinas se excluyen del explorador y del selector conforme a la configuración solicitada.

El globo usa WebGL para representar la esfera, el atlas de países, la iluminación y la atmósfera. Conserva un modo de respaldo de Canvas 2D. Se controla con arrastre, rueda, flechas y zoom. El giro automático puede pausarse y respeta la preferencia de movimiento reducido. El panel del duelo ocupa su propio espacio debajo del explorador.

Abrí index.html desde un servidor estático. En HTTPS, el manifiesto y el service worker permiten instalar la PWA y conservar los recursos de la aplicación. El navegador almacena únicamente preferencias de comparación. Las fichas, historiales y bases de clubes se consultan en modo de solo lectura.

La verificación del 17/12/2026 comprobó que las 543 fichas tienen registros consistentes y que 294.302 cruces entre registros de clubes distintos producen porcentajes finitos dentro del rango permitido. Las pruebas físicas en Safari de iPhone permanecen pendientes.
