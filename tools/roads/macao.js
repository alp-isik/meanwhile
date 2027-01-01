// src/cameras/roads/macao.json: the traffic cameras of Macao, live videos only.
//
// places.json: { number: { stream, latitude, longitude } }. The numbers and the streams are on https://www.dsat.gov.mo/dsat/realtime.aspx, that names
// the streets of a camera and not its place. The places come from the streets of OpenStreetMap, most of them through OSIRIS (MIT):
// https://github.com/simplifaisoul/osiris/blob/HEAD/src/app/api/cctv/macau.ts
import { getRoadPictures } from "../../src/cameras/roads/roads.js";
import { readList, readLiveVideos } from "../road-pictures.js";

// South of this line lie Taipa and Cotai.
const TAIPA = 22.168;

// By the number of the page. Its names are in Chinese, and these are the Portuguese names of the same streets.
const SPOTS = {
  49: "Avenida de Almeida Ribeiro at Avenida da Praia Grande",
  50: "Rua do Campo at Avenida da Praia Grande",
  51: "Friendship Bridge, at the exit to the ferry terminal",
  52: "Friendship Bridge, at the entrance from Pac On",
  58: "Outer Harbour Ferry Terminal, view A",
  59: "Outer Harbour Ferry Terminal, view B",
  60: "Rotunda de Pac On",
  61: "Portas do Cerco border post, lanes to Zhuhai",
  62: "Praça de Ferreira do Amaral",
  65: "Avenida do Coronel Mesquita at Avenida de Sidónio Pais",
  66: "Avenida do Almirante Lacerda at Avenida de Horta e Costa",
  67: "Rua Filipe O'Costa at Avenida do Conselheiro Ferreira de Almeida",
  68: "Avenida de Almeida Ribeiro at Rua do Visconde Paço de Arcos",
  71: "Rua dos Jogos da Ásia Oriental",
  72: "Rotunda da Piscina Olímpica",
  73: "Rotunda do Istmo",
  74: "Avenida de Almeida Ribeiro near Senado Square",
  75: "Avenida do Nordeste, to the Rotunda da Amizade",
  76: "Avenida da Praia Grande at Praça de Jorge Álvares",
  77: "Rua da Ribeira do Patane at Travessa da Guelra",
  79: "Rua do Visconde Paço de Arcos",
  81: "Avenida da Praia Grande at Avenida do Infante D. Henrique",
  82: "Avenida do Infante D. Henrique, from Avenida da Praia Grande",
  83: "Avenida de Demétrio Cinatti at Travessa da Escama",
  84: "Rua do Dr. Lourenço Pereira Marques at Travessa dos Armazéns",
  86: "Rua do Almirante Sérgio at Travessa do Sal",
  87: "Rotunda dos Jogos da Ásia Oriental, to Sai Van Bridge",
  88: "Sai Van Lake Square, to the lake",
  91: "Sai Van Lake Square, to Avenida Dr. Sun Yat-Sen",
  94: "Avenida do Infante D. Henrique at Avenida de Lisboa",
  95: "Avenida do Infante D. Henrique at Avenida de D. João IV",
  98: "Avenida Dr. Sun Yat-Sen at Avenida 24 de Junho",
  99: "Rotunda da Amizade, to the bridge to Hong Kong",
  100: "Avenida Panorâmica do Lago Sai Van",
  101: "Rua do Almirante Sérgio at Rua da Escola Náutica",
  102: "Rua do Dr. Lourenço Pereira Marques, second view",
  103: "Rua da Ribeira do Patane at Travessa de Lam Mau",
  104: "Avenida do Almirante Lacerda at the Travessa",
  105: "Praça das Portas do Cerco",
  107: "Sai Van Bridge, the middle",
  108: "Avenida do Conselheiro Borja",
  109: "Friendship Bridge, at the exit to Taipa",
  110: "Avenida Norte do Hipódromo at Avenida Leste do Hipódromo",
  111: "Avenida de Demétrio Cinatti at Ponte 16",
  112: "Rampa dos Cavaleiros at Rua de Francisco Xavier Pereira",
  113: "Rua da Ribeira do Patane at Avenida de Demétrio Cinatti",
  114: "Avenida do Coronel Mesquita at Estrada de Coelho do Amaral",
  115: "Avenida do Coronel Mesquita at Rua de Francisco Xavier Pereira",
  116: "Avenida do Coronel Mesquita at Avenida do Conselheiro Ferreira de Almeida",
  118: "Avenida de Horta e Costa, from Avenida do Almirante Lacerda",
  122: "Rua Sul do Patane",
  123: "Qingmao border post, view A",
  124: "Qingmao border post, view B",
  125: "Rua Nova da Areia Preta",
  127: "Rua da Ribeira do Patane",
  128: "Rotunda de Leonel de Sousa",
  130: "Rua de Malaca",
  135: "Alameda Dr. Carlos d'Assumpção",
  136: "The Venetian, Cotai",
  137: "Avenida 1 de Maio",
  140: "Rotunda do Aeroporto at Avenida Wai Long",
  147: "Avenida do Dr. Francisco Vieira Machado",
  159: "Macau Bridge, at the border post island",
  160: "Macau Bridge, the entrance from Macao",
  161: "Macau Bridge, to Taipa",
  162: "Macau Bridge, the middle, to Taipa",
  163: "Macau Bridge, the middle, to Macao",
  164: "Macau Bridge, at the exit to Taipa",
  166: "Avenida Doutor Ma Man Kei at Avenida de Tai On",
  167: "Avenida da Ponte Macau at Avenida de Tai On",
};

// Two more on the towers of a bridge, by their stream: the page has them without a number of their own here.
const ON_THE_TOWERS = [
  { id: "b1311", spot: "Sai Van Bridge from its tower, to Taipa" },
  { id: "b1312", spot: "Sai Van Bridge from its tower, to Macao" },
].map((camera) => ({ ...camera, latitude: 22.176988, longitude: 113.533777 }));

export default {
  async read(folder) {
    const cameras = Object.entries(await readList(folder, "places.json"))
      .map(([number, camera]) => ({ ...camera, id: camera.stream, spot: SPOTS[number] }))
      .filter(({ spot }) => spot)
      .concat(ON_THE_TOWERS);
    const addresses = cameras.map(({ id }) => [id, getRoadPictures("macao", [id]).video]);
    const live = await readLiveVideos(folder, Object.fromEntries(addresses));
    return cameras.filter(({ id }) => live[id]);
  },
  toRow: ({ id, spot, latitude, longitude }) => [
    id,
    latitude < TAIPA ? "Taipa" : "Macao",
    spot,
    latitude,
    longitude,
  ],
};
