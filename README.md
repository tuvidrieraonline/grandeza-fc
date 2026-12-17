# GRANDEZA FC

Comparador estadístico de clubes de fútbol con criterios ponderables, fichas, ranking, catálogo y globo interactivo. La aplicación es estática y se publica desde la raíz de `main` con GitHub Pages.

## Datos y escudos

La base conserva los 511 registros originales y agrega las nóminas 2027 disponibles para ocho países sudamericanos. Las plazas pendientes o sujetas a licencia se señalan en el explorador. Para los demás países se muestra la base anterior sin confirmar para 2027.

Los escudos disponibles están en `crests/` y sus fuentes en `crests.js`. Los faltantes se enumeran en `crest-audit.json`. Las marcas pertenecen a sus titulares y la coincidencia por nombre y país requiere revisión visual individual. Los SVG proceden de [Football Logos](https://github.com/JoseArroyave/football-logos), distribuido bajo licencia MIT para su contenido sujeto a derechos de terceros. El mapa utiliza [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/), de dominio público.

## Uso

Abrí `index.html` desde un servidor estático. En HTTPS, el manifiesto y el service worker habilitan la instalación PWA y el almacenamiento de recursos visitados. Las preferencias y ediciones se guardan en el almacenamiento local del navegador. La importación opcional de ligas requiere conexión.

## Fuentes y limitaciones

Las fuentes de las nóminas figuran en `seasons-2027.js`. Las cifras y valoraciones editoriales se distinguen en la interfaz. No se asignan valores cero cuando falta un dato. Los escudos pendientes se indican como «Sin escudo».
