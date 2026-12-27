import { useMemo, useState } from 'react';
import { BookOpen, Search, X } from 'lucide-react';
import { GLOSSARY_TERMS, GlossaryTerm } from '../game/educationData';

interface GlossaryModalProps {
  onClose: () => void;
}

type CategoryFilter = 'Todos' | GlossaryTerm['category'];

const CATEGORIES: CategoryFilter[] = ['Todos', 'Redes', 'Ataques', 'Defensa', 'Normativa'];

const CATEGORY_TEXT_CLASS: Record<GlossaryTerm['category'], string> = {
  Redes: 'text-sky-300',
  Ataques: 'text-rose-300',
  Defensa: 'text-emerald-300',
  Normativa: 'text-amber-300',
};

export function GlossaryModal({ onClose }: GlossaryModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('Todos');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      if (category !== 'Todos' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }).sort((a, b) => a.term.localeCompare(b.term, 'es'));
  }, [query, category]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Glosario de ciberseguridad"
    >
      <div
        className="animate-modal-in w-full max-w-2xl bg-[#0c1425] border border-[#2c3f63] rounded-lg shadow-[0_24px_75px_rgba(0,0,0,0.85)] overflow-hidden flex flex-col max-h-[82vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#09101f] border-b border-[#1d2b47]">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-cyan-300" />
            <div>
              <h2 className="font-display font-bold text-lg text-white leading-tight">
                Glosario de ciberseguridad
              </h2>
              <p className="font-mono-num text-[11px] text-slate-400">
                {filtered.length} de {GLOSSARY_TERMS.length} términos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar glosario"
            className="p-1.5 rounded bg-[#142038] text-slate-300 hover:text-white hover:bg-[#1e2f52] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3.5 border-b border-[#1d2b47] space-y-3 bg-[#0a1222]">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar término o concepto (ej. VPN, Zero Trust, RGPD…)"
              aria-label="Buscar en el glosario"
              autoFocus
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md bg-[#070d1a] border border-[#263654] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div
            className="flex flex-wrap gap-1.5"
            role="tablist"
            aria-label="Filtrar glosario por categoría"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-[#080e1b] text-slate-300 border-[#243352] hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5 overflow-y-auto thin-scroll space-y-2.5 flex-1">
          {filtered.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">
              No se encontraron términos para «{query}».
            </p>
          ) : (
            filtered.map((item) => (
              <article
                key={item.term}
                className="px-4 py-3 rounded-md bg-[#0f192e] border border-[#203050]"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display font-bold text-sm text-white">
                    {item.term}
                  </h3>
                  <span
                    className={`font-mono-num text-[11px] font-semibold shrink-0 ${CATEGORY_TEXT_CLASS[item.category]}`}
                  >
                    {item.category}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed mt-1">
                  {item.definition}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
