import { useRewards } from '../context/RewardsContext';
import { EditIcon, HeartIcon, StarIcon } from './Icons';

const focusComposer = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  document.getElementById('composer-text')?.focus({ preventScroll: true });
};

export default function RewardsCard() {
  const { rewards } = useRewards();
  if (!rewards) return null;

  const left = rewards.maxPoints - rewards.points;
  const ratio = Math.min(rewards.engaged / rewards.goal, 1);

  return (
    <section id="rewards" className="card rewards">
      <header className="rewards-head">
        <span className="star-badge"><StarIcon filled width={26} height={26} /></span>
        <div>
          <h2>Daily Social Rewards</h2>
          <p>Complete tasks to earn bonus points</p>
        </div>
        <span className="pill pill-green">{left > 0 ? `+${left} Pts Left` : 'All done!'}</span>
      </header>

      <div className="rewards-body">
        <button className={`task task-gold${rewards.postedToday ? ' done' : ''}`} onClick={focusComposer}>
          <span className="task-icon"><EditIcon width={22} height={22} /></span>
          <span className="task-text">
            <strong>Publish Your 1st Post</strong>
            <small>Share a post today &amp; get +100 Points!</small>
          </span>
          <span className="pill pill-gold">{rewards.postedToday ? 'Done' : '+100 Pts'}</span>
        </button>

        <div className="task task-blue">
          <span className="task-icon"><HeartIcon filled width={22} height={22} /></span>
          <span className="task-text">
            <strong>Like &amp; Comment on Posts</strong>
            <small>+5 Pts per post &middot; Like &amp; comment on the same post</small>
          </span>
          <span className="pill pill-blue">{rewards.engaged} / {rewards.goal}</span>
          <span className="progress"><i style={{ width: `${ratio * 100}%` }} /></span>
        </div>
      </div>
    </section>
  );
}
