type ScoreBarProps = {
  label: string;
  value: number;
};

export function ScoreBar({ label, value }: ScoreBarProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
        <span className="capitalize">{label}</span>
        <span className="text-[#202A36]">{value}%</span>
      </div>
      <div className="score-track">
        <div className="score-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}
