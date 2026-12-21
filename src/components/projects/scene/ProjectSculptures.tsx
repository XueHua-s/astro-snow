import { useEffect, useMemo, useRef } from 'react';
import type { ExhibitPlacement } from '@/lib/projects/scene-theme';
import type { ProjectDomain, ResolvedProject } from '@/types/projects';
import ExhibitItem from './ExhibitItem';
import { createSculptureGeometrySet } from './sculpture-geometries';

interface ProjectSculpturesProps {
  projects: ResolvedProject[];
  placements: ExhibitPlacement[];
  activeDomain: ProjectDomain | 'all';
  selectedProjectId: string | null;
  onSelectProject: (id: string | null) => void;
}

export default function ProjectSculptures({
  projects,
  placements,
  activeDomain,
  selectedProjectId,
  onSelectProject,
}: ProjectSculpturesProps) {
  const geometries = useMemo(() => createSculptureGeometrySet(), []);
  const hoverCountRef = useRef(0);

  const projectMap = useMemo(() => {
    const map = new Map<string, ResolvedProject>();
    for (const project of projects) {
      map.set(project.id, project);
    }
    return map;
  }, [projects]);

  useEffect(() => {
    return () => {
      geometries.dispose();
      if (typeof document !== 'undefined') {
        document.body.style.cursor = '';
      }
    };
  }, [geometries]);

  const handleHoverChange = (hovered: boolean) => {
    hoverCountRef.current = Math.max(
      0,
      hoverCountRef.current + (hovered ? 1 : -1),
    );
    if (typeof document !== 'undefined') {
      document.body.style.cursor = hoverCountRef.current > 0 ? 'pointer' : '';
    }
  };

  return (
    <group name="project-sculptures">
      {placements.map((placement, index) => {
        const project = projectMap.get(placement.projectId);
        if (!project) return null;
        const isDimmed =
          activeDomain !== 'all' && project.domain !== activeDomain;
        return (
          <ExhibitItem
            key={project.id}
            project={project}
            placement={placement}
            index={index}
            geometries={geometries}
            isSelected={selectedProjectId === project.id}
            isDimmed={isDimmed}
            onSelect={onSelectProject}
            onHoverChange={handleHoverChange}
          />
        );
      })}
    </group>
  );
}
