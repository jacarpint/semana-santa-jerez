# Escudos oficiales (opcional)

La aplicación genera un escudo vectorial para cada hermandad con sus colores y
su motivo. Si se dispone del escudo oficial, colócalo aquí con el nombre del
slug de la cofradía, por ejemplo:

```
public/escudos/la-caridad.svg
```

El componente `EscudoCofradia` dibuja siempre el blasón generado en el
servidor. Para usar un escudo oficial, añade el slug a
`src/lib/data/escudos-oficiales.ts` además de colocar el SVG aquí: así no se
hace ninguna petición 404 en las fichas que no lo tienen. Los marcadores del
mapa usan siempre el blasón generado para no depender de peticiones
adicionales.
