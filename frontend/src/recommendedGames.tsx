export interface Game {
  id: number;
  appId: number;
  title: string;
  price: number;
  coverUrl: string;
  trailerUrl: string;
}

export const RECOMMENDED_GAMES: Game[] = [
  {
    id: 1,
    appId: 1174180,
    title: "Red Dead Redemption 2",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1174180/header.jpg?t=1759502961",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/1174180/254563/79de952994da538dc962467273d56d54337a77a7/1750634092/hls_264_master.m3u8?t=1574881616",
  },
  {
    id: 2,
    appId: 1593500,
    title: "God Of War",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/capsule_616x353.jpg",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/1593500/423179/503f509cd6c9964f790867e6cda8542789136b85/1750704708/hls_264_master.m3u8?t=1639001817",
  },
  {
    id: 3,
    appId: 367520,
    title: "Hollow Knight",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/367520/capsule_616x353.jpg",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/367520/89922/b71b6a50e9aa2334fddca8fa2197cb26a3640832/1750517691/hls_264_master.m3u8?t=1497589417  ",
  },
  {
    id: 4,
    appId: 3240220,
    title: "Grand Theft Auto Enhanced",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3240220/header.jpg?t=1781187782",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/3240220/478153532/b74a7322cbaece3aac7ef4f5a07d498d92d1633b/1765478654/hls_264_master.m3u8?t=1765479639",
  },
  {
    id: 5,
    appId: 2369900,
    title: "Castlevania Dominus Collection",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2369900/header.jpg?t=1745815495",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/2369900/735669/123ba0fcdd61963d2b0e04168d28ec10709d24cf/1750837072/hls_264_master.m3u8?t=1724770975",
  },
  {
    id: 6,
    appId: 1693980,
    title: "Dead Space",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1693980/header.jpg?t=1777396576",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/1693980/536887/4bc39903cb1de775b3a2a9bc3b536f54da93ba32/1750726170/hls_264_master.m3u8?t=1675772698",
  },
  {
    id: 7,
    appId: 1245620,
    title: "Elden Ring",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/f0b19c231f86fa0e633ff88a1a63459443017728/header_alt_assets_3.jpg?t=1790290043",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/1245620/468149/7d588828f80907ca97efdcb1e6ef72b4ce2b1d0d/1750650511/hls_264_master.m3u8?t=1654109241",
  },
  {
    id: 8,
    appId: 1715130,
    title: "Crysis Remastered",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1715130/0c28c46e93f734d31b035e13057472b51b377936/header.jpg?t=1785838535",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/1715130/393158/428a18de4658f82579393042596ff75e41cbe254/1750728534/hls_264_master.m3u8?t=1629813668",
  },
  {
    id: 9,
    appId: 3764200,
    title: "Resident Evil Requiem",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3764200/ce5437442768e38eb575f205ab9397d0264017b0/header.jpg?t=1779840172",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/3764200/155566138/879b61e376cb06061b529063d9dfe98261df745d/1771907979/hls_264_master.m3u8?t=1772168373",
  },
  {
    id: 10,
    appId: 2531310,
    title: "The Last of Us Part II Remastered",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2531310/header.jpg?t=1750959180",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/2531310/800007/f4247443e3dd24f8397b6cc66da0e2d453000ced/1750816617/hls_264_master.m3u8?t=1734374609",
  },
  {
    id: 11,
    appId: 1364780,
    title: "Street Fighter 6",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1364780/header.jpg?t=1789611360",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/1364780/574060/acace936344ec737668cb6d25eed6d71e171b451/1750678470/hls_264_master.m3u8?t=1685677608",
  },
  {
    id: 12,
    appId: 292030,
    title: "The Witcher 3: Wild Hunt",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/292030/e8afc4252e3fee8ed2525ab2fd7675cca39aa38d/header_alt_assets_1.jpg?t=1790845156",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/292030/1018852715/bf5e4c4a6409b1714754e691e778ae9f66ab9907/1790683068/hls_264_master.m3u8?t=1790693333",
  },
  {
    id: 13,
    appId: 883710,
    title: "Resident evil 2: Remake",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/883710/header.jpg?t=1779433152",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/883710/207160/f075c2135178d3f702993fa8ec9e27e1a96f9470/1750593183/hls_264_master.m3u8?t=15489209793",
  },
  {
    id: 14,
    appId: 2050650,
    title: "Resident evil 4: Remake",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2050650/header.jpg?t=1772502922",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/2050650/657548/d66cd4cfb24cc35f67d237b146e00ffd2df5f6bd/1750745210/hls_264_master.m3u8?t=1730246640",
  },
  {
    id: 15,
    appId: 1091500,
    title: "Cyberpunk 2077",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1091500/header.jpg",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/1091500/798578/0d0c54b81225b2b7760d1a99b6c5950cb85a1767/1750617872/hls_264_master.m3u8?t=1734434783",
  },
  {
    id: 16,
    appId: 582010,
    title: "Monster Hunter: World",
    price: 99.9,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/582010/header.jpg",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/582010/256093/bfd68b8de9543f413783c6110b0057f817be3c71/1750555302/hls_264_master.m3u8?t=1578590997",
  },
  {
    id: 17,
    appId: 1086940,
    title: "Baldur's Gate 3",
    price: 199.99,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1086940/header.jpg",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/1086940/637951/59ca25b847b0e471638d1e2474acf71b068d57f0/1750615003/hls_264_master.m3u8?t=1702007645",
  },
  {
    id: 18,
    appId: 814380,
    title: "Sekiro: Shadows Die Twice",
    price: 274.0,
    coverUrl:
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/814380/header.jpg",
    trailerUrl:
      "https://video.akamai.steamstatic.com/store_trailers/814380/322401/63cf1fdf9c16536f04b08a5b1939909f7a99a340/1750586450/hls_264_master.m3u8?t=1603837979",
  },
];
