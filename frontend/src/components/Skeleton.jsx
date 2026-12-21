export default function SkeletonCard() {
  return (
    <div className="card post skeleton" aria-hidden="true">
      <div className="post-head">
        <span className="sk sk-circle" />
        <div className="sk-lines">
          <span className="sk sk-line" style={{ width: '32%' }} />
          <span className="sk sk-line" style={{ width: '18%' }} />
        </div>
      </div>
      <span className="sk sk-line" style={{ width: '92%' }} />
      <span className="sk sk-line" style={{ width: '70%' }} />
      <span className="sk sk-block" />
    </div>
  );
}
