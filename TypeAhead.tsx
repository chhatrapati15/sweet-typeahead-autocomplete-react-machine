import { ChangeEvent, KeyboardEvent, useEffect, useRef, useState } from "react";

interface IProduct {
  id: number;
  title: string;
}

const TypeAhead = () => {
  const [products, setProducts] = useState<IProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState<string>("");
  const [showDropDown, setShowDropdown] = useState<boolean>(false);
  const [debouncedQuery, setDebouncedQuery] = useState<string>("");
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [cache, setCache] = useState<Record<string, IProduct[]>>({});

  const dropDownRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    document.addEventListener("mousedown", handleOutsideClick);

    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleOutsideClick = (e: MouseEvent) => {
    if (
      dropDownRef.current &&
      !dropDownRef.current.contains(e.target as Node)
    ) {
      setShowDropdown(false);
      setActiveIndex(-1);
    }
  };

  useEffect(() => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setProducts([]);
      setShowDropdown(false);
      setActiveIndex(-1);
      return;
    }

    const timeoutTimer = setTimeout(() => {
      setDebouncedQuery(trimmedQuery);
    }, 500);

    return () => clearTimeout(timeoutTimer);
  }, [query]);

  useEffect(() => {
    if (!debouncedQuery.trim()) return;

    if (cache[debouncedQuery]) {
      setProducts(cache[debouncedQuery]);
      return;
    }

    getProductsData(debouncedQuery);
  }, [debouncedQuery]);

  const getProductsData = async (dQuery: string) => {
    abortRef.current?.abort();

    const controller = new AbortController();

    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `https://dummyjson.com/products/search?q=${dQuery}`,
        {
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch data");
      }

      const res = await response.json();

      setProducts(res?.products || []);

      setCache((prev) => ({
        ...prev,
        [dQuery]: res?.products || [],
      }));
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        setError("Something went wrong!");
        console.warn("Something went wrong", err);
      }
    } finally {
      // prevent stale loading update
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  const handleQueryChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    setQuery(value);

    if (value.trim()) {
      setShowDropdown(true);
    } else {
      setShowDropdown(false);
    }

    setActiveIndex(-1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const key = e.key;

    if (key === "ArrowDown") {
      setActiveIndex((prev) => (prev < products.length - 1 ? prev + 1 : 0));
    }

    if (key === "ArrowUp") {
      setActiveIndex((prev) => (prev <= 0 ? products.length - 1 : prev - 1));
    }

    if (key === "Enter") {
      if (activeIndex >= 0) {
        handleItemSelect(products[activeIndex].title);
      }
    }

    if (key === "Escape") {
      setShowDropdown(false);
      setActiveIndex(-1);
    }
  };

  const handleItemSelect = (title: string) => {
    setQuery(title);
    setActiveIndex(-1);
    setShowDropdown(false);
    setProducts([]);
  };

  return (
    <div className="flex flex-col gap-4">
      <h1>TypeAhead</h1>

      <div
        className="relative w-80 border rounded-md border-gray-300"
        ref={dropDownRef}
      >
        <input
          placeholder="Search for products..."
          type="text"
          className="rounded-md p-2 w-full"
          value={query}
          onChange={handleQueryChange}
          onKeyDown={handleKeyDown}
          role="combobox"
          aria-expanded={showDropDown}
          aria-TypeAhead="list"
        />

        {showDropDown && (
          <div className="absolute top-[104%] left-0 w-full min-h-20 bg-gray-300 p-2 rounded-md">
            {loading && <p>Loading...</p>}

            {!loading &&
              !error &&
              products.length > 0 &&
              products.map((item, index) => {
                return (
                  <div
                    key={item.id}
                    role="option"
                    aria-selected={activeIndex === index}
                    className={`${
                      activeIndex === index && "bg-white"
                    } p-2 hover:bg-white rounded-md cursor-pointer`}
                    onClick={() => handleItemSelect(item.title)}
                  >
                    {item.title}
                  </div>
                );
              })}

            {!loading && !error && products.length === 0 && (
              <p>No products found!</p>
            )}

            {!loading && error && <p>{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
};

export default TypeAhead;
