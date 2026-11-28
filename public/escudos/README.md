# Escudos oficiales (opcional)

La aplicación genera un escudo vectorial para cada hermandad con sus colores y
su motivo. Si se dispone del escudo oficial, colócalo aquí con el nombre del
slug de la cofradía, por ejemplo:

```
public/escudos/la-caridad.svg
```

El componente `EscudoCofradia` usa el archivo cuando existe y mantiene el
blasón generado como respaldo. Los marcadores del mapa usan siempre el blasón
generado para no depender de peticiones adicionales.
