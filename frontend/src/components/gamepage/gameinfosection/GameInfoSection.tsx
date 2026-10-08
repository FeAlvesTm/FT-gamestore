import classes from "./GameInfoSection.module.css";

import { GameSlider } from "./gameslider/GameSlider.tsx";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

import { screenshots } from "../../../screenshots.tsx";

export function GameInfoSection() {
  const game = {
    name: "God of War",
    description:
      "It is a new beginning for Kratos. Living as a man outside the shadow of the gods, he ventures into the brutal Norse wilds with his son Atreus, fighting to fulfill a deeply personal quest. \r\n\r\nHis vengeance against the Gods of Olympus years behind him, Kratos now lives as a man in the realm of Norse Gods and monsters. It is in this harsh, unforgiving world that he must fight to survive… And teach his son to do the same. This startling reimagining of God of War deconstructs the core elements that defined the series—satisfying combat; breathtaking scale; and a powerful narrative—and fuses them anew. \r\n\r\nKratos is a father again. As mentor and protector to Atreus, a son determined to earn his respect, he is forced to deal with and control the rage that has long defined him while out in a very dangerous world with his son. \r\n\r\nFrom the marble and columns of ornate Olympus to the gritty forests, mountains, and caves of Pre-Viking Norse lore, this is a distinctly new realm with its own pantheon of creatures, monsters, and gods. With an added emphasis on discovery and exploration, the world will draw players in to explore every inch of God of War breathtakingly threatening landscape—by far the largest in the franchise. \r\n\r\nWith an over the shoulder free camera that brings the player closer to the action than ever before, fights in God of War mirror the pantheon of Norse creatures Kratos will face: grand, gritty, and grueling. A new main weapon and new abilities retain the defining spirit of God of War while presenting a vision of violent conflict that forges new ground in the genre",
    b: "",
  };

  return (
    <section className={classes.gameInfoSection}>
      {/* FOLHA DO CONTEÚDO - MESMO TAMANHO DA WALLPAPER */}
      <div className={classes.gameContentWrapper}>
        {/* CONTEÚDO - 70% */}
        <div className={classes.gameContent}>
          <div className={classes.gameInfo}>
            <h1>{game.name}</h1>

            <div className={classes.gameGenres}>
              <span>Action</span>
              <span>Adventure</span>
              <span>Role-Playing</span>
            </div>

            <div className={classes.gameRating}>
              <span>Rating</span>
            </div>
          </div>
          <div className={classes.gameLogoBox}>
            <img src="/gow-2018-logo.png" alt={game.name} />
          </div>
          <div className={classes.gamePriceBox}>
            <span>R$ 199,90</span>

            <button className={classes.addToCartButton}>
              Adicionar ao carrinho
            </button>
          </div>

          <GameSlider game={"GOD OF WAR "} screenshots={screenshots} />

          <div className={classes.gameDescriptionSection}>
            <div className={classes.gameDescriptionWrapper}>
              <div className={classes.gameDescription}>
                <div className={classes.gameDescriptionTitle}>
                  <h1>Description</h1>
                  <div></div>
                </div>
                {game.description.split(/\r\n\r\n/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              <div>
                <div className={classes.systemRequirementsTitle}>
                  <h1>System Requirements</h1>
                  <div></div>
                </div>

                <div className={classes.requirementsGrid}>
                  {/* Linha 2 */}
                  <strong className={classes.minimum}>
                    Minimum system requirements
                  </strong>
                  <strong className={classes.recommended}>
                    Recommended system requirements
                  </strong>

                  {/* Linha 3 em diante */}
                  <strong>System</strong>
                  <span>Windows 10 64-bit</span>
                  <span>Windows 10 64-bit</span>

                  <strong>Processor</strong>
                  <span>
                    Intel i5-2500k (4 core 3.3 GHz) or AMD Ryzen 3 1200 (4 core
                    3.1 GHz)
                  </span>
                  <span>
                    Intel i5-6600k (4 core 3.5 GHz) or AMD Ryzen 5 2400 G (4
                    core 3.6 GHz)
                  </span>

                  <strong>Memory</strong>
                  <span>8 GB RAM</span>
                  <span>8 GB RAM</span>

                  <strong>Graphics</strong>
                  <span>NVIDIA GTX 960 (4 GB) or AMD R9 290X (4 GB)</span>
                  <span>NVIDIA GTX 1060 (6 GB) or AMD RX 570 (4 GB)</span>

                  <strong>DirectX</strong>
                  <span>Version 11</span>
                  <span>Version 11</span>

                  <strong>Storage</strong>
                  <span>70 GB available space</span>
                  <span>70 GB available space</span>

                  <strong>Other</strong>
                  <span>
                    Requires a 64-bit processor and operating system; DirectX
                    feature level 11_1 required
                  </span>
                  <span>
                    Requires a 64-bit processor and operating system; DirectX
                    feature level 11_1 required
                  </span>
                </div>
              </div>
            </div>
            <div className={classes.gameDetails}>
              <div className={classes.gameDetailsTitle}>
                <h1>Details</h1>
                <div></div>
              </div>
              <div className={classes.detailItem}>
                <strong>Genre:</strong>
                <div className={classes.detailLinks}>
                  <a href="#">Action</a>
                  <span> - </span>
                  <a href="#">Adventure</a>
                  <span> - </span>
                  <a href="#">Fantasy</a>
                </div>
              </div>

              <div className={classes.detailItem}>
                <strong>Tags:</strong>
                <div className={classes.detailLinks}>
                  <a href="#">Adventure</a>, <a href="#">Action</a>,{" "}
                  <a href="#">Fantasy</a>, <a href="#">Story Rich</a>,{" "}
                  <a href="#">Atmospheric</a> <span>... show 11 more</span>
                </div>
              </div>

              <div className={classes.detailItem}>
                <strong>Works on:</strong>
                <span>Windows</span>
              </div>

              <div className={classes.detailItem}>
                <strong>Release date:</strong>
                <span>January 14, 2022</span>
              </div>

              <div className={classes.detailItem}>
                <strong>Company:</strong>
                <div className={classes.detailLinks}>
                  <a href="#">Santa Monica Studio</a>
                  <span> / </span>
                  <a href="#">PlayStation PC LLC</a>
                </div>
              </div>

              <div className={classes.detailItem}>
                <strong>Links:</strong>
                <a href="#">Forum discussion</a>
              </div>

              <div className={classes.gameFeaturesTitle}>
                <h1>Game features</h1>
                <div></div>
              </div>

              <div className={classes.featuresList}>
                <span>Achievements</span>
                <span>Cloud saves</span>
                <span>Controller support</span>
                <span>Overlay</span>
                <span>Single-player</span>
              </div>

              <div className={classes.languagesTitle}>
                <h1>Languages</h1>
                <div></div>
              </div>
              <div className={classes.languagesList}>
                <span>English</span>
                <span>Deutsch</span>
                <span>español</span>
                <span>Español (AL)</span>
                <span>français</span>
                <span>italiano</span>
                <span>magyar</span>
                <span>nederlands</span>
                <span>polski</span>
                <span>português</span>
                <span>Português do Brasil</span>
                <span>Türkçe</span>
                <span>český</span>
                <span>Ελληνικά</span>
                <span>русский</span>
                <span>中文(繁體)</span>
                <span>日本語</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
