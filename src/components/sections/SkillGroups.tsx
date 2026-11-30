import { motion } from 'framer-motion';
import { Cloud, Code2, Database, LayoutGrid, Server, Sparkles, Wrench } from 'lucide-react';
import profile from '../../data/profile.json';
import { ANIMATION_VARIANTS } from '../../utils/constants';

type SkillGroup = { category: string; icon?: string; items: string[] };

const categoryIcons: Record<string, React.ElementType> = {
  layout: LayoutGrid,
  server: Server,
  sparkles: Sparkles,
  database: Database,
  cloud: Cloud,
  wrench: Wrench,
};

const skills = profile.skills as SkillGroup[];

/** Shared skills grid used on Home and About — single source of truth is profile.json. */
export default function SkillGroups({ interactive = true }: { interactive?: boolean }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {skills.map((group, i) => {
        const Icon = (group.icon && categoryIcons[group.icon]) || Code2;
        return (
          <motion.div
            key={group.category}
            initial={ANIMATION_VARIANTS.fadeInUp.initial}
            whileInView={ANIMATION_VARIANTS.fadeInUp.animate}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            className="group rounded-xl border border-slate-700/50 bg-slate-800/50 p-6 backdrop-blur-sm transition-colors hover:border-teal-500/30"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400 transition-colors group-hover:bg-teal-500/20">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-teal-400">{group.category}</h3>
              <span className="ml-auto text-xs text-slate-500">{group.items.length}</span>
            </div>
            <ul className="flex flex-wrap gap-2" aria-label={`${group.category} skills`}>
              {group.items.map((skill) => (
                <li
                  key={skill}
                  className={`rounded-lg bg-slate-700/50 px-3 py-1.5 text-sm text-slate-300 ${
                    interactive ? 'transition-colors hover:bg-teal-500/10 hover:text-teal-400' : ''
                  }`}
                >
                  {skill}
                </li>
              ))}
            </ul>
          </motion.div>
        );
      })}
    </div>
  );
}
