# GRANDEZA FC

Comparador histórico de clubes con globo 3D, fichas de consulta, catálogo, ranking y duelos ponderados. GitHub Pages publica la raíz de main.

## Evaluación histórica

La evaluación principal utiliza títulos acumulados en las competiciones documentadas, con las épocas amateur y profesional incluidas en las fuentes. Los resultados de la última temporada se conservan en una consulta secundaria y no aportan puntos al modelo histórico.

Pesos iniciales: mundiales 45%, principales copas continentales 35%, ligas de primera división 10%, copas nacionales, de liga y supercopas 5%, otras copas internacionales registradas 5%. Cada título multiplica el peso de su categoría. El porcentaje del duelo es A / (A + B) × 100 sobre los puntos de ambos clubes. Una categoría desconocida se excluye para ambos. Si ambos tienen cero títulos en los criterios activos se identifica la igualdad sin títulos.

Este modelo es de Grandeza FC. No constituye un ranking histórico oficial de FIFA. La clasificación FIFA del Mundial de Clubes 2025 tiene una vista específica con su alcance y posiciones por confederación.

## Base y fuentes

Se mantienen los 511 registros originales y los añadidos por nóminas 2027, con 543 identificadores. Albion y Wanderers conservan sus alias anteriores. Las fichas incluyen fundación cuando tiene una fuente verificable, palmarés por competición, años y enlaces.

historical-profiles.js y data/historical-profiles.json guardan el palmarés local. data/history-audit.json registra incidencias y fundaciones pendientes. scripts/history/ contiene fuentes, identidades, recopilación y pruebas reproducibles. Las tablas de Wikipedia se atribuyen por URL bajo CC BY-SA 4.0. La base identifica su fecha de consulta.

El alcance corresponde al primer equipo masculino y las competiciones enumeradas. No incluye todos los torneos regionales, de ascenso, juveniles o amistosos. No se ha reconstruido el archivo completo de cada partido desde la fundación. Las continuidades institucionales pendientes se señalan y no se puntúan en la categoría afectada. La fuente uruguaya agrupa CURCC y Peñarol y la ficha lo indica.

club-profiles.js y data/club-profiles.json conservan los registros recientes, con competencia, fase, partidos, resultados y goles. Su índice de temporada no interviene en los duelos ni en el ranking histórico.

## Aplicación

El globo WebGL tiene iluminación, atmósfera y respaldo Canvas 2D. Se controla mediante arrastre, rueda, flechas y zoom. Permite pausar el movimiento y respeta movimiento reducido. El panel del duelo ocupa su propio espacio. Las Islas Malvinas se excluyen del explorador y selector según la configuración solicitada.

Los escudos locales están en crests/ y sus fuentes en crests.js. crest-audit.json conserva los pendientes. Las marcas pertenecen a sus titulares. Los SVG provienen de Football Logos. El mapa Natural Earth es de dominio público.

El manifiesto y service worker permiten instalar la PWA bajo HTTPS. La versión histórica renueva la caché para evitar mezclar modelos. Se guardan preferencias de comparación. Los datos de clubes son de solo lectura.

## Verificación

scripts/history/test-ui.cjs comprueba fichas para todos los registros, títulos históricos de referencia, independencia de los resultados recientes, porcentajes finitos y simetría de 294.302 cruces entre registros distintos, filtros, selección y persistencia. El flujo de GitHub Actions ejecuta Chromium y WebKit con pantalla móvil. Un iPhone físico y Microsoft Edge requieren comprobación específica adicional.
