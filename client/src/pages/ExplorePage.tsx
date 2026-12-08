import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { FilterPanel } from '../components/FilterPanel';
import { MapView } from '../components/MapView';
import { SpotDetail } from '../components/SpotDetail';
import { SpotList } from '../components/SpotList';
import { useFilters } from '../hooks/useFilters';
import { useFavorites } from '../hooks/useFavorites';
import { useGeolocation } from '../hooks/useGeolocation';
import { useSpots } from '../hooks/useSpots';

/**
 * Map + list explorer. Desktop: sidebar (filters/list or spot detail) beside the map.
 * Mobile: one pane at a time, switched with a floating List/Map toggle.
 */
export function ExplorePage() {
  const { id: selectedId } = useParams();
  const navigate = useNavigate();
  const { search } = useLocation();
  const { filters, setFilters, clearFilters, activeCount } = useFilters();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const geo = useGeolocation();
  const [refreshKey, setRefreshKey] = useState(0);
  const { spots, total, loading, error } = useSpots(filters, geo.origin, refreshKey);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Restore location if the URL already asks for distance features (e.g. after reload).
  useEffect(() => {
    if ((filters.sort === 'distance' || filters.maxWalkMin) && geo.status === 'idle') geo.request();
  }, [filters.sort, filters.maxWalkMin, geo]);

  // Show the detail pane and scroll it to the top when a spot is chosen.
  useEffect(() => {
    if (selectedId) {
      setMobileView('list');
      sidebarRef.current?.scrollTo({ top: 0 });
    }
  }, [selectedId]);

  const select = (id: string) => navigate({ pathname: `/spots/${id}`, search });
  const back = () => navigate({ pathname: '/', search });

  return (
    <div className="relative flex h-[calc(100dvh-3.5rem)] overflow-hidden">
      <div
        ref={sidebarRef}
        className={`w-full shrink-0 overflow-y-auto bg-cloud md:block md:w-[420px] md:border-r md:border-line ${
          mobileView === 'map' ? 'hidden' : 'block'
        }`}
      >
        {selectedId ? (
          <SpotDetail
            id={selectedId}
            origin={geo.origin}
            onBack={back}
            onChanged={() => setRefreshKey((k) => k + 1)}
            isFavorite={favoriteIds.has(selectedId)}
            onToggleFavorite={() => toggleFavorite(selectedId)}
          />
        ) : (
          <>
            <h1 className="sr-only">Find a study spot</h1>
            <FilterPanel
              filters={filters}
              setFilters={setFilters}
              clearFilters={clearFilters}
              activeCount={activeCount}
              hasLocation={!!geo.origin}
              locationStatus={geo.status}
              requestLocation={geo.request}
            />
            <SpotList
              spots={spots}
              favoriteIds={favoriteIds}
              total={total}
              loading={loading}
              error={error}
              hoveredId={hoveredId}
              onHover={setHoveredId}
              onClear={clearFilters}
              onRetry={() => setRefreshKey((k) => k + 1)}
            />
          </>
        )}
      </div>

      <div className={`min-w-0 flex-1 md:block ${mobileView === 'map' ? 'block' : 'hidden'}`}>
        <MapView
          spots={spots}
          selectedId={selectedId}
          hoveredId={hoveredId}
          origin={geo.origin}
          onSelect={(id) => {
            select(id);
            setMobileView('list');
          }}
        />
      </div>

      {/* Mobile list/map switch */}
      <button
        type="button"
        onClick={() => setMobileView((v) => (v === 'list' ? 'map' : 'list'))}
        className="fixed bottom-6 left-1/2 z-[1000] -translate-x-1/2 rounded-full bg-illini-blue px-5 py-3 text-sm font-semibold text-white shadow-lg md:hidden"
      >
        {mobileView === 'list' ? '🗺 Show map' : '☰ Show list'}
      </button>
    </div>
  );
}
