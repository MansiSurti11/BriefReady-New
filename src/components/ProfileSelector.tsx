import { PROFILE_LABEL } from '../engine/decisions';
import type { ProjectProfile, ResolvedProfile } from '../types/point';

interface Props {
  profile: ProjectProfile;
  resolvedProfile: ResolvedProfile;
  onChange: (profile: ProjectProfile) => void;
}

const OPTIONS: { id: ProjectProfile; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'web', label: 'Website' },
  { id: 'app', label: 'Mobile App' },
  { id: 'design', label: 'Design & Branding' },
  { id: 'media', label: 'Content & Media' },
];

export function ProfileSelector({ profile, resolvedProfile, onChange }: Props) {
  return (
    <div className="profile-bar" role="group" aria-label="Project domain profile">
      <span className="profile-label">
        Decision profile:{' '}
        <strong>
          {profile === 'auto' ? `Auto (${PROFILE_LABEL[resolvedProfile]})` : PROFILE_LABEL[resolvedProfile]}
        </strong>
      </span>
      <div className="profile-pills no-print">
        {OPTIONS.map((opt) => {
          const active = profile === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              className={`pill${active ? ' active' : ''}`}
              aria-pressed={active}
              onClick={() => onChange(opt.id)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
