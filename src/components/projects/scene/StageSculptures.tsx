import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import type { StageExhibitItem, StageScopeFilter } from '@/types/projects';
import { createSculptureGeometrySet } from './sculpture-geometries';
import type { StageExhibitPlacement } from './stage-constants';
import StageExhibitItemView from './StageExhibitItem';

interface StageSculpturesProps {
  exhibits: StageExhibitItem[];
  placements: StageExhibitPlacement[];
  activeScope: StageScopeFilter;
  selectedExhibitId: string | null;
  hoveredExhibitId: string | null;
  coarsePointer: boolean;
  onSelectExhibit: (id: string | null) => void;
  onHoverExhibit: (id: string | null) => void;
  onModelsProgress?: (loaded: number, total: number) => void;
}

const StageSculptures = memo(function StageSculptures({
  exhibits,
  placements,
  activeScope,
  selectedExhibitId,
  hoveredExhibitId,
  coarsePointer,
  onSelectExhibit,
  onHoverExhibit,
  onModelsProgress,
}: StageSculpturesProps) {
  const { gl } = useThree();
  const geometries = useMemo(() => createSculptureGeometrySet(), []);
  const meshHoverIdRef = useRef<string | null>(null);
  const resolvedModelsRef = useRef<Set<string>>(new Set());
  const onProgressRef = useRef(onModelsProgress);

  useEffect(() => {
    onProgressRef.current = onModelsProgress;
  }, [onModelsProgress]);

  const exhibitMap = useMemo(() => {
    const map = new Map<string, StageExhibitItem>();
    for (const item of exhibits) {
      map.set(item.id, item);
    }
    return map;
  }, [exhibits]);

  const totalModels = useMemo(
    () => exhibits.filter((item) => Boolean(item.modelUrl)).length,
    [exhibits],
  );

  useEffect(() => {
    // FIXED: Prune stale exhibit IDs if exhibits list changes dynamically.
    for (const id of resolvedModelsRef.current) {
      if (!exhibitMap.has(id)) resolvedModelsRef.current.delete(id);
    }
    if (totalModels === 0) {
      onProgressRef.current?.(0, 0);
    }
  }, [exhibitMap, totalModels]);

  useEffect(() => {
    const dom = gl.domElement;
    return () => {
      geometries.dispose();
      if (!coarsePointer && dom.style.cursor === 'pointer') {
        dom.style.cursor = 'grab';
      }
    };
  }, [coarsePointer, geometries, gl.domElement]);

  const handleMeshHoverChange = useCallback(
    (id: string, hovered: boolean) => {
      const dom = gl.domElement;
      if (hovered) {
        meshHoverIdRef.current = id;
        if (!coarsePointer) {
          dom.style.cursor = 'pointer';
        }
        onHoverExhibit(id);
      } else if (meshHoverIdRef.current === id) {
        meshHoverIdRef.current = null;
        if (!coarsePointer && dom.style.cursor === 'pointer') {
          dom.style.cursor = 'grab';
        }
        onHoverExhibit(null);
      }
    },
    [coarsePointer, gl.domElement, onHoverExhibit],
  );

  const handleModelResolved = useCallback(
    (exhibitId: string) => {
      if (resolvedModelsRef.current.has(exhibitId)) return;
      resolvedModelsRef.current.add(exhibitId);
      onProgressRef.current?.(
        Math.min(resolvedModelsRef.current.size, totalModels),
        totalModels,
      );
    },
    [totalModels],
  );

  return (
    <group name="stage-sculptures">
      {placements.map((placement, index) => {
        const exhibit = exhibitMap.get(placement.exhibitId);
        if (!exhibit) return null;
        const isDimmed =
          activeScope !== 'all' && exhibit.origin !== activeScope;
        return (
          <StageExhibitItemView
            key={exhibit.id}
            exhibit={exhibit}
            placement={placement}
            index={index}
            geometries={geometries}
            isSelected={selectedExhibitId === exhibit.id}
            isHovered={hoveredExhibitId === exhibit.id}
            isDimmed={isDimmed}
            onSelect={onSelectExhibit}
            onMeshHoverChange={handleMeshHoverChange}
            onModelResolved={handleModelResolved}
          />
        );
      })}
    </group>
  );
});

export default StageSculptures;
