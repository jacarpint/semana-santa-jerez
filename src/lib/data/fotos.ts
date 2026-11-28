/**
 * Fotografía  generada con scripts/diseno/descargar-fotos.mjs.
 * Todas las imágenes son Creative Commons de Wikimedia Commons y se
 * acreditan en /creditos. No son documentación de horarios ni recorridos.
 */
export type Foto = {
  id: string;
  src: string;
  alt: string;
  autor: string;
  licencia: string;
  licenciaUrl: string;
  pagina: string;
  descripcion: string;
  ancho: number;
  alto: number;
  blurDataURL: string;
};

export const FOTOS = [
  {
    "id": "cirios",
    "src": "/fotos/cirios.webp",
    "alt": "Cortejo iluminado por cirios frente a una iglesia de Jerez en Viernes Santo",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Viernes_Santo_2019_Jerez-IMG_5369.jpg",
    "descripcion": "Hermandad de la Expiración (Jerez)",
    "ancho": 1600,
    "alto": 1067,
    "blurDataURL": "data:image/webp;base64,UklGRsYAAABXRUJQVlA4ILoAAADwBACdASoYABAAPu1iqU2ppaOiMAgBMB2JbACdMoRwH1HDyknF4tm9AjSw4mTN8zAA/vESRpjNlQYtLU7x2G1QRzLXKksdP118Tz2w7wOCbvES/pmXlBuOOw2D8HnEnPH2Tgwl93vkk8ATyYSFXnTA8AK5kaeok3FI4XOce3blkQTk60nq/82r8OLZ9rH8RMTANFXTL8qHPfEZea8D65zQW00XDltUCbMQb0c9ni5VET/oPUDPOjhAAAA="
  },
  {
    "id": "paso-dorado",
    "src": "/fotos/paso-dorado.webp",
    "alt": "Paso dorado de la Semana Santa de Jerez avanzando de noche entre cirios",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Semana_Santa_Jerez-2015-DSC07061.JPG",
    "descripcion": "La Lanzada. Semana Santa de Jerez de la Frontera 2015 (Andalucía, España)",
    "ancho": 1600,
    "alto": 1200,
    "blurDataURL": "data:image/webp;base64,UklGRsQAAABXRUJQVlA4ILgAAACQBQCdASoYABIAPu1mqk+ppSOiMBgIATAdiWYAuyEEgYGqsJVKC1T6pl5w7mg1T+D44405wAD+9BsmrGmsPAx0PJQ1LRXInUYenDwRLCj/0rlEyI+/x3qWSHoXi0uE3+plcghVE9Y2/S/4XFNK2EWajubefrBU2JGCnwwncbAPU1RwvmeSYtpSOwHUw4+QMXDV80Vx7l36sd2t4bvhXSKyazjuIXUInaCB+3Xe1XSnECc8d1mlbQAA"
  },
  {
    "id": "madrugada",
    "src": "/fotos/madrugada.webp",
    "alt": "Fachada iluminada y cortejo en la madrugada jerezana",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Madrugada_Viernes_Santo_2019_Jerez-P1350890.jpg",
    "descripcion": "Hermandad de la Yedra (Jerez)",
    "ancho": 1600,
    "alto": 1200,
    "blurDataURL": "data:image/webp;base64,UklGRrYAAABXRUJQVlA4IKoAAACQBACdASoYABIAPu1or1AppaSiqAqpMB2JYwDE2YxYUiSkns2h/Vv7XMCcSyAA/vQwoIpV2q2OCVfAgsO41pXBYkKIU3gZFH+uOOqqvIxISyAEjSWbUJDIwXNjKQyUt3nab+b3KOlSs/ZcoBJhMjpIiNwTGsVoNT40v7vWE9tUiL9NsagTyXF1AjbqkGXPiUC+8iKrfz1hXHKB/x+9ItnrSNFXE3vyQq4AAA=="
  },
  {
    "id": "nazarenos",
    "src": "/fotos/nazarenos.webp",
    "alt": "Nazarenos con túnica morada en un cortejo de la madrugada",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Madrugada_Viernes_Santo_2019_Jerez-P1350783.jpg",
    "descripcion": "Hermandad Nuestro Padre Jesús Nazareno (Jerez)",
    "ancho": 1600,
    "alto": 1200,
    "blurDataURL": "data:image/webp;base64,UklGRu4AAABXRUJQVlA4IOIAAAAwBgCdASoYABIAPu1srFEppaQiqAqpMB2JYgCdM2c8JsAnSQy4GZ7oIEh6cAM8STmZ5skkiKPsh3AQAP6/9aMUM7Yx73UfqwCtLULMX5UjCOKXpRwulriU1l5gNNGNLG41Wp8nQR570EOmoV9opphFtTbj2LhvBkVHk6lT6X3b9yjqjrT0J82TvannRoy/3B/pv/iZRBFjMFfsmQsAnXXyeby43n3qkQxrbN63CMBSYlk5Lclre1598WVKPEoTjW2nGhDg56WZ93DYOBbiFnjqDnn5peJYRn0dh5pm2VLpqGgA"
  },
  {
    "id": "soledad",
    "src": "/fotos/soledad.webp",
    "alt": "Imagen de la Soledad con corona y mantilla en el interior de una iglesia",
    "autor": "PEPE GADEIRAS",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Soledad_de_Jerez.jpg",
    "descripcion": "The image of Our Mother and Lady of Solitude is the work of José Fernández Guerrero, signed as José Fernández Pomar, 1803.",
    "ancho": 1600,
    "alto": 2400,
    "blurDataURL": "data:image/webp;base64,UklGRlABAABXRUJQVlA4IEQBAACwBwCdASoYACQAPu1wrVIppqQiqrgIATAdiUATpnfPUXpKWhAbvQeMaW1GCiq0scVzPD/IrDG7OtlLUJqX98DteUJ6Mll4AP7tCafc1k2ucDHlwsKdxv57B8joKuYid5QBC4I4zZZvYL+KAPx9cQmyQempOlWq/mGAE4WZqQNxcDB+x/ADAQ5hnDFi0D0ok8mf21xK5e/ck4OE9ORYE40Olmy7yIKuhNfUVPKrvQGn3kneTUntoYt87aoRAruBVKaBkF9ZjKt/jjzks0TtL+UscHB4KPQp07VD8cmn4qsD2BkTLg6T55S2hElTIq/iOOXVe7uuWn7QmUWvsCk4TWzuV6Ncpe/bGUDB38RfNiIrPoM1hd3jbDDi8R/sbQIOIdTaoSVc8VGdIOyoCsWGTL1Khl8Acf4bdoFB8nyGhztyb1IgAAA="
  },
  {
    "id": "mortaja",
    "src": "/fotos/mortaja.webp",
    "alt": "Interior del convento de Capuchinos de Jerez durante la Semana Santa",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Convento-Capuchinos-Jerez-SemanaSanta_20160324_202656.jpg",
    "descripcion": "This is a photography of a Folklore festival in Spain (Wikidata id",
    "ancho": 1600,
    "alto": 900,
    "blurDataURL": "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAACQAwCdASoYAA4APu1krU6ppaSiMAgBMB2JQBYdg8++4hiqVcTwAMxClwEGM3RSHA1YXOSH0fzR/3dF7IkcYNls+z8YtKPw9zrZJecxbOVHnWBtjhW6f9XgAAA="
  },
  {
    "id": "borriquita",
    "src": "/fotos/borriquita.webp",
    "alt": "Cortejo de La Borriquita recorriendo las calles de Jerez",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Borriquita_Jerez_-_IMG_20230402_213119.jpg",
    "descripcion": "Hermandad de la Borriquita en Jerez de la Frontera (España)",
    "ancho": 1600,
    "alto": 1200,
    "blurDataURL": "data:image/webp;base64,UklGRtYAAABXRUJQVlA4IMoAAADwBACdASoYABIAPu1qrlCppaQiqAqpMB2JZgCsAA7eGfBfkfasugWfz8dJKslpzAAA/k2Qz6dLPEQMfrI5lmmrWJ1kYpCFUDmouqsiDDmyd3KwZ/IgYtAfp8HOpsDoQwfGszopP4JoOUFY1lkq8uPK0eYKh9qzyW7PlyyDjA2Eg1GVn8hGHXcmlQ939W/Gke80Zhj4eLL/R+OqPAcmy+P/hlJJ/fAhdtD4Sz4BCZMCOKd2nu9qblvk6DS7Tx4TSEmlUyHwZ5t+gAAA"
  },
  {
    "id": "paz",
    "src": "/fotos/paz.webp",
    "alt": "Paso de la Virgen de Fátima bajo dosel en el interior de una iglesia",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:F%C3%A1tima_-_Jerez_P1010608.JPG",
    "descripcion": "Iglesia de Fátima de Jerez de la Frontera engalanada para procesión de la Hermandad de La Paz. Andalucía (España)",
    "ancho": 1600,
    "alto": 1200,
    "blurDataURL": "data:image/webp;base64,UklGRuAAAABXRUJQVlA4INQAAABwBQCdASoYABIAPu1ur1IppiQiqAgBMB2JYwC2+vYF+Afi/jcluQxtX8hNpcxmibgVQVAAAP4/WocmITR3jNJhasPZPdoHFMkcvnByx31zh4Eym/Ob5TQlpBtPKGP20/zMOOHLPwGx+YuwocR3qQrx7AG71bzPDWlShp3TyslxNS7TA18O8cM8jUfG/7yR9ADwu98URMDpKEbhXmjD3xLklQjNJt+o3IOeuaOWRZObpBm+R7AlbUNAoWRbzycv6BM30hr7gXnP0emNOimKVWJapwAAAA=="
  },
  {
    "id": "yedra",
    "src": "/fotos/yedra.webp",
    "alt": "Virgen de la Yedra coronada bajo arcos de iluminación cálida",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:La_yedra_Jerez_-_P1530788.jpg",
    "descripcion": "Hermandad de la Yedra (Jerez de la Frontera, España)",
    "ancho": 1600,
    "alto": 1200,
    "blurDataURL": "data:image/webp;base64,UklGRpQAAABXRUJQVlA4IIgAAAAwBQCdASoYABIAPu1qrVCppaQiqAqpMB2JYwC/a2QBqRbdGgeYPqfWROjRaC60qvXrgAD+73iNYOkvEEc9aQ09ul/ZdCkHjatCZX5VKZ8VpKd6aFlPoKYQzkWdgiaG2HuKxnInmPHwLtMNOiwNiLj3YsdRjvMoFLW4mKrrsU5DKT4ujQ5wXAAA"
  },
  {
    "id": "consuelo",
    "src": "/fotos/consuelo.webp",
    "alt": "Cortejo del Consuelo a la salida de una iglesia de Jerez",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Consuelo_Jerez2016_P1010780.JPG",
    "descripcion": "This is a photography of a Folklore festival in Spain (Wikidata id",
    "ancho": 1600,
    "alto": 1200,
    "blurDataURL": "data:image/webp;base64,UklGRtQAAABXRUJQVlA4IMgAAADQBACdASoYABIAPu1wsFIppiSiqAgBMB2JQBZwAWlRzyo44Y2UOyS1qXgZ8djjgAD+2YwCWB0btL2nJEwyfaHrr1EA8V21EKI5ruPnF0dsw+CrJ2PRkPj1L0HApsGUPR81VxZp0s3DMQCcAPB0CUFwjRH0I0SZVzJ8MoxcCD6G4DgJDVYLnFI/cqiSQAg+bml4/tTftvJEx9jI/JABQ1LajIummxCEQ1l58OhGPL4eLQS5P7biTmXmemz800v6APOIg1dLIfQAAA=="
  },
  {
    "id": "coronacion",
    "src": "/fotos/coronacion.webp",
    "alt": "Altar dorado con la imagen de los Desamparados en Jerez",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Desamparados-Jerez_P1010420.JPG",
    "descripcion": "Interior de la Capilla del Refugio de Nuestra Señora de los Desamparados de Jerez de la Frontera (Andalucía, España)",
    "ancho": 1600,
    "alto": 1200,
    "blurDataURL": "data:image/webp;base64,UklGRrYAAABXRUJQVlA4IKoAAAAwBQCdASoYABIAPu1qrlCppaQiqAqpMB2JZAC7IQdBXQ4hSJ0csEmkAfp5zUNT+tIQJAD5XrONchMuxsykFWVptTYy816He4R55eLtdGcJawN91ny8zMNrxuUQPQ7eVzYllVLoBYQ8zCM3TmBoqj5xxjD0ZFZSyGGZ4juMCShWi91PC7wf8jrHSg81YckrY8K5GujTX/ywh0UjN7XRXyE9sqCAVoywvRcAAA=="
  },
  {
    "id": "expiracion",
    "src": "/fotos/expiracion.webp",
    "alt": "Paso iluminado por cirios en una calle de Jerez de noche",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Semana_Santa_Jerez-2015-DSC07035.JPG",
    "descripcion": "La Vera Cruz. Semana Santa de Jerez de la Frontera 2015 (Andalucía, España)",
    "ancho": 1600,
    "alto": 1200,
    "blurDataURL": "data:image/webp;base64,UklGRogAAABXRUJQVlA4IHwAAADQBACdASoYABIAPu1iqlAppSOisBgIATAdiUAYz4I+kV/+2irPPIPLIzM6L4D8UAD+6RbiAOHhjBf+NzNlFZxORcgP3GLnNVpevD2hrHdR3pcKe69yIgS0Irxjjt7KIGB4+08GmEdpvZyVi7g2fNxRF7Lt4sUDOFv6YAAA"
  },
  {
    "id": "venera",
    "src": "/fotos/venera.webp",
    "alt": "Misterio de la Victoria en el interior de una iglesia de Jerez",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Misterio_Victoria_Jerez.jpg",
    "descripcion": "misterio Victoria Jerez",
    "ancho": 1600,
    "alto": 2133,
    "blurDataURL": "data:image/webp;base64,UklGRjoBAABXRUJQVlA4IC4BAABQBgCdASoYACAAPu1qrVCppaQiqAqpMB2JZAC/8Amtr5YFw0VCzhDZvag9i8q2z4npnM+yolPUI6rSIAD+2H2sBP77cG9nqQOhP1oZZIjlKssW4vAYwaeJzE3nI5ZAPJ2mJuE7DCKacpPvU3KuqzWy/bmb7iyOZuTQi+Rln+Wc8Y86rM+QRonYVWWMBgsltSVWPdWxWcY/G6Wn2KloSevkiBnNzWVpKaoEisTuYy6t2CtEXKeDlyrfx7Yk3vw794DD9XjcoRm9ZM/8RUy6igfyhUs4S6lqZsahizcU8grIn6JJiWLMEbxuQr81ho8MBPK1nviQF8PCu+u2hZ0jCkX593jIg/Bn0U4ovcyrJYPLKzT1x9BtNvIkAyo0gyZBD2fNhRGPDQPbNhNZkjAAAA=="
  },
  {
    "id": "almas",
    "src": "/fotos/almas.webp",
    "alt": "Cristo crucificado iluminado por cirios en la iglesia de Santiago",
    "autor": "El Pantera",
    "licencia": "CC BY-SA 4.0",
    "licenciaUrl": "https://creativecommons.org/licenses/by-sa/4.0",
    "pagina": "https://commons.wikimedia.org/wiki/File:Santiago-Jerez_IMG_20190816_211606_013.jpg",
    "descripcion": "Capilla de la Iglesia de Santiago en Jerez de la Frontera (España). Santísimo Cristo de las Almas",
    "ancho": 1600,
    "alto": 2133,
    "blurDataURL": "data:image/webp;base64,UklGRsYAAABXRUJQVlA4ILoAAABwBQCdASoYACAAPu1eq1AppKOisBgIATAdiWUAuDAxUsZV3bkXuWWJfhHoaGUPcCMbn3cAAP7ytCs9IjCTUOH3fUvbOUcNsrCSk/Uhh+CxiLOCsmBzaVL89kouncze5SWjbGIi9MlNbupzkYUY2JggX1yrqRHyIJeHFDWB7b1EVRTbcsfpUV5SKfkLRW8K4Z79nHOnSeh2DdO+Drcl8iT7TnByqpvLSwPmxBJw3APw9RZ6QVgPwAgQAAA="
  }
] as const satisfies readonly Foto[];

export function foto(id: string): Foto {
  return FOTOS.find((f) => f.id === id) ?? FOTOS[0]!;
}
