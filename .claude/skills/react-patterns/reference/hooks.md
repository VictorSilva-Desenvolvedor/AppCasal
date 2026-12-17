# Hooks Patterns

> Source: jeffallan `react-expert` references/hooks-patterns.md (MIT). Corrections and additions are marked **[fix]** / **[add]**.

## Custom Hook Pattern

```tsx
// useApi - Data fetching hook
function useApi<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); // [fix] reset on every url change, not only on mount
    setError(null);

    fetch(url, { signal: controller.signal })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(setData)
      .catch(err => {
        if (err.name !== 'AbortError') setError(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false); // [fix] an aborted request must not flip loading
      });

    return () => controller.abort();
  }, [url]);

  return { data, error, loading };
}
```

**[add]** For application data prefer TanStack Query / SWR or RSC fetch (cache, retry, dedupe, Suspense). Keep `useApi` for one-off widgets with no shared cache.

## useDebounce

```tsx
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

// Usage
function Search() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (debouncedQuery) search(debouncedQuery);
  }, [debouncedQuery]);
}
```

## useLocalStorage

```tsx
function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const stored = localStorage.getItem(key);
      return stored !== null ? (JSON.parse(stored) as T) : initialValue; // [fix] '' / '0' are valid stored values
    } catch {
      return initialValue; // [fix] corrupt JSON or blocked storage (private mode) must not crash render
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* quota exceeded or storage blocked: keep in-memory state */
    }
  }, [key, value]);

  return [value, setValue] as const;
}
```

## useMediaQuery

```tsx
function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia(query).matches
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    const listener = (e: MediaQueryListEvent) => setMatches(e.matches);

    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query]);

  return matches;
}

// Usage
function Layout() {
  const isMobile = useMediaQuery('(max-width: 768px)');
  return isMobile ? <MobileNav /> : <DesktopNav />;
}
```

**[add]** With SSR the server renders `false` and the client may render `true` (hydration mismatch). A tear-free version:

```tsx
function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false, // server snapshot: decide the SSR default explicitly
  );
}
```

## useCallback & useMemo

```tsx
// useCallback: Memoize functions (for child dependencies)
const handleClick = useCallback((id: string) => {
  setSelected(id);
}, []); // Empty deps = stable reference

// useMemo: Memoize expensive calculations
const sortedItems = useMemo(() =>
  [...items].sort((a, b) => a.name.localeCompare(b.name)),
  [items]
);

// When to use:
// - useCallback: When passing to memoized children
// - useMemo: When calculation is expensive AND deps rarely change
// [add] With React Compiler enabled, most manual useMemo/useCallback is unnecessary.
```

## Effect Cleanup

```tsx
useEffect(() => {
  const subscription = api.subscribe(handler);

  // Cleanup function
  return () => subscription.unsubscribe();
}, []);

// Async effect pattern
useEffect(() => {
  let cancelled = false;

  async function fetchData() {
    const data = await api.getData();
    if (!cancelled) setData(data);
  }

  fetchData();
  return () => { cancelled = true };
}, []);
```

## Quick Reference

| Hook | Purpose |
|------|---------|
| useState | Component state |
| useEffect | Side effects, subscriptions |
| useCallback | Memoize functions |
| useMemo | Memoize values |
| useRef | Mutable ref, DOM access |
| useContext | Read context |
| useReducer | Complex state logic |
| useSyncExternalStore | **[add]** Subscribe to an external store / browser API without tearing |
| useEffectEvent | **[add]** (React 19.2) Read latest props/state inside an effect without re-running it |

| Custom Hook | Use Case |
|-------------|----------|
| useDebounce | Input delay |
| useLocalStorage | Persistent state |
| useMediaQuery | Responsive logic |
| useApi | Data fetching |

## Rules of hooks **[add]**

- Call hooks only at the top level of a component or custom hook - never in conditions, loops, or after an early return (`use()` is the one exception and may be called conditionally).
- A custom hook's name starts with `use`; extract one only when the same hook sequence appears in 2+ components.
- Every subscription, interval, timer and listener returns a cleanup.
- Use the functional updater (`setX(prev => ...)`) when new state depends on old state.
- Keep `eslint-plugin-react-hooks` on (`rules-of-hooks`, `exhaustive-deps`); a disabled `exhaustive-deps` line needs a comment saying why.
- In development, Strict Mode mounts, unmounts and re-mounts every effect once: an effect that breaks under that is missing its cleanup.
