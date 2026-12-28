import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu, Hammer, Minus, Plus, Rocket, Wrench } from 'lucide-react';
import projects from '../../data/projects.json';
import { cn } from '../../utils/helpers';

type Project = (typeof projects)[number];
type GroupId = 'tech' | 'next' | 'built' | 'fixed';

const GROUPS: Record<GroupId, { label: string; color: string; icon: React.ElementType }> = {
  tech: { label: 'Tech used', color: '#14b8a6', icon: Cpu },
  next: { label: 'Coming next', color: '#8b5cf6', icon: Rocket },
  built: { label: 'Built', color: '#0ea5e9', icon: Hammer },
  fixed: { label: 'Fixed & solved', color: '#f59e0b', icon: Wrench },
};

interface Edge {
  id: string;
  group: GroupId;
  path: string;
}

/** A node graph of one project: its tech, what was built, what was fixed and what comes next. */
export default function ProjectGraph({ project }: { project: Project }) {
  const canvas = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [closed, setClosed] = useState<GroupId[]>([]);
  const [active, setActive] = useState<GroupId | null>(null);
  const [tech, setTech] = useState<string | null>(null);

  const items: Record<GroupId, string[]> = {
    tech: project.techStack,
    next: project.futureImprovements ?? [],
    built: project.features,
    fixed: [...(project.fixes ?? []), ...(project.challenges ?? [])],
  };

  // The nodes are laid out by CSS, so text can wrap freely. The lines are then drawn between their real positions.
  useLayoutEffect(() => {
    const root = canvas.current;
    if (!root) return;

    const draw = () => {
      const origin = root.getBoundingClientRect();
      const box = (el: Element) => {
        const r = el.getBoundingClientRect();
        const left = r.left - origin.left;
        const top = r.top - origin.top;
        return { left, right: left + r.width, bottom: top + r.height, x: left + r.width / 2, y: top + r.height / 2 };
      };
      const link = (from: Element, to: Element) => {
        const a = box(from);
        const b = box(to);
        if (b.left >= a.right || b.right <= a.left) {
          const [x1, x2] = b.left >= a.right ? [a.right, b.left] : [a.left, b.right];
          const mid = (x1 + x2) / 2;
          return `M${x1},${a.y} C${mid},${a.y} ${mid},${b.y} ${x2},${b.y}`;
        }
        // Stacked on a small screen: down from the parent, then across to the child
        const x = a.left + 14;
        return `M${x},${a.bottom} V${b.y - 8} Q${x},${b.y} ${x + 8},${b.y} H${b.left}`;
      };

      const center = root.querySelector('[data-node="center"]');
      const next: Edge[] = [];
      root.querySelectorAll<HTMLElement>('[data-hub]').forEach((hub) => {
        const group = hub.dataset.hub as GroupId;
        if (center) next.push({ id: group, group, path: link(center, hub) });
        root.querySelectorAll(`[data-leaf="${group}"]`).forEach((leaf, i) => {
          next.push({ id: `${group}-${i}`, group, path: link(hub, leaf) });
        });
      });
      setEdges(next);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(root);
    root.querySelectorAll('[data-node], [data-hub], [data-leaf]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [project, closed]);

  const toggle = (id: GroupId) =>
    setClosed((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));

  const renderGroup = (id: GroupId, side: 'left' | 'right') => {
    if (items[id].length === 0) return null;
    const { label, color, icon: Icon } = GROUPS[id];
    const open = !closed.includes(id);
    const leafClass =
      'relative block w-full rounded-lg border border-slate-700/50 bg-slate-800 px-3 py-1.5 text-left text-xs leading-snug text-slate-300';

    return (
      <div
        key={id}
        onMouseEnter={() => setActive(id)}
        onMouseLeave={() => setActive(null)}
        className={cn(
          'flex flex-col gap-3 transition-opacity xl:items-center xl:gap-7',
          side === 'left' ? 'xl:flex-row-reverse' : 'xl:flex-row',
          active && active !== id && 'opacity-40'
        )}
      >
        <button
          type="button"
          data-hub={id}
          onClick={() => toggle(id)}
          aria-expanded={open}
          className="relative ml-7 flex shrink-0 items-center xl:w-44 xl:justify-center gap-2 self-start rounded-full border-2 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 xl:ml-0 xl:self-center"
          style={{ borderColor: color }}
        >
          <Icon className="h-3.5 w-3.5" style={{ color }} />
          {label}
          <span className="text-slate-500">{items[id].length}</span>
          {open ? <Minus className="h-3 w-3 text-slate-500" /> : <Plus className="h-3 w-3 text-slate-500" />}
        </button>

        {open && (
          <ul className={cn('ml-14 space-y-2 xl:ml-0', side === 'left' ? 'xl:w-36 xl:shrink-0' : 'xl:min-w-0 xl:flex-1')}>
            {items[id].map((item) => (
              <li key={item} data-leaf={id}>
                {id === 'tech' ? (
                  <button
                    type="button"
                    onClick={() => setTech(tech === item ? null : item)}
                    aria-pressed={tech === item}
                    className={cn(leafClass, 'transition-colors hover:border-teal-500')}
                    style={tech === item ? { borderColor: color } : undefined}
                  >
                    {item}
                  </button>
                ) : (
                  <span className={leafClass}>{item}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  const alsoUsedIn = tech ? projects.filter((p) => p.id !== project.id && p.techStack.includes(tech)) : [];

  return (
    <div>
      <div
        ref={canvas}
        className="relative flex flex-col gap-6 rounded-xl border border-slate-700/50 p-4 sm:p-6 xl:flex-row xl:items-center xl:gap-7"
        style={{
          backgroundImage: 'radial-gradient(rgba(148,163,184,0.18) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {edges.map(({ id, group, path }) => (
            <path
              key={id}
              d={path}
              fill="none"
              stroke={GROUPS[group].color}
              strokeWidth={active === group ? 2 : 1.5}
              className="transition-opacity"
              opacity={active && active !== group ? 0.12 : active === group ? 0.9 : 0.5}
            />
          ))}
        </svg>

        <div
          data-node="center"
          className="relative self-start rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-lg xl:order-2 xl:w-32 xl:shrink-0 xl:self-center xl:text-center"
        >
          {project.title}
        </div>
        <div className="flex flex-col gap-6 xl:order-1 xl:shrink-0 xl:gap-10">
          {renderGroup('tech', 'left')}
          {renderGroup('next', 'left')}
        </div>
        <div className="flex min-w-0 flex-col gap-6 xl:order-3 xl:flex-1 xl:gap-10">
          {renderGroup('built', 'right')}
          {renderGroup('fixed', 'right')}
        </div>
      </div>

      <p className="mt-3 text-sm text-slate-400" aria-live="polite">
        {!tech && 'Select a tech to see where else I used it, or a group to fold it.'}
        {tech && alsoUsedIn.length === 0 && `${tech} is used only in this project.`}
        {alsoUsedIn.length > 0 && (
          <>
            {tech} is also in:{' '}
            {alsoUsedIn.map((p, i) => (
              <span key={p.id}>
                {i > 0 && ', '}
                <Link to={`/projects/${p.slug}`} className="text-teal-500 hover:underline">{p.title}</Link>
              </span>
            ))}
          </>
        )}
      </p>
    </div>
  );
}
