import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Thumbs, FreeMode } from "swiper/modules";
import type { Swiper as SwiperClass } from "swiper";
import { ArrowBigLeft, ArrowBigRight } from "lucide-react";

import classes from "./GameSlider.module.css";

interface GameSliderProps {
  game: string;
  screenshots: string[];
}

export function GameSlider({ game, screenshots }: GameSliderProps) {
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
          {screenshots.map((image, index) => (
            <SwiperSlide key={index}>
              <img
                className={classes.mainSlideImage}
                src={image}
                alt={`${game} screenshot ${index + 1}`}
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
          {screenshots.map((image, index) => (
            <SwiperSlide key={index}>
              <div className={classes.thumbWrapper}>
                <img
                  className={classes.thumbImage}
                  src={image}
                  alt={`${game} thumbnail ${index + 1}`}
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </div>
  );
}
