import classes from "./CatalogFilters.module.css";
import { Checkbox } from "@/components/ui/Checkbox";
import { Label } from "@/components/ui/Label";
import { Switch } from "@/components/ui/Switch";

import { PRECO_MAX, PRECO_MIN } from "@/pages/store/catalog/catalogTypes";
import type { Filtros, Status } from "@/pages/store/catalog/catalogTypes";
import type { TagDisponivel } from "@/pages/store/catalog/catalogUtils";

interface CatalogFiltersProps {
  filtros: Filtros;
  status: Status;
  tagsDisponiveis: TagDisponivel[];
  filtrosAtivos: number;
  aplicarFiltro: (mudanca: Partial<Filtros>) => void;
  alternarTag: (tag: string) => void;
  limparTudo: () => void;
}

export function CatalogFilters({
  filtros,
  status,
  tagsDisponiveis,
  filtrosAtivos,
  aplicarFiltro,
  alternarTag,
  limparTudo,
}: CatalogFiltersProps) {
  return (
    <div className={classes.catalogFiltersContainer}>
      <div className={classes.promoSwitchContainer}>
        <Label htmlFor="promocoes-switch">Somente promoções</Label>
        <Switch
          id="promocoes-switch"
          className={classes.promoSwitch}
          checked={filtros.promocao}
          onCheckedChange={(valor: boolean) =>
            aplicarFiltro({ promocao: valor })
          }
        />
      </div>

      <div className={classes.filterGroup}>
        <h3>Preço máximo</h3>
        <div className={classes.filterItemWrapper}>
          <label htmlFor="preco-max" className={classes.priceFilterLabel}>
            Até{" "}
            {filtros.precoMax >= PRECO_MAX
              ? "qualquer valor"
              : `R$ ${filtros.precoMax}`}
          </label>
          <input
            id="preco-max"
            type="range"
            min={PRECO_MIN}
            max={PRECO_MAX}
            step={10}
            value={filtros.precoMax}
            onChange={(e) =>
              aplicarFiltro({ precoMax: Number(e.target.value) })
            }
            className={classes.priceRange}
          />
        </div>
      </div>

      <div className={classes.filterGroup}>
        <h3>Tags</h3>
        <div className={classes.filterItemWrapper}>
          {status === "pronto" &&
            tagsDisponiveis.map(({ nome, quantidade }) => (
              <Label
                key={nome}
                htmlFor={`tag-${nome}`}
                className={classes.filterItem}
              >
                <Checkbox
                  id={`tag-${nome}`}
                  className={classes.filterCheckbox}
                  checked={filtros.tags.includes(nome)}
                  onCheckedChange={() => alternarTag(nome)}
                />
                <p>
                  {nome}{" "}
                  <span className={classes.filterCount}>({quantidade})</span>
                </p>
              </Label>
            ))}

          {status === "carregando" && (
            <p className={classes.filterEmpty}>Carregando tags...</p>
          )}

          {status === "pronto" && tagsDisponiveis.length === 0 && (
            <p className={classes.filterEmpty}>
              Nenhuma tag carregada. Rode o script do catálogo.
            </p>
          )}
        </div>
      </div>

      <hr />

      {filtrosAtivos > 0 && (
        <button
          type="button"
          className={classes.limparFiltros}
          onClick={limparTudo}
        >
          Limpar filtros ({filtrosAtivos})
        </button>
      )}
    </div>
  );
}
