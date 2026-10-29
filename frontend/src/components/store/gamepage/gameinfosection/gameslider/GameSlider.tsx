import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Thumbs, FreeMode } from "swiper/modules";
import type { Swiper as SwiperClass } from "swiper";
import { ArrowBigLeft, ArrowBigRight } from "lucide-react";
import type { Screenshot } from "../../../../../services/gamesService";
import classes from "./GameSlider.module.css";

interface GameNameSliderProps {
  gameName: string;
  screenshots: Screenshot[];
}

export function GameSlider({ gameName, screenshots }: GameNameSliderProps) {
  // Ref das miniaturas
  const [thumbsSwiper, setThumbsSwiper] = useState<SwiperClass | null>(null);

  // Refs dos seus botões customizados
  const [prevEl, setPrevEl] = useState<HTMLButtonElement | null>(null);
  const [nextEl, setNextEl] = useState<HTMLButtonElement | null>(null);

  return (
    <div className="w-full">
      {/* 1. ESTRUTURA PRINCIPAL (USA SEUS BOTÕES E O SLIDERCONTAINER) */}
      <div className={classes.sliderContainer}>
        <button
          ref={setPrevEl}
          className={classes.prevSlideBtn}
          aria-label="Anterior"
        >
          <ArrowBigLeft className="w-5 h-5 fill-current" />
        </button>

        <Swiper
          className={classes.mainSwiper}
          modules={[Navigation, Thumbs]}
          spaceBetween={10}
          navigation={{
            prevEl,
            nextEl,
          }}
          thumbs={{
            swiper:
              thumbsSwiper && !thumbsSwiper.destroyed ? thumbsSwiper : null,
          }}
        >
          {screenshots.map((image) => (
            <SwiperSlide key={image.id}>
              <img
                className={classes.mainSlideImage}
                src={image.path_full}
                alt={`${gameName} screenshot ${image.id + 1}`}
              />
            </SwiperSlide>
          ))}
        </Swiper>

        <button
          ref={setNextEl}
          className={classes.nextSlideBtn}
          aria-label="Próximo"
        >
          <ArrowBigRight className="w-5 h-5 fill-current" />
        </button>
      </div>

      {/* 2. ESTEIRA DE MINIATURAS (EMBAIXO DA IMAGEM PRINCIPAL) */}
      <div className={classes.thumbsContainer}>
        <Swiper
          className={classes.thumbsSwiper}
          onSwiper={setThumbsSwiper}
          modules={[FreeMode, Thumbs]}
          spaceBetween={12}
          slidesPerView={4}
          freeMode={true}
          watchSlidesProgress={true}
        >
          {screenshots.map((image) => (
            <SwiperSlide key={image.id}>
              <div className={classes.thumbWrapper}>
                <img
                  className={classes.thumbImage}
                  src={image.path_full}
                  alt={`${gameName} thumbnail ${image.id + 1}`}
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </div>
  );
}
