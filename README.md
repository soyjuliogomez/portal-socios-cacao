# Asociación Cacaotera

Abre **secretaria.html** para gestionar socios o **index.html** para consultar un cupo. Los datos son ficticios. Juan Infante usa cédula 1234 y PIN 1234. El mismo PIN de demostración funciona para las otras cuatro fichas completas. Las 15 pendientes solo figuran en el directorio.

En Socios, busca por nombre o cédula y abre una ficha. Puedes guardar el cupo total, revisar el saldo, ver las ventas de ejemplo y abrir la ruta a un punto ficticio. Cambios conserva los ajustes. Compartir genera un enlace con el nombre y la cédula que abre la consulta del socio.

## Demo estática

Compatible con alojamiento estático. Los cambios se guardan en el navegador. En otro dispositivo el enlace contiene una copia del cupo al compartirlo. Envía un enlace nuevo después de cada ajuste. Una dirección file:// o localhost solo sirve en el equipo local.

## Demo con actualización entre dispositivos

Usa Node.js 24 y almacenamiento persistente. Ejecuta desde esta carpeta:

```sh
node pruebas.cjs
CLAVE_SECRETARIA='elige-una-clave' node servidor.cjs
```

Abre http://127.0.0.1:3000/secretaria.html con usuario secretaria y la clave elegida. El servidor usa SQLite. DB permite cambiar la ruta de cacao.sqlite. HOST y PORT configuran la escucha. Para acceder desde teléfonos publica el servidor detrás de HTTPS con un volumen persistente y genera los enlaces desde ese dominio. GitHub Pages solo ejecuta la versión estática.

## Límites

Prototipo para validar con la secretaria. Los nombres, identificaciones, saldos y ubicaciones de prueba están en código público. El PIN compartido y los enlaces estáticos manipulables no protegen información real. Antes de cargar fichas reales se requieren registros privados en servidor, credenciales individuales, control de intentos, enlaces opacos sin cédula y respaldos. Las ventas y fichas pendientes son de solo lectura.

## Fichas y ventas

Editar nombre y Editar terreno guardan los datos en el navegador o en SQLite según el modo. La cédula identifica al socio aunque cambie su nombre. El mapa requiere conexión a OpenStreetMap y las acciones de ubicación y ruta abren Google Maps.

Ventas inicia en el último día registrado. El selector muestra períodos con ventas. Semana suma de lunes a domingo y Mes usa el mes calendario. Los importes son ficticios, calculados en centavos a partir del precio de cada venta y sus quintales. El 25 de noviembre de 2026 suma 19 700 USD, su semana 59 600 USD y noviembre 116 800 USD.
