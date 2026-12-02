"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { Search, X } from "lucide-react";

type PageSearchValue = {
  query: string;
  setQuery: (value: string) => void;
};

const PageSearchContext = createContext<PageSearchValue | null>(null);

export function PageSearchProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");

  useEffect(() => {
    setQuery("");
  }, [pathname]);

  return (
    <PageSearchContext.Provider value={{ query, setQuery }}>
      {children}
    </PageSearchContext.Provider>
  );
}

export function useOptionalPageSearch() {
  return useContext(PageSearchContext);
}

/** Única barra de búsqueda de la app. Filtra la pantalla actual. */
export function WorkspaceSearch() {
  const search = useOptionalPageSearch();
  if (!search) return null;
  const { query, setQuery } = search;

  return (
    <div className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55" />
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar en esta pantalla..."
        aria-label="Buscar en esta pantalla"
        className="h-9 w-full rounded-[var(--radius)] border border-white/15 bg-white/10 pl-9 pr-8 text-sm text-white outline-none placeholder:text-white/50 focus:border-white/40 focus:bg-white/14"
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery("")}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-white/70 hover:bg-white/10 hover:text-white"
          aria-label="Limpiar búsqueda"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
