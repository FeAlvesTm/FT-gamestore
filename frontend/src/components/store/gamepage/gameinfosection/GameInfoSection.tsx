import classes from "./GameInfoSection.module.css";

import { GameSlider } from "./gameslider/GameSlider.tsx";
import { Link } from "react-router";
import React from "react";
import { useState } from "react";
import DOMPurify from "dompurify";
import type { GameDetails } from "../../../../services/gamesService.ts";
import { useCart } from "@/context/useCart";
import { useAdicionarAoCarrinho } from "@/hooks/useAdicionarAoCarrinho";
import { useBiblioteca } from "@/hooks/useBiblioteca";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

const CATEGORIAS_VISIVEIS = 5;

export function GameInfoSection(props: GameDetails) {
  const {
    id,
    screenshots,
    gameName,
    detailedDescription,
    price,
    genres,
    systemRequirements,
    categories,
    platforms,
    releaseDate,
    publishers,
    developers,
    languages,
    initialPrice,
    discountPercent,
  } = props;

  const [showAll, setShowAll] = useState(false);
  const visibleCategories = showAll
    ? categories
    : categories.slice(0, CATEGORIAS_VISIVEIS);
  const remainingCategories = categories.length - CATEGORIAS_VISIVEIS;

  const { verify } = useCart();
  const { tem } = useBiblioteca();
  const adicionarAoCarrinho = useAdicionarAoCarrinho();
  const noCarrinho = verify(id);
  const naBiblioteca = tem(id);

  const [descricaoExpandida, setDescricaoExpandida] = useState(false);
  const descricaoEhLonga = (detailedDescription ?? "").length > 1200;

  return (
    <section className={classes.gameInfoSection}>
      <div className={classes.gameContentWrapper}>
        <div className={classes.gameContent}>
          <div className={classes.gameInfo}>
            <div className={classes.gameGenres}>
              {genres.map((genre) => (
                <span key={genre.id}>{genre.description}</span>
              ))}
            </div>

            <div className={classes.gameRating}>
              {visibleCategories.map((cat, index) => (
                <span key={cat.id}>
                  {cat.description}
                  {index < visibleCategories.length - 1 && ", "}
                </span>
              ))}
            </div>
          </div>
          <div className={classes.gameLogoBox}>
            <img
              src={`https://cdn.akamai.steamstatic.com/steam/apps/${id}/logo.png`}
              alt={gameName}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
          <div className={classes.gamePriceBox}>
            {discountPercent > 0 ? (
              <>
                <span className={classes.discountBadge}>
                  -{discountPercent}%
                </span>

                <span className={classes.initialPrice}>De {initialPrice}</span>

                <span className={classes.priceWithDiscount}>Por {price}</span>
              </>
            ) : (
              <span className={classes.price}>Por {price}</span>
            )}

            <button
              type="button"
              disabled={naBiblioteca}
              onClick={() => adicionarAoCarrinho(props)}
              className={`${classes.addToCartButton} ${
                naBiblioteca
                  ? classes.ownedButton
                  : noCarrinho
                    ? classes.inCartButton
                    : ""
              }`}
            >
              {naBiblioteca
                ? "Na biblioteca"
                : noCarrinho
                  ? "No carrinho"
                  : "Adicionar ao carrinho"}
            </button>
          </div>

          <GameSlider gameName={gameName} screenshots={screenshots} />

          <div className={classes.gameDescriptionSection}>
            <div className={classes.gameDescriptionWrapper}>
              <div className={classes.gameDescription}>
                <div className={classes.gameDescriptionTitle}>
                  <h1>Description</h1>
                  <div></div>
                </div>
                <div
                  className={`text-zinc-300 space-y-4 leading-relaxed flex flex-col gap-5 ${
                    descricaoEhLonga && !descricaoExpandida
                      ? classes.descricaoRecolhida
                      : ""
                  }`}
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(detailedDescription),
                  }}
                />

                {descricaoEhLonga && (
                  <button
                    type="button"
                    className={classes.descricaoToggle}
                    onClick={() => setDescricaoExpandida((v) => !v)}
                  >
                    {descricaoExpandida ? "Mostrar menos" : "Mostrar mais"}
                  </button>
                )}
              </div>
              <div>
                <div className={classes.systemRequirementsTitle}>
                  <h1>System Requirements</h1>
                  <div></div>
                </div>

                <div className={classes.requirementsGrid}>
                  <div className={classes.requirementBox}>
                    <strong className={classes.minimum}>
                      Minimum system requirements
                    </strong>
                    <div
                      className={classes.requirementItem}
                      dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(systemRequirements.minimum),
                      }}
                    />
                  </div>

                  <div className={classes.requirementBox}>
                    <strong className={classes.recommended}>
                      Recommended system requirements
                    </strong>
                    <div
                      className={classes.requirementItem}
                      dangerouslySetInnerHTML={{
                        __html: DOMPurify.sanitize(
                          systemRequirements.recommended,
                        ),
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className={classes.gameDetails}>
              <div className={classes.gameDetailsTitle}>
                <h1>Details</h1>
                <div></div>
              </div>
              <div className={classes.detailItem}>
                <strong>Genres:</strong>
                <div className={classes.detailLinks}>
                  {genres.map((genre, index) => (
                    <React.Fragment key={genre.id}>
                      <span>{genre.description}</span>
                      {index < genres.length - 1 && " - "}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className={classes.detailItem}>
                <strong>Categories:</strong>
                <div className={classes.detailLinks}>
                  {visibleCategories.map((cat, index) => (
                    <span key={cat.id}>
                      {cat.description}
                      {index < visibleCategories.length - 1 && ", "}
                    </span>
                  ))}
                  {!showAll && remainingCategories > 0 && (
                    <button
                      className={classes.remainingTagsButton}
                      onClick={() => setShowAll(true)}
                    >
                      <span>show {remainingCategories} more...</span>
                    </button>
                  )}
                </div>
              </div>

              <div className={classes.detailItem}>
                <strong>Plataforms:</strong>
                {platforms.map((platform, index) => (
                  <React.Fragment key={index}>
                    <span>{platform}</span>
                    {index < platforms.length - 1 && " - "}
                  </React.Fragment>
                ))}
              </div>

              <div className={classes.detailItem}>
                <strong>Release date:</strong>
                <span>{releaseDate}</span>
              </div>

              <div className={classes.detailItem}>
                <strong>
                  {" "}
                  {publishers.length > 1 ? "Companies:" : "Company"}
                </strong>
                <div className={classes.detailLinks}>
                  {developers.map((developer, index) => (
                    <span key={index}>{developer}</span>
                  ))}
                </div>
              </div>

              <div className={classes.detailItem}>
                <strong>
                  {publishers.length > 1 ? "Publishers:" : "Publisher"}
                </strong>
                <div className={classes.detailLinks}>
                  {publishers.map((publisher, index) => (
                    <span key={index}>{publisher}</span>
                  ))}
                </div>
              </div>

              <div className={classes.detailItem}>
                <strong>Links:</strong>
                <Link to="#">Forum discussion</Link>
              </div>

              <div className={classes.languagesTitle}>
                <h1>Languages</h1>
                <div></div>
              </div>
              <div className={classes.languagesList}>
                {languages.map((language, index) => (
                  <span className={classes.languagesListItem} key={index}>
                    {language}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
