import SectionHeading from '../ui/SectionHeading';
import SkillGroups from './SkillGroups';

export default function SkillsSection() {
  return (
    <section className="border-t border-slate-800/50 bg-slate-900/30 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading title="Skills & Technologies" subtitle="What I build with today — from UI to AI to self-hosted infra" />
        <div className="mt-12">
          <SkillGroups />
        </div>
      </div>
    </section>
  );
}
