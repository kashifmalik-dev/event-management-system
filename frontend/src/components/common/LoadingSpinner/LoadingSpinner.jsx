import './LoadingSpinner.css';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  const inner = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="loading-spinner-ring h-9 w-9 rounded-full border-2 border-slate-200 border-t-amber-600 animate-spin" />
      <p className="text-sm text-slate-500 font-medium">{label}</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F7F4]">
        {inner}
      </div>
    );
  }
  return inner;
}
