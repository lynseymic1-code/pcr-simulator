/** Double hélice décorative 100 % CSS (aucun JS côté client). */
export default function HelixArt({ count = 22, className = "" }) {
  return (
    <div className={`helix-art ${className}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="hx" style={{ "--i": i }}>
          <b className="d1" />
          <i className="bar" />
          <b className="d2" />
        </span>
      ))}
    </div>
  );
}
