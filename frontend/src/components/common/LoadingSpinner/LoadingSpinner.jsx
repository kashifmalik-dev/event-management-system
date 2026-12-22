import './LoadingSpinner.css';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const inner = (
    <div className="loader-stage">
      <div className="loader-frame" aria-hidden="true" />
      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4A4741]">
        {label}
      </p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EFECE6]">
        {inner}
      </div>
    );
  }
  return inner;
}
