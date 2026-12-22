import './LoadingSpinner.css';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const inner = (
    <div className="loading-wrap">
      <div className="loading-ring" aria-hidden="true" />
      <p className="text-sm font-medium text-[#5C5852]">{label}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F9F8F6]">
        {inner}
      </div>
    );
  }
  return inner;
}
